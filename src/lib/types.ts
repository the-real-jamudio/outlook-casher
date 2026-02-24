export type SeasonMode = "pressure-washing" | "fall-cleanup";

export interface DayForecast {
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  tempHigh: number; // Fahrenheit
  tempLow: number;
  precipProbability: number; // 0-100
  precipAmount: number; // inches
  weatherCode: number;
  weatherDescription: string;
  windSpeed: number; // mph (sustained max)
  windGusts: number; // mph (gusts)
}

export interface ScoredDay extends DayForecast {
  // Operational: "Can we wash / blow leaves today?"
  operationalScore: number; // 0-100
  operationalRating: "great" | "good" | "marginal" | "washout";

  // Ad Spend: "Should we buy ads today?" (predictive, looks ahead)
  adSpendScore: number; // 0-100
  adSpendRating: "push" | "steady" | "reduce" | "pause";

  reasons: string[];
  adReasons: string[];

  // Planning alert: washout day but high ad spend because a Sun Window is coming
  planningAlert: boolean;
  planningAlertMessage: string | null;

  // Flags
  isFrozen: boolean;
  isStormWatch: boolean;
  isHeatAdvisory: boolean;
  isSunWindowLeadUp: boolean;
  sunWindowTarget: string | null;

  // Season mode active for this day
  seasonMode: SeasonMode;
}

export interface WeeklyBudget {
  weekLabel: string;
  totalWorkableDays: number;
  totalDays: number;
  averageOperationalScore: number;
  averageAdSpendScore: number;
  recommendedBudget: number;
  recommendedDailyBudget: number;
  budgetReason: string;
  bankedSavings: number;
  days: ScoredDay[];
}

export interface SeasonConfig {
  annualBudget: number;
  seasonStart: string; // MM-DD
  seasonEnd: string; // MM-DD
  fallCleanupStart: string; // MM-DD — when fall cleanup mode activates
  serviceArea: string;
}

export const DEFAULT_CONFIG: SeasonConfig = {
  annualBudget: 25000,
  seasonStart: "04-01",
  seasonEnd: "11-15", // Extended to mid-Nov for fall cleanup
  fallCleanupStart: "10-01", // October 1 — leaf season begins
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

// Weather codes considered "light precipitation" — OK for leaf cleanup
export const LIGHT_PRECIP_CODES = [51, 53, 61, 80];

// Weather codes that are severe / storm-level
export const SEVERE_WEATHER_CODES = [65, 67, 75, 82, 86, 95, 96, 99];
export const MODERATE_WEATHER_CODES = [63, 66, 73, 81, 85];
