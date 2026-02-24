import { DayForecast, WEATHER_CODES } from "./types";
import { format, parseISO } from "date-fns";

// Central point between Monmouth and Ocean counties
const LATITUDE = 40.1;
const LONGITUDE = -74.15;

interface OpenMeteoResponse {
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    weather_code: number[];
    wind_speed_10m_max: number[];
    wind_gusts_10m_max: number[];
  };
}

export async function fetchWeatherForecast(): Promise<DayForecast[]> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", LATITUDE.toString());
  url.searchParams.set("longitude", LONGITUDE.toString());
  url.searchParams.set(
    "daily",
    "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code,wind_speed_10m_max,wind_gusts_10m_max"
  );
  url.searchParams.set("temperature_unit", "fahrenheit");
  url.searchParams.set("wind_speed_unit", "mph");
  url.searchParams.set("precipitation_unit", "inch");
  url.searchParams.set("timezone", "America/New_York");
  url.searchParams.set("forecast_days", "14");

  const response = await fetch(url.toString(), { next: { revalidate: 3600 } });

  if (!response.ok) {
    throw new Error(`Weather API error: ${response.status}`);
  }

  const data: OpenMeteoResponse = await response.json();

  return data.daily.time.map((date, i) => ({
    date,
    dayOfWeek: format(parseISO(date), "EEEE"),
    tempHigh: Math.round(data.daily.temperature_2m_max[i]),
    tempLow: Math.round(data.daily.temperature_2m_min[i]),
    precipProbability: data.daily.precipitation_probability_max[i],
    precipAmount: Math.round(data.daily.precipitation_sum[i] * 100) / 100,
    weatherCode: data.daily.weather_code[i],
    weatherDescription:
      WEATHER_CODES[data.daily.weather_code[i]] || "Unknown",
    windSpeed: Math.round(data.daily.wind_speed_10m_max[i]),
    windGusts: Math.round(data.daily.wind_gusts_10m_max[i]),
  }));
}
