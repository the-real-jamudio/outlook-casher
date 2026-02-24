"use client";

import { WeeklyBudget } from "@/lib/types";

interface Props {
  weeks: WeeklyBudget[];
  annualBudget: number;
}

export default function SeasonOverview({ weeks, annualBudget }: Props) {
  const totalRecommended = weeks.reduce((s, w) => s + w.recommendedBudget, 0);
  const avgOpScore =
    weeks.length > 0
      ? Math.round(
          weeks.reduce((s, w) => s + w.averageOperationalScore, 0) /
            weeks.length
        )
      : 0;
  const avgAdScore =
    weeks.length > 0
      ? Math.round(
          weeks.reduce((s, w) => s + w.averageAdSpendScore, 0) / weeks.length
        )
      : 0;
  const totalWorkDays = weeks.reduce((s, w) => s + w.totalWorkableDays, 0);
  const totalDays = weeks.reduce((s, w) => s + w.totalDays, 0);
  const totalBanked = weeks.reduce((s, w) => s + w.bankedSavings, 0);

  const baseWeekly = Math.round(annualBudget / 30);

  const planningAlertCount = weeks.reduce(
    (s, w) => s + w.days.filter((d) => d.planningAlert).length,
    0
  );
  const sunWindowCount = weeks.reduce(
    (s, w) => s + w.days.filter((d) => d.isSunWindowLeadUp).length,
    0
  );

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-5 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold">14-Day Predictive Outlook</h2>
          <p className="text-sm text-slate-400">
            Monmouth & Ocean Counties, NJ
          </p>
        </div>
        <div className="mt-2 sm:mt-0 text-right">
          <p className="text-xs text-slate-400">Annual Budget</p>
          <p className="text-xl font-bold text-emerald-400">
            ${annualBudget.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500">~${baseWeekly}/wk base</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
        <StatCard
          label="Ops Score"
          value={`${avgOpScore}/100`}
          sublabel="Can we wash?"
          color={
            avgOpScore >= 60
              ? "text-emerald-400"
              : avgOpScore >= 40
              ? "text-yellow-400"
              : "text-red-400"
          }
        />
        <StatCard
          label="Ad Score"
          value={`${avgAdScore}/100`}
          sublabel="Should we advertise?"
          color={
            avgAdScore >= 60
              ? "text-emerald-400"
              : avgAdScore >= 40
              ? "text-yellow-400"
              : "text-red-400"
          }
        />
        <StatCard
          label="2-Week Spend"
          value={`$${totalRecommended.toLocaleString()}`}
          sublabel={`vs $${(baseWeekly * 2).toLocaleString()} base`}
          color="text-emerald-400"
        />
        <StatCard
          label="Work Days"
          value={`${totalWorkDays}/${totalDays}`}
          sublabel={`${totalDays - totalWorkDays} washouts`}
          color="text-blue-400"
        />
      </div>

      {/* Insight badges */}
      <div className="flex flex-wrap gap-2">
        {sunWindowCount > 0 && (
          <span className="text-xs font-medium px-3 py-1 rounded-full bg-emerald-900/30 text-emerald-400 border border-emerald-500/30">
            {sunWindowCount} Sun Window day{sunWindowCount !== 1 ? "s" : ""} — ramp spend before good weather
          </span>
        )}
        {planningAlertCount > 0 && (
          <span className="text-xs font-medium px-3 py-1 rounded-full bg-amber-900/30 text-amber-400 border border-amber-500/30">
            {planningAlertCount} Planning Alert{planningAlertCount !== 1 ? "s" : ""} — bad wash days, good ad days
          </span>
        )}
        {totalBanked > 0 && (
          <span className="text-xs font-medium px-3 py-1 rounded-full bg-blue-900/30 text-blue-400 border border-blue-500/30">
            ${totalBanked.toLocaleString()} banked → redistributed to Sun Windows
          </span>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sublabel,
  color,
}: {
  label: string;
  value: string;
  sublabel?: string;
  color: string;
}) {
  return (
    <div className="bg-slate-800/50 rounded-lg p-3 text-center">
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className={`text-lg font-bold ${color}`}>{value}</p>
      {sublabel && (
        <p className="text-[10px] text-slate-500 mt-0.5">{sublabel}</p>
      )}
    </div>
  );
}
