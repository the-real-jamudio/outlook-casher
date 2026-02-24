import { DayForecast, ScoredDay, WeeklyBudget, SeasonConfig } from "./types";
import { format, parseISO, startOfWeek, endOfWeek } from "date-fns";

// =============================================================================
// STEP 1: Score a single day for OPERATIONAL workability (0-100)
// "Can we physically pressure wash today?"
// =============================================================================
export function scoreOperational(day: DayForecast): number {
  let score = 100;

  // --- Precipitation ---
  if (day.precipProbability >= 80) score -= 60;
  else if (day.precipProbability >= 60) score -= 40;
  else if (day.precipProbability >= 40) score -= 20;
  else if (day.precipProbability >= 20) score -= 5;

  if (day.precipAmount >= 0.5) score -= 20;
  else if (day.precipAmount >= 0.25) score -= 10;

  // --- Temperature ---
  if (day.tempHigh <= 32) score -= 80;
  else if (day.tempHigh < 40) score -= 50;
  else if (day.tempHigh < 50) score -= 20;
  else if (day.tempHigh > 95) score -= 15;

  // --- Wind ---
  if (day.windSpeed >= 30) score -= 25;
  else if (day.windSpeed >= 20) score -= 10;

  // --- Severe weather codes ---
  const severeWeather = [65, 67, 75, 82, 86, 95, 96, 99];
  const moderateWeather = [63, 66, 73, 81, 85];
  if (severeWeather.includes(day.weatherCode)) score -= 20;
  else if (moderateWeather.includes(day.weatherCode)) score -= 10;

  // Sunday penalty
  const date = parseISO(day.date);
  if (date.getDay() === 0) score -= 50;

  return Math.max(0, Math.min(100, score));
}

function getOperationalRating(score: number): ScoredDay["operationalRating"] {
  if (score >= 75) return "great";
  if (score >= 55) return "good";
  if (score >= 30) return "marginal";
  return "washout";
}

function getOperationalReasons(day: DayForecast): string[] {
  const reasons: string[] = [];

  if (day.precipProbability >= 80) reasons.push(`${day.precipProbability}% chance of rain — likely washout`);
  else if (day.precipProbability >= 60) reasons.push(`${day.precipProbability}% chance of rain — risky`);
  else if (day.precipProbability >= 40) reasons.push(`${day.precipProbability}% chance of rain — possible disruption`);
  else if (day.precipProbability >= 20) reasons.push(`${day.precipProbability}% chance of rain — minor risk`);

  if (day.precipAmount >= 0.5) reasons.push(`${day.precipAmount}" expected rainfall — heavy`);
  else if (day.precipAmount >= 0.25) reasons.push(`${day.precipAmount}" expected rainfall — moderate`);

  if (day.tempHigh <= 32) reasons.push(`High of only ${day.tempHigh}°F — freezing, cannot pressure wash`);
  else if (day.tempHigh < 40) reasons.push(`High of only ${day.tempHigh}°F — too cold, risk of ice`);
  else if (day.tempHigh < 50) reasons.push(`High of ${day.tempHigh}°F — chilly for outdoor work`);
  else if (day.tempHigh > 95) reasons.push(`High of ${day.tempHigh}°F — excessive heat`);

  if (day.windSpeed >= 30) reasons.push(`${day.windSpeed} mph winds — dangerous for ladder work`);
  else if (day.windSpeed >= 20) reasons.push(`${day.windSpeed} mph winds — spray drift issues`);

  const severeWeather = [65, 67, 75, 82, 86, 95, 96, 99];
  const moderateWeather = [63, 66, 73, 81, 85];
  if (severeWeather.includes(day.weatherCode)) reasons.push(`${day.weatherDescription} — severe conditions`);
  else if (moderateWeather.includes(day.weatherCode)) reasons.push(`${day.weatherDescription}`);

  const date = parseISO(day.date);
  if (date.getDay() === 0) reasons.push("Sunday — crews typically off");

  if (reasons.length === 0) reasons.push("Clear conditions — great work day");

  return reasons;
}

// =============================================================================
// STEP 2: PREDICTIVE AD SPEND SCORING
// The core innovation: We don't just look at today, we look ahead.
//
// Formula: AdSpendScore = (TodayOperational * 0.30) + (MaxFutureScore_Next4Days * 0.70)
//
// Modifiers:
//   - Sun Window: If a "great" day (op score >= 75) is within next 5 days,
//     apply 1.2x multiplier to the 3 days leading up to it
//   - Hard Freeze Kill-Switch: If temp < 36°F, score = 0
//     UNLESS a thaw (>= 45°F) is within the next 2 days
// =============================================================================
export function calculatePredictiveScores(days: DayForecast[]): ScoredDay[] {
  // First pass: calculate all operational scores
  const opScores = days.map((d) => scoreOperational(d));

  // Second pass: calculate predictive ad spend scores with full lookahead
  return days.map((day, i) => {
    const opScore = opScores[i];
    const opRating = getOperationalRating(opScore);
    const reasons = getOperationalReasons(day);
    const adReasons: string[] = [];

    // --- LOOKAHEAD BIAS ---
    // Find the highest operational score in the next 4 days
    let maxFutureScore = 0;
    for (let j = i + 1; j <= Math.min(i + 4, days.length - 1); j++) {
      if (opScores[j] > maxFutureScore) {
        maxFutureScore = opScores[j];
      }
    }

    // Weighted average: today 30%, best upcoming day 70%
    let adSpendScore = Math.round(opScore * 0.3 + maxFutureScore * 0.7);
    adReasons.push(
      `Lookahead: today ${opScore} × 30% + best upcoming ${maxFutureScore} × 70% = ${adSpendScore}`
    );

    // --- SUN WINDOW TRIGGER ---
    // If any day in the next 5 days has an operational score >= 75 ("great"),
    // and this day is within the 3-day lead-up, apply 1.2x multiplier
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
          break; // only apply once
        }
      }
    }

    // --- HARD FREEZE KILL-SWITCH ---
    // If today's high is below 36°F, kill ad spend
    // UNLESS a thaw (>= 45°F) is coming within 48 hours (2 days)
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
    // Even if today isn't frozen, check if we're in a 3+ day freeze streak
    // where leads would decay before work can happen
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

    // Planning Alert: today is operationally bad but we should still advertise
    // (because a Sun Window is coming and people are in planning mode)
    const planningAlert = opRating === "washout" && adSpendScore >= 45;
    const planningAlertMessage = planningAlert
      ? sunWindowTarget
        ? `Bad day to wash, great day to advertise! Homeowners are planning for ${format(
            parseISO(sunWindowTarget),
            "EEEE"
          )}.`
        : "Bad day to wash, but upcoming days look good — capture planning-phase searches."
      : null;

    if (adReasons.length === 0) {
      adReasons.push("Standard spend — no special conditions");
    }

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
      isSunWindowLeadUp,
      sunWindowTarget,
    };
  });
}

// =============================================================================
// STEP 3: WEEKLY BUDGET WITH BANKING & REDISTRIBUTION
// Bad weeks "bank" unspent budget. Next good week gets the banked amount on top.
// =============================================================================
export function calculateWeeklyBudgets(
  days: DayForecast[],
  config: SeasonConfig
): WeeklyBudget[] {
  const scoredDays = calculatePredictiveScores(days);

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
  const seasonWeeks = 30;
  const baseWeeklyBudget = config.annualBudget / seasonWeeks;

  // Calculate ad-spend-based week scores (excluding Sundays)
  const weekAdScores = weekEntries.map(([, weekDays]) => {
    const workDays = weekDays.filter((d) => parseISO(d.date).getDay() !== 0);
    return workDays.length > 0
      ? workDays.reduce((sum, d) => sum + d.adSpendScore, 0) / workDays.length
      : 0;
  });

  const totalAdScore = weekAdScores.reduce((sum, s) => sum + s, 0);
  const avgAdScore = weekEntries.length > 0 ? totalAdScore / weekEntries.length : 50;

  // First pass: calculate raw budgets and identify banked savings
  const rawBudgets = weekAdScores.map((score) => {
    const multiplier = avgAdScore > 0 ? score / avgAdScore : 1;
    return Math.round(baseWeeklyBudget * multiplier);
  });

  // Banking: any week spending below base "banks" the difference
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

  // Redistribution: banked money goes to the next "push" week (adScore >= 70)
  // If no push week exists, distribute evenly to above-average weeks
  const finalBudgets = [...rawBudgets];
  let remainingBank = bankedTotal;

  // First try: pour banked money into push-quality weeks
  for (let i = 0; i < finalBudgets.length && remainingBank > 0; i++) {
    if (weekAdScores[i] >= 70) {
      // This is a Sun Window week — give it the banked savings
      const boost = Math.min(remainingBank, Math.round(baseWeeklyBudget * 0.5)); // cap at 50% boost
      finalBudgets[i] += boost;
      remainingBank -= boost;
    }
  }

  // If there's still banked money left, spread it to any above-average week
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
      adSpendWorkDays > 0 ? Math.round(recommendedBudget / adSpendWorkDays) : 0;

    let budgetReason: string;
    const hasSunWindow = weekDays.some((d) => d.isSunWindowLeadUp);
    const hasPlanningAlerts = weekDays.some((d) => d.planningAlert);

    if (avgAdSpend >= 70) {
      budgetReason = hasSunWindow
        ? "Sun Window ahead — push spend hard, capture planning-phase leads before the good days"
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

// Season summary
export function getSeasonSummary(config: SeasonConfig) {
  const weeklyBase = Math.round(config.annualBudget / 30);
  const dailyBase = Math.round(weeklyBase / 6);
  return {
    annualBudget: config.annualBudget,
    seasonWeeks: 30,
    baseWeeklyBudget: weeklyBase,
    baseDailyBudget: dailyBase,
    serviceArea: config.serviceArea,
  };
}
