import { NextResponse } from "next/server";
import { fetchWeatherForecast } from "@/lib/weather";
import { calculateWeeklyBudgets } from "@/lib/budget";
import { DEFAULT_CONFIG } from "@/lib/types";

export const revalidate = 3600; // cache for 1 hour

export async function GET() {
  try {
    const forecast = await fetchWeatherForecast();
    const weeks = calculateWeeklyBudgets(forecast, DEFAULT_CONFIG);

    return NextResponse.json({
      weeks,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Weather API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch weather data" },
      { status: 500 }
    );
  }
}
