'use server';

import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { ActionResponse } from "@/lib/types";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface WeatherData {
  /** Current temperature in Celsius */
  tempC: number;
  /** Relative humidity 0–100 % */
  humidity: number;
  /** Cloud cover 0–100 % */
  cloudCover: number;
  /** External wind speed in km/h */
  windKph: number;
  /** Atmospheric pressure in hPa */
  pressureHpa: number;
  /** Human-readable condition label (e.g. "Partly Cloudy") */
  condition: string;
  /** OpenWeatherMap icon code (e.g. "02d") */
  iconCode: string;
  /** City/town name returned by OWM (e.g. "Quezon City") */
  cityName: string;
  /** Sunrise as UTC epoch seconds */
  sunriseEpoch: number;
  /** Sunset as UTC epoch seconds */
  sunsetEpoch: number;
  /** UTC epoch of when this data was fetched (for display freshness) */
  fetchedAt: number;
}

// ─── Cache ───────────────────────────────────────────────────────────────────

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

interface CacheEntry {
  data: WeatherData;
  timestamp: number;
}

const weatherCache = new Map<string, CacheEntry>();

// External cache configuration (Upstash Redis REST endpoint)
const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

async function getExternalCachedWeather(key: string): Promise<WeatherData | null> {
  if (!upstashUrl || !upstashToken) return null;
  try {
    const res = await fetch(`${upstashUrl}/get/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${upstashToken}` },
      // 2-second timeout to prevent blocking Next.js if Upstash is unresponsive
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const payload = await res.json();
      if (payload && typeof payload.result === "string") {
        const entry = JSON.parse(payload.result) as CacheEntry;
        if (Date.now() - entry.timestamp < CACHE_TTL_MS) {
          return entry.data;
        }
      }
    }
  } catch (err) {
    console.warn("[weather] Failed to fetch from Upstash Redis:", err);
  }
  return null;
}

async function setExternalCachedWeather(key: string, data: WeatherData): Promise<void> {
  if (!upstashUrl || !upstashToken) return;
  try {
    const entry: CacheEntry = { data, timestamp: Date.now() };
    const value = JSON.stringify(entry);
    const ttlSeconds = Math.ceil(CACHE_TTL_MS / 1000);
    // Upstash REST SET command with EX parameter
    await fetch(`${upstashUrl}/set/${encodeURIComponent(key)}/${encodeURIComponent(value)}/ex/${ttlSeconds}`, {
      headers: { Authorization: `Bearer ${upstashToken}` },
      signal: AbortSignal.timeout(2000),
    });
  } catch (err) {
    console.warn("[weather] Failed to write to Upstash Redis:", err);
  }
}

// ─── OWM fetch helper ─────────────────────────────────────────────────────────

interface OWMWeatherResponse {
  name: string;
  main: {
    temp: number;
    humidity: number;
    pressure: number;
  };
  clouds: { all: number };
  wind: { speed: number };
  weather: Array<{ description: string; icon: string }>;
  sys: { sunrise: number; sunset: number };
}

async function fetchFromOWM(
  latitude: number,
  longitude: number
): Promise<WeatherData | null> {
  const apiKey = process.env.WEATHER_API_KEY;
  if (!apiKey) {
    console.warn("[weather] WEATHER_API_KEY not set — skipping fetch.");
    return null;
  }

  const url =
    `https://api.openweathermap.org/data/2.5/weather` +
    `?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`;

  try {
    const res = await fetch(url, { next: { revalidate: 0 } });
    if (!res.ok) {
      console.error("[weather] OWM API error:", res.status, await res.text());
      return null;
    }

    const raw: unknown = await res.json();

    // Narrow the unknown API response
    const d = raw as OWMWeatherResponse;
    const condition = d.weather?.[0]?.description ?? "Unknown";
    const iconCode = d.weather?.[0]?.icon ?? "01d";

    return {
      tempC: Math.round(d.main.temp * 10) / 10,
      humidity: d.main.humidity,
      cloudCover: d.clouds.all,
      // OWM returns wind in m/s — convert to km/h
      windKph: Math.round(d.wind.speed * 3.6 * 10) / 10,
      pressureHpa: d.main.pressure,
      condition: condition.charAt(0).toUpperCase() + condition.slice(1),
      iconCode,
      cityName: d.name ?? "",
      sunriseEpoch: d.sys.sunrise,
      sunsetEpoch: d.sys.sunset,
      fetchedAt: Date.now(),
    };
  } catch (err) {
    console.error("[weather] Fetch failed:", err);
    return null;
  }
}

// ─── Server Action ────────────────────────────────────────────────────────────

/**
 * Fetches current weather conditions for the active project's coordinates.
 *
 * - Verifies the session and project ownership before fetching.
 * - Returns `{ success: false, code: "NO_LOCATION" }` if lat/lon are not
 *   configured on the project.
 * - Caches results for 15 minutes to stay within OWM free-tier rate limits.
 */
export async function getWeatherData(
  projectId: string
): Promise<ActionResponse<WeatherData>> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  // Verify ownership and fetch coordinates
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { latitude: true, longitude: true },
  });

  if (!project) {
    return { success: false, error: "Project not found" };
  }

  if (project.latitude == null || project.longitude == null) {
    return {
      success: false,
      error: "Location not configured",
      code: "NO_LOCATION",
    };
  }

  const { latitude, longitude } = project;
  const cacheKey = `${latitude},${longitude}`;

  // 1. Try to read from external cache if configured
  const externalData = await getExternalCachedWeather(cacheKey);
  if (externalData) {
    return { success: true, data: externalData };
  }

  // 2. Try in-memory local cache
  const cached = weatherCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return { success: true, data: cached.data };
  }

  // Fetch fresh data from OWM
  const data = await fetchFromOWM(latitude, longitude);

  if (!data) {
    // If we have stale cache, prefer it over nothing
    if (cached) {
      return { success: true, data: cached.data };
    }
    return { success: false, error: "Failed to fetch weather data" };
  }

  // 4. Save to both caches
  weatherCache.set(cacheKey, { data, timestamp: Date.now() });
  await setExternalCachedWeather(cacheKey, data);

  return { success: true, data };
}
