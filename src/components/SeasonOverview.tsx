"use client";

import { WeeklyBudget } from "@/lib/types";

interface Props {
  weeks: WeeklyBudget[];
  annualBudget: number;
}

export default function SeasonOverview({ weeks, annualBudget }: Props) {
  const totalRecommended = weeks.reduce((s, w) => s + w.recommendedBudget, 0);
  const avgScore =
    weeks.length > 0
      ? Math.round(weeks.reduce((s, w) => s + w.averageScore, 0) / weeks.length)
      : 0;
  const totalWorkDays = weeks.reduce((s, w) => s + w.totalWorkableDays, 0);
  const totalDays = weeks.reduce((s, w) => s + w.totalDays, 0);

  const baseWeekly = Math.round(annualBudget / 30);

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-5 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold">14-Day Outlook</h2>
          <p className="text-sm text-slate-400">
            Monmouth & Ocean Counties, NJ
          </p>
        </div>
        <div className="mt-2 sm:mt-0 text-right">
          <p className="text-xs text-slate-400">Annual Budget</p>
          <p className="text-xl font-bold text-emerald-400">
            ${annualBudget.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500">
            ~${baseWeekly}/wk base
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          label="Avg. Score"
          value={`${avgScore}/100`}
          color={avgScore >= 60 ? "text-emerald-400" : avgScore >= 40 ? "text-yellow-400" : "text-red-400"}
        />
        <StatCard
          label="Work Days"
          value={`${totalWorkDays}/${totalDays}`}
          color="text-blue-400"
        />
        <StatCard
          label="2-Week Spend"
          value={`$${totalRecommended.toLocaleString()}`}
          color="text-emerald-400"
        />
        <StatCard
          label="vs. Base"
          value={`${totalRecommended > baseWeekly * 2 ? "+" : ""}${Math.round(
            ((totalRecommended - baseWeekly * 2) / (baseWeekly * 2)) * 100
          )}%`}
          color={
            totalRecommended >= baseWeekly * 2
              ? "text-emerald-400"
              : "text-yellow-400"
          }
        />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="bg-slate-800/50 rounded-lg p-3 text-center">
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className={`text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}
