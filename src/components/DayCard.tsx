"use client";

import { ScoredDay } from "@/lib/types";
import { format, parseISO } from "date-fns";

const ratingConfig = {
  great: { bg: "bg-emerald-900/50", border: "border-emerald-500/50", badge: "bg-emerald-500", label: "Great" },
  good: { bg: "bg-blue-900/30", border: "border-blue-500/40", badge: "bg-blue-500", label: "Good" },
  marginal: { bg: "bg-yellow-900/30", border: "border-yellow-500/40", badge: "bg-yellow-500 text-black", label: "Marginal" },
  washout: { bg: "bg-red-900/30", border: "border-red-500/40", badge: "bg-red-500", label: "Washout" },
};

function WeatherIcon({ code }: { code: number }) {
  if (code === 0 || code === 1) return <span className="text-2xl">&#9728;&#65039;</span>;
  if (code === 2) return <span className="text-2xl">&#9925;</span>;
  if (code === 3) return <span className="text-2xl">&#9729;&#65039;</span>;
  if (code >= 51 && code <= 57) return <span className="text-2xl">&#127782;&#65039;</span>;
  if (code >= 61 && code <= 67) return <span className="text-2xl">&#127783;&#65039;</span>;
  if (code >= 80 && code <= 82) return <span className="text-2xl">&#127783;&#65039;</span>;
  if (code >= 71 && code <= 77) return <span className="text-2xl">&#10052;&#65039;</span>;
  if (code >= 95) return <span className="text-2xl">&#9889;</span>;
  return <span className="text-2xl">&#9729;&#65039;</span>;
}

export default function DayCard({ day }: { day: ScoredDay }) {
  const config = ratingConfig[day.rating];
  const dateObj = parseISO(day.date);
  const isToday = format(new Date(), "yyyy-MM-dd") === day.date;

  return (
    <div
      className={`rounded-xl border p-4 ${config.bg} ${config.border} ${
        isToday ? "ring-2 ring-white/30" : ""
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-sm text-slate-400">
            {isToday ? "Today" : format(dateObj, "EEE")}
          </p>
          <p className="font-semibold">{format(dateObj, "MMM d")}</p>
        </div>
        <WeatherIcon code={day.weatherCode} />
      </div>

      <div className="flex items-center gap-2 mb-3">
        <span
          className={`text-xs font-bold px-2 py-0.5 rounded-full ${config.badge}`}
        >
          {config.label}
        </span>
        <span className="text-xs text-slate-400">{day.workabilityScore}/100</span>
      </div>

      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-400">Temp</span>
          <span>
            {day.tempHigh}° / {day.tempLow}°
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Rain</span>
          <span>{day.precipProbability}%</span>
        </div>
        {day.precipAmount > 0 && (
          <div className="flex justify-between">
            <span className="text-slate-400">Amount</span>
            <span>{day.precipAmount}&quot;</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-slate-400">Wind</span>
          <span>{day.windSpeed} mph</span>
        </div>
      </div>

      {day.reasons.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-600/50">
          {day.reasons.map((reason, i) => (
            <p key={i} className="text-xs text-slate-400 leading-relaxed">
              {reason}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
