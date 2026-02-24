"use client";

import { WeeklyBudget } from "@/lib/types";
import DayCard from "./DayCard";

const scoreColor = (score: number) => {
  if (score >= 75) return "text-emerald-400";
  if (score >= 55) return "text-blue-400";
  if (score >= 30) return "text-yellow-400";
  return "text-red-400";
};

const scoreBg = (score: number) => {
  if (score >= 75) return "bg-emerald-500";
  if (score >= 55) return "bg-blue-500";
  if (score >= 30) return "bg-yellow-500";
  return "bg-red-500";
};

export default function WeekSection({
  week,
  index,
}: {
  week: WeeklyBudget;
  index: number;
}) {
  return (
    <section className="mb-8">
      {/* Week header */}
      <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-5 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">
              {index === 0 ? "This Week" : index === 1 ? "Next Week" : week.weekLabel}
            </h2>
            <p className="text-sm text-slate-400">{week.weekLabel}</p>
          </div>

          <div className="flex flex-wrap gap-4 sm:gap-6">
            {/* Score */}
            <div className="text-center">
              <p className="text-xs text-slate-400 mb-1">Week Score</p>
              <div className="flex items-center gap-2">
                <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${scoreBg(week.averageScore)}`}
                    style={{ width: `${week.averageScore}%` }}
                  />
                </div>
                <span className={`text-lg font-bold ${scoreColor(week.averageScore)}`}>
                  {week.averageScore}
                </span>
              </div>
            </div>

            {/* Work days */}
            <div className="text-center">
              <p className="text-xs text-slate-400 mb-1">Work Days</p>
              <p className="text-lg font-bold">
                {week.totalWorkableDays}
                <span className="text-sm text-slate-500">/{week.totalDays}</span>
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
