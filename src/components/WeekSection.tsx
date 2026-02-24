"use client";

import { WeeklyBudget } from "@/lib/types";
import DayCard from "./DayCard";

const scoreColor = (score: number) => {
  if (score >= 70) return "text-emerald-400";
  if (score >= 45) return "text-blue-400";
  if (score >= 15) return "text-amber-400";
  return "text-red-400";
};

const scoreBg = (score: number) => {
  if (score >= 70) return "bg-emerald-500";
  if (score >= 45) return "bg-blue-500";
  if (score >= 15) return "bg-amber-500";
  return "bg-red-500";
};

const opScoreColor = (score: number) => {
  if (score >= 75) return "text-emerald-400";
  if (score >= 55) return "text-blue-400";
  if (score >= 30) return "text-amber-400";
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
  const hasStormWatch = week.days.some((d) => d.isStormWatch);
  const hasHeatAdvisory = week.days.some((d) => d.isHeatAdvisory);
  const isFallCleanup = week.days.some((d) => d.seasonMode === "fall-cleanup");

  return (
    <section className="mb-10">
      {/* Week header */}
      <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-2xl p-6 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold">
                {index === 0
                  ? "This Week"
                  : index === 1
                  ? "Next Week"
                  : week.weekLabel}
              </h2>
              {hasStormWatch && (
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-red-600 text-white shadow-md">
                  Storm Watch
                </span>
              )}
              {hasSunWindows && (
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-yellow-400 text-black shadow-md">
                  Sun Window
                </span>
              )}
              {hasPlanningAlerts && (
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-blue-500 text-white shadow-md">
                  Planning Alerts
                </span>
              )}
              {hasHeatAdvisory && (
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-orange-500 text-white shadow-md">
                  Heat Advisory
                </span>
              )}
              {hasFrozenDays && (
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-cyan-400 text-black shadow-md">
                  Freeze Days
                </span>
              )}
              {isFallCleanup && (
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-orange-800 text-orange-200 shadow-md">
                  Leaf Season
                </span>
              )}
            </div>
            <p className="text-sm text-slate-400 mt-1">{week.weekLabel}</p>
          </div>

          <div className="flex flex-wrap gap-5 sm:gap-7">
            {/* Operational Score */}
            <div className="text-center">
              <p className="text-xs text-slate-300 font-medium mb-1">Ops Score</p>
              <span
                className={`text-2xl font-extrabold ${opScoreColor(
                  week.averageOperationalScore
                )}`}
              >
                {week.averageOperationalScore}
              </span>
            </div>

            {/* Ad Spend Score */}
            <div className="text-center">
              <p className="text-xs text-slate-300 font-medium mb-1">Ad Score</p>
              <div className="flex items-center gap-2">
                <div className="w-14 h-2.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${scoreBg(
                      week.averageAdSpendScore
                    )}`}
                    style={{ width: `${week.averageAdSpendScore}%` }}
                  />
                </div>
                <span
                  className={`text-2xl font-extrabold ${scoreColor(
                    week.averageAdSpendScore
                  )}`}
                >
                  {week.averageAdSpendScore}
                </span>
              </div>
            </div>

            {/* Work days */}
            <div className="text-center">
              <p className="text-xs text-slate-300 font-medium mb-1">Work Days</p>
              <p className="text-2xl font-extrabold">
                {week.totalWorkableDays}
                <span className="text-base text-slate-500">
                  /{week.totalDays}
                </span>
              </p>
            </div>

            {/* Budget */}
            <div className="text-center">
              <p className="text-xs text-slate-300 font-medium mb-1">Rec. Budget</p>
              <p className="text-2xl font-extrabold text-emerald-400">
                ${week.recommendedBudget.toLocaleString()}
              </p>
            </div>

            {/* Daily */}
            <div className="text-center">
              <p className="text-xs text-slate-300 font-medium mb-1">Per Day</p>
              <p className="text-2xl font-extrabold text-slate-200">
                ${week.recommendedDailyBudget.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-200 bg-slate-800/60 rounded-xl px-4 py-2.5 leading-relaxed">
          {week.budgetReason}
        </p>

        {week.bankedSavings > 0 && (
          <p className="mt-2 text-sm text-emerald-300 bg-emerald-900/25 rounded-xl px-4 py-2">
            ${week.bankedSavings.toLocaleString()} banked from this week →
            redistributed to next Sun Window
          </p>
        )}
      </div>

      {/* Day cards grid — 4 per row on desktop for breathability */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {week.days.map((day) => (
          <DayCard key={day.date} day={day} />
        ))}
      </div>
    </section>
  );
}
