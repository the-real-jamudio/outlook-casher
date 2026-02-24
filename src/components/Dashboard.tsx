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
        setError(err instanceof Error ? err.message : "Failed to load weather data");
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
              <h1 className="text-xl sm:text-2xl font-bold">
                OutlookCasher
              </h1>
              <p className="text-sm text-slate-400">
                Weather-based ad spend advisor for pressure washing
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

        {/* Legend */}
        <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-5 mt-4">
          <h3 className="font-semibold mb-3">How it works</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-400">
            <div>
              <p className="mb-2">
                <span className="inline-block w-3 h-3 rounded-full bg-emerald-500 mr-2" />
                <strong className="text-slate-300">Great (75-100):</strong> Push
                spend hard
              </p>
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-blue-500 mr-2" />
                <strong className="text-slate-300">Good (55-74):</strong> Normal
                spend
              </p>
            </div>
            <div>
              <p className="mb-2">
                <span className="inline-block w-3 h-3 rounded-full bg-yellow-500 mr-2" />
                <strong className="text-slate-300">Marginal (30-54):</strong>{" "}
                Reduce spend
              </p>
              <p>
                <span className="inline-block w-3 h-3 rounded-full bg-red-500 mr-2" />
                <strong className="text-slate-300">Washout (0-29):</strong>{" "}
                Minimize spend
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-4">
            Scores factor in precipitation probability, rain amount, temperature,
            wind speed, and severe weather. Budget is distributed proportionally
            across your $25k annual spend over a 30-week season (Apr-Oct).
          </p>
        </div>
      </main>
    </div>
  );
}
