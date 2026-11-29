import { z } from 'zod';

export const AQICategorySchema = z.enum([
  'Good',
  'Satisfactory',
  'Moderate',
  'Poor',
  'Very Poor',
  'Severe',
]);

export type AQICategory = z.infer<typeof AQICategorySchema>;

export const HourlyForecastSchema = z
  .object({
    time: z.string().min(1).max(64),
    pm25: z.number().min(0).max(2000),
    pm10: z.number().min(0).max(2000),
    aqi: z.number().min(0).max(1000),
    category: AQICategorySchema,
  })
  .strict();

export type HourlyForecast = z.infer<typeof HourlyForecastSchema>;

export const WeatherDataSchema = z
  .object({
    temperatureC: z.number().min(-60).max(70),
    relativeHumidity: z.number().min(0).max(100),
    windSpeedKmh: z.number().min(0).max(400),
    weatherCode: z.number().int().min(0).max(999).optional(),
  })
  .strict();

export type WeatherData = z.infer<typeof WeatherDataSchema>;

export const AirDataTypeSchema = z.enum(['measured', 'modelled']);
export type AirDataType = z.infer<typeof AirDataTypeSchema>;

export const AirSnapshotSchema = z
  .object({
    location: z.string().min(1).max(200),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    pm25: z.number().min(0).max(2000).nullable(),
    pm10: z.number().min(0).max(2000).nullable(),
    aqi: z.number().min(0).max(1000),
    category: AQICategorySchema,
    dominantPollutant: z.enum(['PM2.5', 'PM10']),
    dataType: AirDataTypeSchema,
    source: z.string().min(1).max(200),
    stationName: z.string().min(1).max(200),
    distanceKm: z.number().min(0).max(1000).optional(),
    observedAt: z.string().min(1).max(64),
    fetchedAt: z.string().min(1).max(64),
    forecastHourly: z.array(HourlyForecastSchema).max(72),
    weather: WeatherDataSchema.optional(),
    isDemo: z.boolean().optional(),
  })
  .strict();

export type AirSnapshot = z.infer<typeof AirSnapshotSchema>;

export interface BestOutdoorWindow {
  startTime: string;
  endTime: string;
  avgAqi: number;
  category: AQICategory;
  recommendation: string;
}

export interface CityPreset {
  id: string;
  name: string;
  hindiName: string;
  state: string;
  lat: number;
  lon: number;
}
