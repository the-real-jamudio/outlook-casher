"use client";

import { useState } from "react";
import { ScoredDay } from "@/lib/types";
import { format, parseISO } from "date-fns";

const opRatingConfig = {
  great: { badge: "bg-emerald-500 text-white", label: "Great" },
  good: { badge: "bg-blue-500 text-white", label: "Good" },
  marginal: { badge: "bg-amber-500 text-black", label: "Marginal" },
  washout: { badge: "bg-red-500 text-white", label: "Washout" },
};

const adRatingConfig = {
  push: {
    badge: "bg-emerald-500 text-white",
    label: "Push",
    border: "border-emerald-500/60",
    bg: "bg-emerald-950/60",
  },
  steady: {
    badge: "bg-blue-500 text-white",
    label: "Steady",
    border: "border-blue-500/50",
    bg: "bg-blue-950/50",
  },
  reduce: {
    badge: "bg-amber-500 text-black",
    label: "Reduce",
    border: "border-amber-500/50",
    bg: "bg-amber-950/40",
  },
  pause: {
    badge: "bg-red-500 text-white",
    label: "Pause",
    border: "border-red-500/50",
    bg: "bg-red-950/40",
  },
};

function WeatherIcon({ code }: { code: number }) {
  if (code === 0 || code === 1) return <span className="text-3xl">&#9728;&#65039;</span>;
  if (code === 2) return <span className="text-3xl">&#9925;</span>;
  if (code === 3) return <span className="text-3xl">&#9729;&#65039;</span>;
  if (code >= 51 && code <= 57) return <span className="text-3xl">&#127782;&#65039;</span>;
  if (code >= 61 && code <= 67) return <span className="text-3xl">&#127783;&#65039;</span>;
  if (code >= 80 && code <= 82) return <span className="text-3xl">&#127783;&#65039;</span>;
  if (code >= 71 && code <= 77) return <span className="text-3xl">&#10052;&#65039;</span>;
  if (code >= 95) return <span className="text-3xl">&#9889;</span>;
  return <span className="text-3xl">&#9729;&#65039;</span>;
}

export default function DayCard({ day }: { day: ScoredDay }) {
  const [showDetails, setShowDetails] = useState(false);
  const adConfig = adRatingConfig[day.adSpendRating];
  const opConfig = opRatingConfig[day.operationalRating];
  const dateObj = parseISO(day.date);
  const isToday = format(new Date(), "yyyy-MM-dd") === day.date;

  return (
    <div
      className={`rounded-2xl border-2 p-5 ${adConfig.bg} ${adConfig.border} ${
        isToday ? "ring-2 ring-white/40 shadow-lg shadow-white/5" : ""
      } relative transition-all`}
    >
      {/* ===== TOP BADGES ===== */}
      {day.isStormWatch && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-red-600 text-white text-[11px] font-extrabold tracking-wide px-3 py-1 rounded-full shadow-lg shadow-red-500/30 z-10">
          STORM WATCH
        </div>
      )}

      {day.planningAlert && !day.isStormWatch && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-500 text-white text-[11px] font-extrabold tracking-wide px-3 py-1 rounded-full shadow-lg shadow-blue-500/30 z-10">
          PLAN AHEAD
        </div>
      )}

      {day.isSunWindowLeadUp && !day.planningAlert && !day.isStormWatch && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-[11px] font-extrabold tracking-wide px-3 py-1 rounded-full shadow-lg shadow-yellow-400/30 z-10">
          SUN WINDOW
        </div>
      )}

      {day.isHeatAdvisory && !day.isStormWatch && !day.planningAlert && !day.isSunWindowLeadUp && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-orange-500 text-white text-[11px] font-extrabold tracking-wide px-3 py-1 rounded-full shadow-lg shadow-orange-500/30 z-10">
          HEAT ADVISORY
        </div>
      )}

      {day.isFrozen && !day.isStormWatch && (
        <div className="absolute -top-3 left-0 bg-cyan-400 text-black text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-lg z-10">
          FROZEN
        </div>
      )}

      {/* ===== DATE & WEATHER ICON ===== */}
      <div className="flex items-center justify-between mb-3 mt-1">
        <div>
          <p className="text-sm text-slate-300 font-medium">
            {isToday ? "Today" : format(dateObj, "EEE")}
          </p>
          <p className="text-lg font-bold">{format(dateObj, "MMM d")}</p>
        </div>
        <WeatherIcon code={day.weatherCode} />
      </div>

      {/* ===== DUAL SCORES — large and prominent ===== */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-black/20 rounded-lg p-2 text-center">
          <p className="text-[11px] text-slate-400 font-medium mb-0.5">OPS</p>
          <p className="text-2xl font-extrabold leading-none">{day.operationalScore}</p>
          <span
            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${opConfig.badge}`}
          >
            {opConfig.label}
          </span>
        </div>
        <div className="bg-black/20 rounded-lg p-2 text-center">
          <p className="text-[11px] text-slate-400 font-medium mb-0.5">ADS</p>
          <p className="text-2xl font-extrabold leading-none">{day.adSpendScore}</p>
          <span
            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${adConfig.badge}`}
          >
            {adConfig.label}
          </span>
        </div>
      </div>

      {/* ===== WEATHER STATS ===== */}
      <div className="space-y-1.5 text-[15px]">
        <div className="flex justify-between">
          <span className="text-slate-300">Temp</span>
          <span className="font-semibold">
            {day.tempHigh}° / {day.tempLow}°
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-300">Rain</span>
          <span className="font-semibold">{day.precipProbability}%</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-300">Wind</span>
          <span className="font-semibold">
            {day.windSpeed}
            {day.windGusts > day.windSpeed ? ` (${day.windGusts}g)` : ""} mph
          </span>
        </div>
      </div>

      {/* ===== PLANNING ALERT MESSAGE ===== */}
      {day.planningAlertMessage && (
        <div className="mt-3 bg-blue-500/15 border border-blue-500/30 rounded-lg px-3 py-2">
          <p className="text-sm text-blue-200 font-medium leading-snug">
            {day.planningAlertMessage}
          </p>
        </div>
      )}

      {/* ===== FALL CLEANUP INDICATOR ===== */}
      {day.seasonMode === "fall-cleanup" && (
        <div className="mt-2 text-center">
          <span className="text-[10px] font-bold text-orange-300 bg-orange-900/30 px-2 py-0.5 rounded-full">
            LEAF SEASON
          </span>
        </div>
      )}

      {/* ===== DETAILS TOGGLE ===== */}
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="mt-3 w-full text-center text-xs text-slate-400 hover:text-slate-200 transition-colors py-1"
      >
        {showDetails ? "Hide details" : "Details"}
      </button>

      {showDetails && (
        <div className="mt-2 space-y-2 text-xs border-t border-slate-600/40 pt-2">
          {day.reasons.length > 0 && (
            <div>
              <p className="text-slate-300 font-semibold mb-1">Ops Reasons:</p>
              {day.reasons.map((r, i) => (
                <p key={i} className="text-slate-400 leading-relaxed">
                  {r}
                </p>
              ))}
            </div>
          )}
          {day.adReasons.length > 0 && (
            <div>
              <p className="text-slate-300 font-semibold mb-1">Ad Logic:</p>
              {day.adReasons.map((r, i) => (
                <p key={i} className="text-slate-400 leading-relaxed">
                  {r}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

