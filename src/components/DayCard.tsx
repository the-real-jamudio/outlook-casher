"use client";

import { ScoredDay } from "@/lib/types";
import { format, parseISO } from "date-fns";

const opRatingConfig = {
  great: { badge: "bg-emerald-500", label: "Great" },
  good: { badge: "bg-blue-500", label: "Good" },
  marginal: { badge: "bg-yellow-500 text-black", label: "Marginal" },
  washout: { badge: "bg-red-500", label: "Washout" },
};

const adRatingConfig = {
  push: { badge: "bg-emerald-500", label: "Push", border: "border-emerald-500/50", bg: "bg-emerald-900/40" },
  steady: { badge: "bg-blue-500", label: "Steady", border: "border-blue-500/40", bg: "bg-blue-900/30" },
  reduce: { badge: "bg-yellow-500 text-black", label: "Reduce", border: "border-yellow-500/40", bg: "bg-yellow-900/30" },
  pause: { badge: "bg-red-500", label: "Pause", border: "border-red-500/40", bg: "bg-red-900/30" },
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
  const adConfig = adRatingConfig[day.adSpendRating];
  const opConfig = opRatingConfig[day.operationalRating];
  const dateObj = parseISO(day.date);
  const isToday = format(new Date(), "yyyy-MM-dd") === day.date;

  return (
    <div
      className={`rounded-xl border p-4 ${adConfig.bg} ${adConfig.border} ${
        isToday ? "ring-2 ring-white/30" : ""
      } ${day.planningAlert ? "ring-2 ring-amber-400/60" : ""} relative`}
    >
      {/* Planning Alert Badge */}
      {day.planningAlert && (
        <div className="absolute -top-2 -right-2 bg-amber-400 text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg">
          PLAN AHEAD
        </div>
      )}

      {/* Sun Window indicator */}
      {day.isSunWindowLeadUp && !day.planningAlert && (
        <div className="absolute -top-2 -right-2 bg-emerald-400 text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg">
          SUN WINDOW
        </div>
      )}

      {/* Frozen indicator */}
      {day.isFrozen && (
        <div className="absolute -top-2 -left-2 bg-cyan-400 text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg">
          FROZEN
        </div>
      )}

      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-sm text-slate-400">
            {isToday ? "Today" : format(dateObj, "EEE")}
          </p>
          <p className="font-semibold">{format(dateObj, "MMM d")}</p>
        </div>
        <WeatherIcon code={day.weatherCode} />
      </div>

      {/* Dual score display */}
      <div className="space-y-1.5 mb-3">
        {/* Operational score */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-500 w-8">OPS</span>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${opConfig.badge}`}
          >
            {opConfig.label}
          </span>
          <span className="text-xs text-slate-500">{day.operationalScore}</span>
        </div>
        {/* Ad spend score */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-500 w-8">ADS</span>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${adConfig.badge}`}
          >
            {adConfig.label}
          </span>
          <span className="text-xs text-slate-500">{day.adSpendScore}</span>
        </div>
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

      {/* Planning alert message */}
      {day.planningAlertMessage && (
        <div className="mt-3 pt-2 border-t border-amber-500/30">
          <p className="text-xs text-amber-300 font-medium leading-relaxed">
            {day.planningAlertMessage}
          </p>
        </div>
      )}

      {/* Ad reasons (collapsed by default, key reason shown) */}
      {day.adReasons.length > 0 && !day.planningAlertMessage && (
        <div className="mt-3 pt-3 border-t border-slate-600/50">
          <p className="text-xs text-slate-500 leading-relaxed">
            {day.adReasons[0]}
          </p>
        </div>
      )}
    </div>
  );
}
