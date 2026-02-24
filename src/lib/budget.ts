import { DayForecast, ScoredDay, WeeklyBudget, SeasonConfig } from "./types";
import { format, parseISO, startOfWeek, endOfWeek } from "date-fns";

// Score a single day for workability (0-100)
export function scoreDay(day: DayForecast): ScoredDay {
  let score = 100;
  const reasons: string[] = [];

  // --- Precipitation ---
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

  // Heavy rain amount penalty
  if (day.precipAmount >= 0.5) {
    score -= 20;
    reasons.push(`${day.precipAmount}" expected rainfall — heavy`);
  } else if (day.precipAmount >= 0.25) {
    score -= 10;
    reasons.push(`${day.precipAmount}" expected rainfall — moderate`);
  }

  // --- Temperature ---
  // Below freezing = impossible (water freezes in equipment/on surfaces)
  if (day.tempHigh <= 32) {
    score -= 80;
    reasons.push(`High of only ${day.tempHigh}°F — freezing, cannot pressure wash`);
  } else if (day.tempHigh < 40) {
    score -= 50;
    reasons.push(`High of only ${day.tempHigh}°F — too cold, risk of ice`);
  } else if (day.tempHigh < 50) {
    score -= 20;
    reasons.push(`High of ${day.tempHigh}°F — chilly for outdoor work`);
  } else if (day.tempHigh > 95) {
    score -= 15;
    reasons.push(`High of ${day.tempHigh}°F — excessive heat`);
  }

  // --- Wind ---
  if (day.windSpeed >= 30) {
    score -= 25;
    reasons.push(`${day.windSpeed} mph winds — dangerous for ladder work`);
  } else if (day.windSpeed >= 20) {
    score -= 10;
    reasons.push(`${day.windSpeed} mph winds — spray drift issues`);
  }

  // --- Weather code penalties (storms, snow, etc.) ---
  const severeWeather = [65, 67, 75, 82, 86, 95, 96, 99];
  const moderateWeather = [63, 66, 73, 81, 85];
  if (severeWeather.includes(day.weatherCode)) {
    score -= 20;
    reasons.push(`${day.weatherDescription} — severe conditions`);
  } else if (moderateWeather.includes(day.weatherCode)) {
    score -= 10;
    reasons.push(`${day.weatherDescription}`);
  }

  // Sunday penalty — most crews don't work Sundays
  const date = parseISO(day.date);
  if (date.getDay() === 0) {
    score -= 50;
    reasons.push("Sunday — crews typically off");
  }

  // Clamp score
  score = Math.max(0, Math.min(100, score));

  let rating: ScoredDay["rating"];
  if (score >= 75) rating = "great";
  else if (score >= 55) rating = "good";
  else if (score >= 30) rating = "marginal";
  else rating = "washout";

  if (reasons.length === 0) {
    reasons.push("Clear conditions — great work day");
  }

  return { ...day, workabilityScore: score, rating, reasons };
}

// Group scored days into weeks and calculate budgets
export function calculateWeeklyBudgets(
  days: DayForecast[],
  config: SeasonConfig
): WeeklyBudget[] {
  const scoredDays = days.map(scoreDay);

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

  // Calculate total score across all weeks to distribute budget proportionally
  const weekEntries = Array.from(weeks.entries());
  const weekScores = weekEntries.map(([, weekDays]) => {
    const workDays = weekDays.filter((d) => {
      const date = parseISO(d.date);
      return date.getDay() !== 0; // exclude Sundays
    });
    return workDays.reduce((sum, d) => sum + d.workabilityScore, 0) / Math.max(workDays.length, 1);
  });

  const totalScore = weekScores.reduce((sum, s) => sum + s, 0);

  // Approximate weekly budget from annual:
  // Season is ~30 weeks (Apr-Oct). Distribute proportionally by score.
  const seasonWeeks = 30;
  const baseWeeklyBudget = config.annualBudget / seasonWeeks;

  return weekEntries.map(([weekLabel, weekDays], i) => {
    const workDays = weekDays.filter((d) => {
      const date = parseISO(d.date);
      return date.getDay() !== 0;
    });
    const avgScore = weekScores[i];
    const workableDays = workDays.filter((d) => d.rating !== "washout").length;

    // Budget scales with score relative to average
    const avgAcrossWeeks = totalScore / weekEntries.length;
    const multiplier = avgAcrossWeeks > 0 ? avgScore / avgAcrossWeeks : 1;
    const recommendedBudget = Math.round(baseWeeklyBudget * multiplier);
    const recommendedDailyBudget =
      workableDays > 0 ? Math.round(recommendedBudget / workableDays) : 0;

    let budgetReason: string;
    if (avgScore >= 75) {
      budgetReason = "Great week ahead — push ad spend hard, maximize leads";
    } else if (avgScore >= 55) {
      budgetReason = "Decent week — maintain normal ad spend";
    } else if (avgScore >= 30) {
      budgetReason = "Mixed week — reduce spend, save budget for better weeks";
    } else {
      budgetReason = "Rough week — minimize spend, bank budget for later";
    }

    return {
      weekLabel,
      totalWorkableDays: workableDays,
      totalDays: weekDays.length,
      averageScore: Math.round(avgScore),
      recommendedBudget,
      recommendedDailyBudget,
      budgetReason,
      days: weekDays,
    };
  });
}

// Calculate season summary stats
export function getSeasonSummary(config: SeasonConfig) {
  const weeklyBase = Math.round(config.annualBudget / 30);
  const dailyBase = Math.round(weeklyBase / 6); // 6-day work week
  return {
    annualBudget: config.annualBudget,
    seasonWeeks: 30,
    baseWeeklyBudget: weeklyBase,
    baseDailyBudget: dailyBase,
    serviceArea: config.serviceArea,
  };
}
