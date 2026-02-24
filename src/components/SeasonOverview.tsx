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

  const baseWeekly = Math.round(annualBudget / 32);

  const planningAlertCount = weeks.reduce(
    (s, w) => s + w.days.filter((d) => d.planningAlert).length,
    0
  );
  const sunWindowCount = weeks.reduce(
    (s, w) => s + w.days.filter((d) => d.isSunWindowLeadUp).length,
    0
  );
  const stormWatchCount = weeks.reduce(
    (s, w) => s + w.days.filter((d) => d.isStormWatch).length,
    0
  );
  const heatAdvisoryCount = weeks.reduce(
    (s, w) => s + w.days.filter((d) => d.isHeatAdvisory).length,
    0
  );

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-2xl p-6 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5">
        <div>
          <h2 className="text-xl font-bold">14-Day Predictive Outlook</h2>
          <p className="text-sm text-slate-300 mt-0.5">
            Monmouth & Ocean Counties, NJ
          </p>
        </div>
        <div className="mt-2 sm:mt-0 text-right">
          <p className="text-xs text-slate-400">Annual Budget</p>
          <p className="text-2xl font-extrabold text-emerald-400">
            ${annualBudget.toLocaleString()}
          </p>
          <p className="text-xs text-slate-400">~${baseWeekly}/wk base</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
        <StatCard
          label="Ops Score"
          value={`${avgOpScore}/100`}
          sublabel="Can we work?"
          color={
            avgOpScore >= 60
              ? "text-emerald-400"
              : avgOpScore >= 40
              ? "text-amber-400"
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
              ? "text-amber-400"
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
        {stormWatchCount > 0 && (
          <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-red-600 text-white shadow-sm">
            {stormWatchCount} Storm Watch day{stormWatchCount !== 1 ? "s" : ""} — spend killed
          </span>
        )}
        {sunWindowCount > 0 && (
          <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-yellow-400 text-black shadow-sm">
            {sunWindowCount} Sun Window day{sunWindowCount !== 1 ? "s" : ""} — ramp before good weather
          </span>
        )}
        {planningAlertCount > 0 && (
          <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-blue-500 text-white shadow-sm">
            {planningAlertCount} Planning Alert{planningAlertCount !== 1 ? "s" : ""} — bad wash, good ad days
          </span>
        )}
        {heatAdvisoryCount > 0 && (
          <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-orange-500 text-white shadow-sm">
            {heatAdvisoryCount} Heat Advisory — crews down, ads up
          </span>
        )}
        {totalBanked > 0 && (
          <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-900/50 text-emerald-300 border border-emerald-500/30 shadow-sm">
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
    <div className="bg-slate-800/60 rounded-xl p-4 text-center">
      <p className="text-xs text-slate-300 font-medium mb-1">{label}</p>
      <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
      {sublabel && (
        <p className="text-[11px] text-slate-400 mt-0.5">{sublabel}</p>
      )}
    </div>
  );
}
