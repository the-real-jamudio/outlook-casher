import {
  DayForecast,
  ScoredDay,
  WeeklyBudget,
  SeasonConfig,
  SeasonMode,
  SEVERE_WEATHER_CODES,
  MODERATE_WEATHER_CODES,
  LIGHT_PRECIP_CODES,
} from "./types";
import { format, parseISO, startOfWeek, endOfWeek, getMonth, getDate } from "date-fns";

// =============================================================================
// HELPERS
// =============================================================================

/** Determine if a date falls in the fall cleanup window */
function getSeasonMode(dateStr: string, config: SeasonConfig): SeasonMode {
  const date = parseISO(dateStr);
  const month = getMonth(date) + 1; // 1-indexed
  const day = getDate(date);
  const [fcMonth, fcDay] = config.fallCleanupStart.split("-").map(Number);
  const [seMonth, seDay] = config.seasonEnd.split("-").map(Number);

  const dayNum = month * 100 + day;
  const fcNum = fcMonth * 100 + fcDay;
  const seNum = seMonth * 100 + seDay;

  return dayNum >= fcNum && dayNum <= seNum ? "fall-cleanup" : "pressure-washing";
}

// =============================================================================
// OPERATIONAL SCORE (0-100): "Can we physically work today?"
//
// Modes:
//   pressure-washing — standard rain/temp/wind penalties
//   fall-cleanup     — light rain OK, heavy rain still bad, ignore drizzle
// =============================================================================
export function scoreOperational(
  day: DayForecast,
  mode: SeasonMode
): { score: number; reasons: string[]; isStormWatch: boolean; isHeatAdvisory: boolean } {
  let score = 100;
  const reasons: string[] = [];
  let isStormWatch = false;
  let isHeatAdvisory = false;

  // ===== STORM WATCH (both modes) =====
  // Wind gusts > 35mph OR severe weather codes → hard stop
  if (day.windGusts > 35 || SEVERE_WEATHER_CODES.includes(day.weatherCode)) {
    isStormWatch = true;
    score = 0;
    if (day.windGusts > 35) {
      reasons.push(`Storm Watch: ${day.windGusts} mph gusts — unsafe, all work stopped`);
    }
    if (SEVERE_WEATHER_CODES.includes(day.weatherCode)) {
      reasons.push(`Storm Watch: ${day.weatherDescription} — dangerous conditions`);
    }
    return { score, reasons, isStormWatch, isHeatAdvisory };
  }

  // ===== PRECIPITATION =====
  if (mode === "fall-cleanup") {
    // Fall cleanup: light rain/drizzle is OK (you can blow leaves in mist)
    const isLightPrecip = LIGHT_PRECIP_CODES.includes(day.weatherCode);
    if (isLightPrecip) {
      // No penalty for light rain during leaf season
      reasons.push("Light rain — OK for leaf cleanup");
    } else if (day.precipProbability >= 80) {
      score -= 50;
      reasons.push(`${day.precipProbability}% chance of heavy rain — too wet for leaf work`);
    } else if (day.precipProbability >= 60) {
      score -= 30;
      reasons.push(`${day.precipProbability}% rain chance — risky for leaf cleanup`);
    } else if (day.precipProbability >= 40 && day.precipAmount >= 0.25) {
      score -= 15;
      reasons.push(`${day.precipProbability}% rain, ${day.precipAmount}" — moderate, may slow work`);
    }
  } else {
    // Pressure washing: standard penalties
    if (day.precipProbability >= 80) {
      score -= 60;
      reasons.push(`${day.precipProbability}% chance of rain — likely washout`);
    } else if (day.precipProbability >= 60) {
      score -= 40;
      reasons.push(`${day.precipProbability}% chance of rain — risky`);
    } else if (day.precipProbability >= 40) {
      score -= 20;
      reasons.push(`${day.precipProbability}% chance of rain — possible disruption`);
    } else if (day.precipProbability >= 20) {
      score -= 5;
      reasons.push(`${day.precipProbability}% chance of rain — minor risk`);
    }

    if (day.precipAmount >= 0.5) {
      score -= 20;
      reasons.push(`${day.precipAmount}" expected rainfall — heavy`);
    } else if (day.precipAmount >= 0.25) {
      score -= 10;
      reasons.push(`${day.precipAmount}" expected rainfall — moderate`);
    }
  }

  // ===== TEMPERATURE =====
  if (day.tempHigh <= 32) {
    score -= 80;
    reasons.push(`High of only ${day.tempHigh}°F — freezing, cannot work`);
  } else if (day.tempHigh < 40) {
    score -= 50;
    reasons.push(`High of only ${day.tempHigh}°F — too cold, risk of ice`);
  } else if (day.tempHigh < 50) {
    score -= 20;
    reasons.push(`High of ${day.tempHigh}°F — chilly for outdoor work`);
  } else if (day.tempHigh > 92) {
    // HEAT ADVISORY: Hard on crews, chemicals dry too fast
    isHeatAdvisory = true;
    score -= 25;
    reasons.push(`Heat Advisory: ${day.tempHigh}°F — hard on crews, chemicals dry too fast`);
  }

  // ===== WIND (non-storm) =====
  if (day.windSpeed >= 30) {
    score -= 25;
    reasons.push(`${day.windSpeed} mph winds — dangerous for ladder work`);
  } else if (day.windSpeed >= 20) {
    score -= 10;
    reasons.push(`${day.windSpeed} mph winds — spray drift / leaf scatter issues`);
  }

  // ===== MODERATE WEATHER CODES =====
  if (MODERATE_WEATHER_CODES.includes(day.weatherCode)) {
    score -= 10;
    reasons.push(`${day.weatherDescription}`);
  }

  // ===== SUNDAY =====
  const date = parseISO(day.date);
  if (date.getDay() === 0) {
    score -= 50;
    reasons.push("Sunday — crews typically off");
  }

  score = Math.max(0, Math.min(100, score));

  if (reasons.length === 0) {
    reasons.push(
      mode === "fall-cleanup"
        ? "Clear conditions — great day for leaf cleanup"
        : "Clear conditions — great work day"
    );
  }

  return { score, reasons, isStormWatch, isHeatAdvisory };
}

function getOperationalRating(score: number): ScoredDay["operationalRating"] {
  if (score >= 75) return "great";
  if (score >= 55) return "good";
  if (score >= 30) return "marginal";
  return "washout";
}

// =============================================================================
// PREDICTIVE AD SPEND SCORING
//
// Formula: AdSpendScore = (TodayOps * 0.30) + (MaxFutureOps_Next4Days * 0.70)
//
// Modifiers:
//   - Sun Window: great day within 3 days → 1.2x boost
//   - Hard Freeze: < 36°F with no 48hr thaw → kill spend
//   - Storm Watch: gusts > 35mph or severe weather → kill BOTH ops and ads
//   - Heat Advisory: > 92°F → reduce ops but KEEP ads high (people inside browsing)
// =============================================================================
export function calculatePredictiveScores(
  days: DayForecast[],
  config: SeasonConfig
): ScoredDay[] {
  // Determine season mode per day
  const modes = days.map((d) => getSeasonMode(d.date, config));

  // First pass: operational scores
  const opResults = days.map((d, i) => scoreOperational(d, modes[i]));
  const opScores = opResults.map((r) => r.score);

  // Second pass: predictive ad spend scores
  return days.map((day, i) => {
    const { score: opScore, reasons, isStormWatch, isHeatAdvisory } = opResults[i];
    const opRating = getOperationalRating(opScore);
    const adReasons: string[] = [];
    const mode = modes[i];

    // --- STORM WATCH: kill BOTH scores ---
    if (isStormWatch) {
      return {
        ...day,
        operationalScore: 0,
        operationalRating: "washout" as const,
        adSpendScore: 0,
        adSpendRating: "pause" as const,
        reasons,
        adReasons: ["Storm Watch active — all spend paused, unsafe conditions"],
        planningAlert: false,
        planningAlertMessage: null,
        isFrozen: false,
        isStormWatch: true,
        isHeatAdvisory: false,
        isSunWindowLeadUp: false,
        sunWindowTarget: null,
        seasonMode: mode,
      };
    }

    // --- LOOKAHEAD BIAS ---
    let maxFutureScore = 0;
    for (let j = i + 1; j <= Math.min(i + 4, days.length - 1); j++) {
      if (opScores[j] > maxFutureScore) {
        maxFutureScore = opScores[j];
      }
    }

    let adSpendScore = Math.round(opScore * 0.3 + maxFutureScore * 0.7);
    adReasons.push(
      `Lookahead: today ${opScore} × 30% + best upcoming ${maxFutureScore} × 70% = ${adSpendScore}`
    );

    // --- HEAT ADVISORY: Ops reduced but ADS stays high ---
    // People are inside in the AC, browsing their phones. Great ad time.
    if (isHeatAdvisory) {
      const preHeatScore = adSpendScore;
      adSpendScore = Math.max(adSpendScore, 75); // Floor at 75 during heat
      adReasons.push(
        `Heat Advisory: crews struggle at ${day.tempHigh}°F but homeowners are inside browsing → ads boosted (${preHeatScore} → ${adSpendScore})`
      );
    }

    // --- SUN WINDOW TRIGGER ---
    let isSunWindowLeadUp = false;
    let sunWindowTarget: string | null = null;
    for (let j = i + 1; j <= Math.min(i + 5, days.length - 1); j++) {
      if (opScores[j] >= 75) {
        const daysUntilGreat = j - i;
        if (daysUntilGreat <= 3) {
          isSunWindowLeadUp = true;
          sunWindowTarget = days[j].date;
          adSpendScore = Math.round(adSpendScore * 1.2);
          const targetDayOfWeek = format(parseISO(days[j].date), "EEEE");
          adReasons.push(
            `Sun Window: great day (${targetDayOfWeek}) in ${daysUntilGreat}d → 1.2× boost`
          );
          break;
        }
      }
    }

    // --- HARD FREEZE KILL-SWITCH ---
    let isFrozen = false;
    if (day.tempHigh < 36) {
      let thawComing = false;
      for (let j = i + 1; j <= Math.min(i + 2, days.length - 1); j++) {
        if (days[j].tempHigh >= 45) {
          thawComing = true;
          break;
        }
      }
      if (!thawComing) {
        isFrozen = true;
        adSpendScore = 0;
        adReasons.push(
          `Hard Freeze: ${day.tempHigh}°F with no thaw (≥45°F) in 48hrs → spend killed`
        );
      } else {
        adReasons.push(
          `Cold (${day.tempHigh}°F) but thaw coming within 48hrs — spend maintained`
        );
      }
    }

    // --- EXTENDED FREEZE CHECK ---
    if (!isFrozen && day.tempHigh < 40) {
      let consecutiveFreezeDays = 0;
      for (let j = i; j <= Math.min(i + 2, days.length - 1); j++) {
        if (days[j].tempHigh < 40) consecutiveFreezeDays++;
        else break;
      }
      if (consecutiveFreezeDays >= 3) {
        isFrozen = true;
        adSpendScore = 0;
        adReasons.push(
          `Extended freeze: 3+ days below 40°F — leads will decay before thaw → spend killed`
        );
      }
    }

    // Clamp
    adSpendScore = Math.max(0, Math.min(100, adSpendScore));

    // Ad spend rating
    let adSpendRating: ScoredDay["adSpendRating"];
    if (adSpendScore >= 70) adSpendRating = "push";
    else if (adSpendScore >= 45) adSpendRating = "steady";
    else if (adSpendScore >= 15) adSpendRating = "reduce";
    else adSpendRating = "pause";

    // Planning Alert
    const planningAlert = opRating === "washout" && adSpendScore >= 45;
    const planningAlertMessage = planningAlert
      ? sunWindowTarget
        ? `Bad day to ${mode === "fall-cleanup" ? "clean" : "wash"}, great day to advertise! Homeowners are planning for ${format(
            parseISO(sunWindowTarget),
            "EEEE"
          )}.`
        : isHeatAdvisory
        ? "Too hot for crews, but homeowners are inside browsing. Capture the intent!"
        : `Bad day to ${mode === "fall-cleanup" ? "clean" : "wash"}, but upcoming days look good — capture planning-phase searches.`
      : null;

    return {
      ...day,
      operationalScore: opScore,
      operationalRating: opRating,
      adSpendScore,
      adSpendRating,
      reasons,
      adReasons,
      planningAlert,
      planningAlertMessage,
      isFrozen,
      isStormWatch: false,
      isHeatAdvisory,
      isSunWindowLeadUp,
      sunWindowTarget,
      seasonMode: mode,
    };
  });
}

// =============================================================================
// WEEKLY BUDGET WITH BANKING & REDISTRIBUTION
// =============================================================================
export function calculateWeeklyBudgets(
  days: DayForecast[],
  config: SeasonConfig
): WeeklyBudget[] {
  const scoredDays = calculatePredictiveScores(days, config);

  // Group by week (Mon-Sun)
  const weeks = new Map<string, ScoredDay[]>();
  for (const day of scoredDays) {
    const date = parseISO(day.date);
    const weekStart = startOfWeek(date, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
    const key = `${format(weekStart, "MMM d")} – ${format(weekEnd, "MMM d")}`;
    if (!weeks.has(key)) weeks.set(key, []);
    weeks.get(key)!.push(day);
  }

  const weekEntries = Array.from(weeks.entries());
  const seasonWeeks = 32; // Extended for fall cleanup (Apr-mid Nov)
  const baseWeeklyBudget = config.annualBudget / seasonWeeks;

  const weekAdScores = weekEntries.map(([, weekDays]) => {
    const workDays = weekDays.filter((d) => parseISO(d.date).getDay() !== 0);
    return workDays.length > 0
      ? workDays.reduce((sum, d) => sum + d.adSpendScore, 0) / workDays.length
      : 0;
  });

  const totalAdScore = weekAdScores.reduce((sum, s) => sum + s, 0);
  const avgAdScore =
    weekEntries.length > 0 ? totalAdScore / weekEntries.length : 50;

  const rawBudgets = weekAdScores.map((score) => {
    const multiplier = avgAdScore > 0 ? score / avgAdScore : 1;
    return Math.round(baseWeeklyBudget * multiplier);
  });

  let bankedTotal = 0;
  const bankedPerWeek: number[] = [];
  for (let i = 0; i < rawBudgets.length; i++) {
    if (rawBudgets[i] < baseWeeklyBudget) {
      const saved = baseWeeklyBudget - rawBudgets[i];
      bankedTotal += saved;
      bankedPerWeek.push(saved);
    } else {
      bankedPerWeek.push(0);
    }
  }

  const finalBudgets = [...rawBudgets];
  let remainingBank = bankedTotal;

  for (let i = 0; i < finalBudgets.length && remainingBank > 0; i++) {
    if (weekAdScores[i] >= 70) {
      const boost = Math.min(
        remainingBank,
        Math.round(baseWeeklyBudget * 0.5)
      );
      finalBudgets[i] += boost;
      remainingBank -= boost;
    }
  }

  if (remainingBank > 0) {
    const aboveAvgWeeks = weekAdScores.filter((s) => s >= avgAdScore).length;
    if (aboveAvgWeeks > 0) {
      const perWeekBonus = Math.round(remainingBank / aboveAvgWeeks);
      for (let i = 0; i < finalBudgets.length; i++) {
        if (weekAdScores[i] >= avgAdScore) {
          finalBudgets[i] += perWeekBonus;
          remainingBank -= perWeekBonus;
          if (remainingBank <= 0) break;
        }
      }
    }
  }

  return weekEntries.map(([weekLabel, weekDays], i) => {
    const workDays = weekDays.filter((d) => parseISO(d.date).getDay() !== 0);
    const workableDays = workDays.filter(
      (d) => d.operationalRating !== "washout"
    ).length;
    const avgOpScore =
      workDays.length > 0
        ? Math.round(
            workDays.reduce((sum, d) => sum + d.operationalScore, 0) /
              workDays.length
          )
        : 0;
    const avgAdSpend = Math.round(weekAdScores[i]);

    const recommendedBudget = finalBudgets[i];
    const adSpendWorkDays = workDays.filter(
      (d) => d.adSpendRating !== "pause"
    ).length;
    const recommendedDailyBudget =
      adSpendWorkDays > 0
        ? Math.round(recommendedBudget / adSpendWorkDays)
        : 0;

    const hasSunWindow = weekDays.some((d) => d.isSunWindowLeadUp);
    const hasPlanningAlerts = weekDays.some((d) => d.planningAlert);
    const hasStormWatch = weekDays.some((d) => d.isStormWatch);
    const isFallCleanup = weekDays.some(
      (d) => d.seasonMode === "fall-cleanup"
    );

    let budgetReason: string;
    if (hasStormWatch) {
      budgetReason =
        "Storm Watch days this week — spend paused during dangerous conditions, banked for later";
    } else if (avgAdSpend >= 70) {
      budgetReason = hasSunWindow
        ? "Sun Window ahead — push spend hard, capture planning-phase leads"
        : isFallCleanup
        ? "Great week for leaf cleanup ads — homeowners seeing leaves pile up"
        : "Great week ahead — maximize ad spend, homeowners will be booking";
    } else if (avgAdSpend >= 45) {
      budgetReason = hasPlanningAlerts
        ? "Mixed weather but good days coming — maintain spend to capture planners"
        : "Decent week — maintain normal ad spend";
    } else if (avgAdSpend >= 15) {
      budgetReason =
        "Rough outlook — reduce spend, bank savings for the next Sun Window";
    } else {
      budgetReason =
        "Extended bad weather — pause spend, every dollar saved goes to the next good streak";
    }

    return {
      weekLabel,
      totalWorkableDays: workableDays,
      totalDays: weekDays.length,
      averageOperationalScore: avgOpScore,
      averageAdSpendScore: avgAdSpend,
      recommendedBudget,
      recommendedDailyBudget,
      budgetReason,
      bankedSavings: bankedPerWeek[i],
      days: weekDays,
    };
  });
}
