"use client";

import { WeeklyBudget } from "@/lib/types";
import DayCard from "./DayCard";

const scoreColor = (score: number) => {
  if (score >= 70) return "text-emerald-400";
  if (score >= 45) return "text-blue-400";
  if (score >= 15) return "text-yellow-400";
  return "text-red-400";
};

const scoreBg = (score: number) => {
  if (score >= 70) return "bg-emerald-500";
  if (score >= 45) return "bg-blue-500";
  if (score >= 15) return "bg-yellow-500";
  return "bg-red-500";
};

const opScoreColor = (score: number) => {
  if (score >= 75) return "text-emerald-400";
  if (score >= 55) return "text-blue-400";
  if (score >= 30) return "text-yellow-400";
  return "text-red-400";
};

export default function WeekSection({
  week,
  index,
}: {
  week: WeeklyBudget;
  index: number;
}) {
  const hasPlanningAlerts = week.days.some((d) => d.planningAlert);
  const hasSunWindows = week.days.some((d) => d.isSunWindowLeadUp);
  const hasFrozenDays = week.days.some((d) => d.isFrozen);

  return (
    <section className="mb-8">
      {/* Week header */}
      <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-5 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold">
                {index === 0
                  ? "This Week"
                  : index === 1
                  ? "Next Week"
                  : week.weekLabel}
              </h2>
              {hasSunWindows && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Sun Window
                </span>
              )}
              {hasPlanningAlerts && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Planning Alerts
                </span>
              )}
              {hasFrozenDays && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  Freeze Days
                </span>
              )}
            </div>
            <p className="text-sm text-slate-400">{week.weekLabel}</p>
          </div>

          <div className="flex flex-wrap gap-4 sm:gap-6">
            {/* Operational Score */}
            <div className="text-center">
              <p className="text-xs text-slate-400 mb-1">Ops Score</p>
              <span
                className={`text-lg font-bold ${opScoreColor(
                  week.averageOperationalScore
                )}`}
              >
                {week.averageOperationalScore}
              </span>
            </div>

            {/* Ad Spend Score */}
            <div className="text-center">
              <p className="text-xs text-slate-400 mb-1">Ad Score</p>
              <div className="flex items-center gap-2">
                <div className="w-12 h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${scoreBg(
                      week.averageAdSpendScore
                    )}`}
                    style={{ width: `${week.averageAdSpendScore}%` }}
                  />
                </div>
                <span
                  className={`text-lg font-bold ${scoreColor(
                    week.averageAdSpendScore
                  )}`}
                >
                  {week.averageAdSpendScore}
                </span>
              </div>
            </div>

            {/* Work days */}
            <div className="text-center">
              <p className="text-xs text-slate-400 mb-1">Work Days</p>
              <p className="text-lg font-bold">
                {week.totalWorkableDays}
                <span className="text-sm text-slate-500">
                  /{week.totalDays}
                </span>
              </p>
            </div>

            {/* Budget */}
            <div className="text-center">
              <p className="text-xs text-slate-400 mb-1">Rec. Budget</p>
              <p className="text-lg font-bold text-emerald-400">
                ${week.recommendedBudget.toLocaleString()}
              </p>
            </div>

            {/* Daily */}
            <div className="text-center">
              <p className="text-xs text-slate-400 mb-1">Per Day</p>
              <p className="text-lg font-bold text-slate-300">
                ${week.recommendedDailyBudget.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-3 text-sm text-slate-300 bg-slate-800/50 rounded-lg px-3 py-2">
          {week.budgetReason}
        </p>

        {week.bankedSavings > 0 && (
          <p className="mt-2 text-xs text-emerald-400 bg-emerald-900/20 rounded-lg px-3 py-1.5">
            ${week.bankedSavings.toLocaleString()} banked from this week →
            redistributed to next Sun Window
          </p>
        )}
      </div>

      {/* Day cards grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {week.days.map((day) => (
          <DayCard key={day.date} day={day} />
        ))}
      </div>
    </section>
  );
}
