import { AirSnapshot, HourlyForecast, WeatherData } from '@/types/air';

export interface AirDataProvider {
  name: string;
  getAirQuality(lat: number, lon: number, locationName?: string): Promise<AirSnapshot | null>;
}

export interface GeocodingResult {
  name: string;
  state?: string;
  country: string;
  lat: number;
  lon: number;
}
