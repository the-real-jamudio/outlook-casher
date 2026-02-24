export interface DayForecast {
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  tempHigh: number; // Fahrenheit
  tempLow: number;
  precipProbability: number; // 0-100
  precipAmount: number; // inches
  weatherCode: number;
  weatherDescription: string;
  windSpeed: number; // mph
}

export interface ScoredDay extends DayForecast {
  workabilityScore: number; // 0-100
  rating: "great" | "good" | "marginal" | "washout";
  reasons: string[];
}

export interface WeeklyBudget {
  weekLabel: string;
  totalWorkableDays: number;
  totalDays: number;
  averageScore: number;
  recommendedBudget: number;
  recommendedDailyBudget: number;
  budgetReason: string;
  days: ScoredDay[];
}

export interface SeasonConfig {
  annualBudget: number;
  seasonStart: string; // MM-DD
  seasonEnd: string; // MM-DD
  serviceArea: string;
}

export const DEFAULT_CONFIG: SeasonConfig = {
  annualBudget: 25000,
  seasonStart: "04-01", // April 1
  seasonEnd: "10-31", // October 31
  serviceArea: "Monmouth & Ocean Counties, NJ",
};

// WMO Weather interpretation codes used by Open-Meteo
export const WEATHER_CODES: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snowfall",
  73: "Moderate snowfall",
  75: "Heavy snowfall",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};
