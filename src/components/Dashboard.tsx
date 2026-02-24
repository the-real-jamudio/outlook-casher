"use client";

import { useEffect, useState } from "react";
import { WeeklyBudget, DEFAULT_CONFIG } from "@/lib/types";
import SeasonOverview from "./SeasonOverview";
import WeekSection from "./WeekSection";

interface ApiResponse {
  weeks: WeeklyBudget[];
  fetchedAt: string;
}

export default function Dashboard() {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/weather");
        if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
        const json: ApiResponse = await res.json();
        setData(json);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load weather data"
        );
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-slate-400">Loading weather forecast...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center bg-red-900/30 border border-red-500/40 rounded-xl p-6 max-w-md">
          <p className="text-red-400 font-bold mb-2">Failed to load data</p>
          <p className="text-sm text-slate-400">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-[var(--card-border)] bg-[var(--card-bg)]">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">OutlookCasher</h1>
              <p className="text-sm text-slate-400">
                Predictive ad spend advisor for pressure washing
              </p>
            </div>
            <div className="text-sm text-slate-500">
              Updated {new Date(data.fetchedAt).toLocaleString()}
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <SeasonOverview
          weeks={data.weeks}
          annualBudget={DEFAULT_CONFIG.annualBudget}
        />

        {data.weeks.map((week, i) => (
          <WeekSection key={week.weekLabel} week={week} index={i} />
        ))}

        {/* How it works */}
        <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-5 mt-4">
          <h3 className="font-semibold mb-4">How the Predictive Engine Works</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            {/* Dual scoring */}
            <div>
              <h4 className="text-slate-300 font-medium mb-2">Two Scores per Day</h4>
              <div className="space-y-2 text-slate-400">
                <p>
                  <strong className="text-slate-300">OPS (Operational):</strong>{" "}
                  &quot;Can we physically wash today?&quot; Based on rain, temperature,
                  wind, and severe weather.
                </p>
                <p>
                  <strong className="text-slate-300">ADS (Ad Spend):</strong>{" "}
                  &quot;Should we buy ads today?&quot; Predictive — looks 4 days ahead.
                  A rainy Wednesday with a sunny Saturday coming scores HIGH for
                  ads because homeowners are in planning mode.
                </p>
              </div>
            </div>

            {/* Key concepts */}
            <div>
              <h4 className="text-slate-300 font-medium mb-2">Key Strategies</h4>
              <div className="space-y-2 text-slate-400">
                <p>
                  <span className="inline-block bg-emerald-500/20 text-emerald-400 text-xs font-bold px-2 py-0.5 rounded-full mr-1">
                    SUN WINDOW
                  </span>
                  Great day within 3 days → 1.2× ad spend boost to capture
                  planners.
                </p>
                <p>
                  <span className="inline-block bg-amber-500/20 text-amber-400 text-xs font-bold px-2 py-0.5 rounded-full mr-1">
                    PLAN AHEAD
                  </span>
                  Washout day but high ad value — homeowners browsing from their
                  couch.
                </p>
                <p>
                  <span className="inline-block bg-cyan-500/20 text-cyan-400 text-xs font-bold px-2 py-0.5 rounded-full mr-1">
                    FROZEN
                  </span>
                  Hard freeze with no thaw in 48hrs — ads killed, leads would
                  decay.
                </p>
              </div>
            </div>
          </div>

          {/* Ad spend ratings */}
          <div className="mt-4 pt-4 border-t border-slate-700/50">
            <h4 className="text-slate-300 font-medium mb-2">Ad Spend Ratings</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm text-slate-400">
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-emerald-500 mr-2" />
                <strong className="text-slate-300">Push (70+):</strong> Max
                spend
              </p>
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-blue-500 mr-2" />
                <strong className="text-slate-300">Steady (45-69):</strong>{" "}
                Normal
              </p>
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-yellow-500 mr-2" />
                <strong className="text-slate-300">Reduce (15-44):</strong> Pull
                back
              </p>
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-red-500 mr-2" />
                <strong className="text-slate-300">Pause (0-14):</strong> Bank
                it
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-4">
            Formula: Ad Score = (Today&apos;s Ops × 30%) + (Best upcoming day × 70%).
            Banked savings from bad weeks are redistributed to the next Sun Window.
            $25k annual budget across a 30-week season (Apr–Oct).
          </p>
        </div>
      </main>
    </div>
  );
}
