import { InfluxDB } from '@influxdata/influxdb-client';
import prisma from './prisma';
import { calculateExpectedYield } from './physics-engine';
import { cookies } from 'next/headers';

// ─── Constants ────────────────────────────────────────────────────────────────────

/** How long to reuse a weather API response before fetching again (15 minutes). */
const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;

/**
 * Minimum expected output (W) before anomaly detection fires.
 * Below this the sun is too low for a meaningful efficiency comparison.
 */
const ANOMALY_MIN_EXPECTED_WATTS = 50;

/**
 * If actual output falls below this fraction of expected, an EFFICIENCY_DROP
 * alert is raised. 0.70 = 70%, meaning a 30%+ deviation triggers an alert.
 */
const ANOMALY_EFFICIENCY_THRESHOLD = 0.70;

/** InfluxDB time window for the mean wattage query. */
const INFLUX_LOOKBACK_WINDOW = "-15m";

/** Fallback panel tilt angle (degrees) used when no telemetry snapshot exists. */
const DEFAULT_FALLBACK_PANEL_ANGLE = 30;

// ─── InfluxDB config ──────────────────────────────────────────────────────────────

const url = process.env.INFLUXDB_URL || '';
const token = process.env.INFLUXDB_TOKEN || '';
const org = process.env.INFLUXDB_ORG || '';
const bucket = process.env.INFLUXDB_BUCKET || '';

export interface AnalysisResult {
  actualWatts: number;
  expectedWatts: number;
  efficiency: number;
  timestamp: string;
  triggeredAlert: boolean;
  weather: {
    temp: number;
    clouds: number;
  }
}

// In-memory cache for weather API to avoid rate limits
const weatherCache = new Map<string, { temp: number; clouds: number; timestamp: number }>();

async function fetchWeatherData(latitude: number | null, longitude: number | null): Promise<{ temp: number; clouds: number }> {
  let temp = 25;
  let clouds = 0;

  const hasCoordinates = latitude != null && longitude != null && process.env.WEATHER_API_KEY;
  if (!hasCoordinates) {
    return { temp, clouds };
  }

  const now = Date.now();
  const cacheKey = `${latitude},${longitude}`;
  const cached = weatherCache.get(cacheKey);
  const isWeatherCacheValid = cached && now - cached.timestamp < WEATHER_CACHE_TTL_MS;
  if (isWeatherCacheValid) {
    return { temp: cached!.temp, clouds: cached!.clouds };
  }

  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${process.env.WEATHER_API_KEY}&units=metric`
    );
    if (response.ok) {
      const data = await response.json();
      temp = data.main.temp;
      clouds = data.clouds.all;
      weatherCache.set(cacheKey, { temp, clouds, timestamp: now });
    } else {
      console.error("Weather API failed, using defaults", await response.text());
    }
  } catch (error) {
    console.error("Weather fetch error", error);
  }

  return { temp, clouds };
}

async function fetchTelemetryData(
  projectId: string,
  snapshot: { lastWatts: number; lastPanelAngle: number } | null
): Promise<{ actualWatts: number; panelAngle: number }> {
  
  // fallow-ignore-next-line complexity
  const getFallback = () => ({
    actualWatts: snapshot?.lastWatts ?? 0,
    panelAngle: snapshot?.lastPanelAngle ?? DEFAULT_FALLBACK_PANEL_ANGLE
  });

  const isInfluxConfigured = !!(url && token);
  if (!isInfluxConfigured) {
    return getFallback();
  }

  try {
    const queryApi = new InfluxDB({ url, token }).getQueryApi(org);
    const fluxQuery = `
      from(bucket: "${bucket}")
        |> range(start: ${INFLUX_LOOKBACK_WINDOW})
        |> filter(fn: (r) => r["_measurement"] == "telemetry")
        |> filter(fn: (r) => r["projectId"] == "${projectId}")
        |> filter(fn: (r) => r["_field"] == "watts" or r["_field"] == "panelAngle")
        |> mean()
    `;
    
    interface TelemetryRow {
      _field?: string;
      _value?: unknown;
    }
    const rows: TelemetryRow[] = [];
    for await (const { values, tableMeta } of queryApi.iterateRows(fluxQuery)) {
      rows.push(tableMeta.toObject(values) as TelemetryRow);
    }

    const wattsRow = rows.find(r => r._field === 'watts');
    const angleRow = rows.find(r => r._field === 'panelAngle');
    
    let actualWatts: number | undefined;
    let panelAngle: number | undefined;

    if (wattsRow && typeof wattsRow._value === 'number') {
      actualWatts = wattsRow._value;
    }
    
    if (angleRow && typeof angleRow._value === 'number') {
      panelAngle = angleRow._value;
    }

    const hasInfluxData = wattsRow || angleRow;
    if (hasInfluxData) {
      await prisma.telemetrySnapshot.upsert({
        where: { projectId },
        create: { 
          projectId, 
          lastWatts: actualWatts ?? snapshot?.lastWatts ?? 0, 
          lastPanelAngle: panelAngle ?? snapshot?.lastPanelAngle ?? DEFAULT_FALLBACK_PANEL_ANGLE 
        },
        update: { 
          lastWatts: actualWatts ?? snapshot?.lastWatts ?? 0, 
          lastPanelAngle: panelAngle ?? snapshot?.lastPanelAngle ?? DEFAULT_FALLBACK_PANEL_ANGLE 
        }
      });
    }

    return { 
      actualWatts: actualWatts ?? snapshot?.lastWatts ?? 0, 
      panelAngle: panelAngle ?? snapshot?.lastPanelAngle ?? DEFAULT_FALLBACK_PANEL_ANGLE 
    };
  } catch (e) {
    console.error('InfluxDB Query Error, attempting fallback to PostgreSQL:', e);
    return getFallback();
  }
}

async function detectAndAlertAnomalies(projectId: string, actualWatts: number, expectedWatts: number): Promise<boolean> {
  const isAnomalyDetected =
    expectedWatts > ANOMALY_MIN_EXPECTED_WATTS &&
    actualWatts < expectedWatts * ANOMALY_EFFICIENCY_THRESHOLD;

  if (!isAnomalyDetected) {
    return false;
  }

  const alertType = 'EFFICIENCY_DROP';
  
  await prisma.maintenanceAlert.upsert({
    where: {
      projectId_activeKey: { projectId, activeKey: alertType }
    },
    update: {
      severity: 'WARNING',
      updatedAt: new Date(), 
    },
    create: {
      projectId,
      type: alertType,
      activeKey: alertType, 
      message: "Efficiency has dropped below expected thresholds.",
      severity: 'WARNING',
    }
  });

  return true;
}

// fallow-ignore-next-line complexity
export async function runAIAnalysis(projectId: string): Promise<AnalysisResult> {
  const isMock = await checkIsMockMode();
  if (isMock) {
    const temp = 22;
    const clouds = 40;
    const expectedWatts = 280;
    const actualWatts = 185; // ~66% efficiency (triggers warning)
    const efficiencyPercentage = (actualWatts / expectedWatts) * 100;
    
    const alertType = 'EFFICIENCY_DROP';
    await prisma.maintenanceAlert.upsert({
      where: {
        projectId_activeKey: { projectId, activeKey: alertType }
      },
      update: {
        severity: 'WARNING',
        updatedAt: new Date(),
      },
      create: {
        projectId,
        type: alertType,
        activeKey: alertType,
        message: "[MOCK] Solar array efficiency has dropped to 66% due to simulated panel dust/accumulation.",
        severity: 'WARNING',
      }
    });

    return {
      actualWatts,
      expectedWatts,
      efficiency: efficiencyPercentage,
      timestamp: new Date().toISOString(),
      triggeredAlert: true,
      weather: { temp, clouds }
    };
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { snapshot: true }
  });

  if (!project) {
    throw new Error('Project not found');
  }

  // 1. Fetch Weather
  const { temp, clouds } = await fetchWeatherData(project.latitude, project.longitude);

  // 2. Fetch InfluxDB Average Wattage
  const { actualWatts, panelAngle } = await fetchTelemetryData(projectId, project.snapshot);

  // 3. Feed to Physics Engine
  const prediction = calculateExpectedYield({
    latitude: project.latitude || 0,
    longitude: project.longitude || 0,
    panelAngle,
    cloudCover: clouds,
    temperature: temp,
    timestamp: new Date(),
  });

  const expectedWatts = prediction.expectedYield;
  const efficiencyPercentage = expectedWatts > 0 ? (actualWatts / expectedWatts) * 100 : 0;

  // 4. Anomaly Detection & Alerting
  const triggeredAlert = await detectAndAlertAnomalies(projectId, actualWatts, expectedWatts);

  return {
    actualWatts,
    expectedWatts,
    efficiency: efficiencyPercentage,
    timestamp: new Date().toISOString(),
    triggeredAlert,
    weather: { temp, clouds }
  };
}

async function checkIsMockMode(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get("solarx-mock-mode")?.value === "true";
  } catch {
    return false;
  }
}

function generateMockHistoricalYield(window: '24h' | '7d' | '30d'): HistoricalYieldPoint[] {
  const result: HistoricalYieldPoint[] = [];
  const now = Date.now();
  
  let pointsCount = 48; // default 24h
  let timeStepMinutes = 30;
  
  if (window === '7d') {
    pointsCount = 28; // 4 points per day * 7
    timeStepMinutes = 360; // 6h
  } else if (window === '30d') {
    pointsCount = 30; // 1 point per day * 30
    timeStepMinutes = 1440; // 24h
  }
  
  for (let i = pointsCount - 1; i >= 0; i--) {
    const timestamp = new Date(now - i * timeStepMinutes * 60 * 1000);
    const hour = timestamp.getHours() + timestamp.getMinutes() / 60;
    
    // Day/night curve
    const sunFactor = Math.max(0, Math.sin((hour - 6) * Math.PI / 12));
    
    let expected = sunFactor * 400; // 400W peak
    let actual = 0;
    
    if (sunFactor > 0) {
      const dayFactor = timestamp.getDate() % 3 === 0 ? 0.6 : 0.95; // some days are cloudier
      const weatherFluctuation = 0.9 + Math.random() * 0.1;
      expected = expected * dayFactor;
      actual = expected * (0.85 + Math.random() * 0.12) * weatherFluctuation;
    }
    
    result.push({
      time: timestamp.toISOString(),
      actual: Math.round(actual),
      expected: Math.round(expected),
    });
  }
  
  return result;
}

export interface HistoricalYieldPoint {
  time: string;       // ISO 8601, bucket start
  actual: number;     // mean watts for bucket
  expected: number;   // physics-engine prediction for bucket
}

export async function getHistoricalYield(
  projectId: string,
  window: '24h' | '7d' | '30d'
): Promise<HistoricalYieldPoint[]> {
  const isMock = await checkIsMockMode();
  if (isMock) {
    return generateMockHistoricalYield(window);
  }

  const isInfluxConfigured = !!(url && token);
  if (!isInfluxConfigured) {
    return [];
  }

  // Determine aggregate window parameter
  let startRange = '-24h';
  let everyPeriod = '30m';
  if (window === '7d') {
    startRange = '-7d';
    everyPeriod = '6h';
  } else if (window === '30d') {
    startRange = '-30d';
    everyPeriod = '1d';
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
  });

  const latitude = project?.latitude ?? 0;
  const longitude = project?.longitude ?? 0;

  try {
    const queryApi = new InfluxDB({ url, token }).getQueryApi(org);
    const fluxQuery = `
      from(bucket: "${bucket}")
        |> range(start: ${startRange})
        |> filter(fn: (r) => r["_measurement"] == "telemetry")
        |> filter(fn: (r) => r["projectId"] == "${projectId}")
        |> filter(fn: (r) => r["_field"] == "watts" or r["_field"] == "panelAngle")
        |> aggregateWindow(every: ${everyPeriod}, fn: mean, createEmpty: false)
    `;

    const rows: Record<string, unknown>[] = [];
    for await (const { values, tableMeta } of queryApi.iterateRows(fluxQuery)) {
      rows.push(tableMeta.toObject(values) as Record<string, unknown>);
    }

    const bucketMap = new Map<string, { watts?: number; panelAngle?: number }>();
    for (const row of rows) {
      const timeStr = row._time;
      if (typeof timeStr !== 'string') continue;

      let b = bucketMap.get(timeStr);
      if (!b) {
        b = {};
        bucketMap.set(timeStr, b);
      }

      const field = row._field;
      const val = row._value;
      if (typeof val === 'number') {
        if (field === 'watts') {
          b.watts = val;
        } else if (field === 'panelAngle') {
          b.panelAngle = val;
        }
      }
    }

    const result: HistoricalYieldPoint[] = [];
    const sortedTimes = Array.from(bucketMap.keys()).sort();

    for (const timeStr of sortedTimes) {
      const b = bucketMap.get(timeStr)!;
      const actual = b.watts ?? 0;
      const panelAngle = b.panelAngle ?? DEFAULT_FALLBACK_PANEL_ANGLE;

      const prediction = calculateExpectedYield({
        latitude,
        longitude,
        panelAngle,
        cloudCover: 0,
        temperature: 25,
        timestamp: new Date(timeStr),
      });

      result.push({
        time: new Date(timeStr).toISOString(),
        actual,
        expected: prediction.expectedYield,
      });
    }

    return result;
  } catch (error) {
    console.error('Error fetching historical yield from InfluxDB:', error);
    return [];
  }
}

