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
          <div className="inline-block w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-slate-300 text-lg">Loading weather forecast...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center bg-red-900/30 border border-red-500/40 rounded-2xl p-8 max-w-md">
          <p className="text-red-400 font-bold text-lg mb-2">Failed to load data</p>
          <p className="text-sm text-slate-300">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-6 py-2.5 bg-slate-700 hover:bg-slate-600 rounded-xl text-sm font-medium transition-colors"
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                OutlookCasher
              </h1>
              <p className="text-sm text-slate-300 mt-0.5">
                Predictive ad spend advisor for A+ Powerwashing
              </p>
            </div>
            <div className="text-sm text-slate-400">
              Updated {new Date(data.fetchedAt).toLocaleString()}
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <SeasonOverview
          weeks={data.weeks}
          annualBudget={DEFAULT_CONFIG.annualBudget}
        />

        {data.weeks.map((week, i) => (
          <WeekSection key={week.weekLabel} week={week} index={i} />
        ))}

        {/* How it works */}
        <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-2xl p-6 mt-6">
          <h3 className="text-lg font-bold mb-5">How the Predictive Engine Works</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
            {/* Dual scoring */}
            <div>
              <h4 className="text-slate-200 font-semibold mb-3">Two Scores per Day</h4>
              <div className="space-y-3 text-slate-300">
                <p>
                  <strong className="text-white">OPS (Operational):</strong>{" "}
                  Can we physically work today? Based on rain, temperature,
                  wind gusts, and severe weather.
                </p>
                <p>
                  <strong className="text-white">ADS (Ad Spend):</strong>{" "}
                  Should we buy ads today? Looks 4 days ahead.
                  A rainy Wednesday before a sunny Saturday scores HIGH
                  because homeowners are planning from the couch.
                </p>
              </div>
            </div>

            {/* Alerts & modes */}
            <div>
              <h4 className="text-slate-200 font-semibold mb-3">Alerts & Strategies</h4>
              <div className="space-y-3 text-slate-300">
                <p>
                  <span className="inline-block bg-yellow-400 text-black text-xs font-extrabold px-2 py-0.5 rounded-full mr-1.5">
                    SUN WINDOW
                  </span>
                  Great day within 3 days → 1.2× ad spend boost.
                </p>
                <p>
                  <span className="inline-block bg-blue-500 text-white text-xs font-extrabold px-2 py-0.5 rounded-full mr-1.5">
                    PLAN AHEAD
                  </span>
                  Washout day but high ad value — capture intent.
                </p>
                <p>
                  <span className="inline-block bg-red-600 text-white text-xs font-extrabold px-2 py-0.5 rounded-full mr-1.5">
                    STORM WATCH
                  </span>
                  35+ mph gusts or severe weather — everything paused.
                </p>
                <p>
                  <span className="inline-block bg-orange-500 text-white text-xs font-extrabold px-2 py-0.5 rounded-full mr-1.5">
                    HEAT ADVISORY
                  </span>
                  92°F+ — crews down, but ads stay high (people inside browsing).
                </p>
                <p>
                  <span className="inline-block bg-cyan-400 text-black text-xs font-extrabold px-2 py-0.5 rounded-full mr-1.5">
                    FROZEN
                  </span>
                  Hard freeze, no 48hr thaw — leads decay, spend killed.
                </p>
              </div>
            </div>
          </div>

          {/* Fall cleanup mode */}
          <div className="mt-6 pt-5 border-t border-slate-700/50">
            <h4 className="text-slate-200 font-semibold mb-2">Fall Cleanup Mode (Oct 1 – Nov 15)</h4>
            <p className="text-sm text-slate-300 leading-relaxed">
              Automatically activates for leaf season. Light rain and drizzle are ignored
              (you can blow leaves in mist), but heavy rain and storms still flag.
              Ads shift to prioritize leaf cleanup leads.
            </p>
          </div>

          {/* Ad spend ratings */}
          <div className="mt-5 pt-5 border-t border-slate-700/50">
            <h4 className="text-slate-200 font-semibold mb-3">Ad Spend Ratings</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm text-slate-300">
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-emerald-500 mr-2" />
                <strong className="text-white">Push (70+):</strong> Max spend
              </p>
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-blue-500 mr-2" />
                <strong className="text-white">Steady (45-69):</strong> Normal
              </p>
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-amber-500 mr-2" />
                <strong className="text-white">Reduce (15-44):</strong> Pull back
              </p>
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-red-500 mr-2" />
                <strong className="text-white">Pause (0-14):</strong> Bank it
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-400 mt-5">
            Formula: Ad Score = (Today&apos;s Ops × 30%) + (Best upcoming day × 70%).
            Banked savings from bad weeks are redistributed to the next Sun Window.
            $25k annual budget across a 32-week season (Apr–mid Nov).
            Click &quot;Details&quot; on any day card to see the full scoring math.
          </p>
        </div>
      </main>
    </div>
  );
}
