import { AirSnapshot, HourlyForecast } from '@/types/air';

function generateDemoForecast(baseAqi: number): HourlyForecast[] {
  const forecasts: HourlyForecast[] = [];
  const now = new Date();
  
  for (let i = 0; i < 24; i++) {
    const time = new Date(now.getTime() + i * 3600 * 1000).toISOString();
    // Diurnal variation: higher in early morning/night, lower in afternoon
    const hour = (now.getHours() + i) % 24;
    const factor = hour >= 13 && hour <= 17 ? 0.75 : hour >= 4 && hour <= 9 ? 1.25 : 1.0;
    const hourAqi = Math.max(25, Math.min(500, Math.round(baseAqi * factor)));
    
    // Reverse estimate approx pm2.5/pm10
    const pm25 = Math.round(hourAqi * 0.7);
    const pm10 = Math.round(hourAqi * 1.2);
    
    let category: HourlyForecast['category'] = 'Moderate';
    if (hourAqi <= 50) category = 'Good';
    else if (hourAqi <= 100) category = 'Satisfactory';
    else if (hourAqi <= 200) category = 'Moderate';
    else if (hourAqi <= 300) category = 'Poor';
    else if (hourAqi <= 400) category = 'Very Poor';
    else category = 'Severe';

    forecasts.push({
      time,
      pm25,
      pm10,
      aqi: hourAqi,
      category,
    });
  }
  return forecasts;
}

export const DEMO_SNAPSHOTS: Record<string, AirSnapshot> = {
  delhi: {
    location: 'Delhi NCR (Anand Vihar)',
    lat: 28.6469,
    lon: 77.3160,
    pm25: 285,
    pm10: 420,
    aqi: 418,
    category: 'Severe',
    dominantPollutant: 'PM2.5',
    source: 'CPCB CAAQMS Station (Demo Mode)',
    stationName: 'Anand Vihar, Delhi - DPCC',
    observedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    fetchedAt: new Date().toISOString(),
    forecastHourly: generateDemoForecast(418),
    weather: {
      temperatureC: 17,
      relativeHumidity: 78,
      windSpeedKmh: 4.5,
    },
    isDemo: true,
  },
  noida: {
    location: 'Noida (Sector 62)',
    lat: 28.6271,
    lon: 77.3725,
    pm25: 230,
    pm10: 360,
    aqi: 385,
    category: 'Very Poor',
    dominantPollutant: 'PM2.5',
    source: 'UPPCB CAAQMS Station (Demo Mode)',
    stationName: 'Sector 62, Noida - UPPCB',
    observedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    fetchedAt: new Date().toISOString(),
    forecastHourly: generateDemoForecast(385),
    weather: {
      temperatureC: 18,
      relativeHumidity: 75,
      windSpeedKmh: 5.2,
    },
    isDemo: true,
  },
  gurugram: {
    location: 'Gurugram (Vikas Sadan)',
    lat: 28.4595,
    lon: 77.0266,
    pm25: 210,
    pm10: 320,
    aqi: 370,
    category: 'Very Poor',
    dominantPollutant: 'PM2.5',
    source: 'HSPCB Station (Demo Mode)',
    stationName: 'Vikas Sadan, Gurugram - HSPCB',
    observedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    fetchedAt: new Date().toISOString(),
    forecastHourly: generateDemoForecast(370),
    weather: {
      temperatureC: 18,
      relativeHumidity: 70,
      windSpeedKmh: 6.1,
    },
    isDemo: true,
  },
  mumbai: {
    location: 'Mumbai (BKC)',
    lat: 19.0607,
    lon: 72.8687,
    pm25: 88,
    pm10: 165,
    aqi: 193,
    category: 'Moderate',
    dominantPollutant: 'PM2.5',
    source: 'MPCB Station (Demo Mode)',
    stationName: 'Bandra Kurla Complex, Mumbai - MPCB',
    observedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    fetchedAt: new Date().toISOString(),
    forecastHourly: generateDemoForecast(193),
    weather: {
      temperatureC: 28,
      relativeHumidity: 65,
      windSpeedKmh: 12.0,
    },
    isDemo: true,
  },
  kolkata: {
    location: 'Kolkata (Victoria Memorial)',
    lat: 22.5448,
    lon: 88.3426,
    pm25: 145,
    pm10: 220,
    aqi: 319,
    category: 'Very Poor',
    dominantPollutant: 'PM2.5',
    source: 'WBPCB Station (Demo Mode)',
    stationName: 'Victoria Memorial, Kolkata - WBPCB',
    observedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    fetchedAt: new Date().toISOString(),
    forecastHourly: generateDemoForecast(319),
    weather: {
      temperatureC: 23,
      relativeHumidity: 68,
      windSpeedKmh: 7.2,
    },
    isDemo: true,
  },
  patna: {
    location: 'Patna (DRM Office)',
    lat: 25.6022,
    lon: 85.1221,
    pm25: 260,
    pm10: 380,
    aqi: 405,
    category: 'Severe',
    dominantPollutant: 'PM2.5',
    source: 'BSPCB Station (Demo Mode)',
    stationName: 'Danapur DRM Office, Patna - BSPCB',
    observedAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    fetchedAt: new Date().toISOString(),
    forecastHourly: generateDemoForecast(405),
    weather: {
      temperatureC: 19,
      relativeHumidity: 80,
      windSpeedKmh: 3.8,
    },
    isDemo: true,
  },
};

export interface DemoCity {
  id: string;
  name: string;
  hindiName: string;
  state: string;
  lat: number;
  lon: number;
}

export const MAJOR_CITIES: DemoCity[] = [
  { id: 'delhi', name: 'Delhi', hindiName: 'दिल्ली', state: 'Delhi NCR', lat: 28.6139, lon: 77.2090 },
  { id: 'noida', name: 'Noida', hindiName: 'नोएडा', state: 'Uttar Pradesh', lat: 28.5355, lon: 77.3910 },
  { id: 'gurugram', name: 'Gurugram', hindiName: 'गुरुग्राम', state: 'Haryana', lat: 28.4595, lon: 77.0266 },
  { id: 'mumbai', name: 'Mumbai', hindiName: 'मुंबई', state: 'Maharashtra', lat: 19.0760, lon: 72.8777 },
  { id: 'kolkata', name: 'Kolkata', hindiName: 'कोलकाता', state: 'West Bengal', lat: 22.5726, lon: 88.3639 },
  { id: 'lucknow', name: 'Lucknow', hindiName: 'लखनऊ', state: 'Uttar Pradesh', lat: 26.8467, lon: 80.9462 },
  { id: 'patna', name: 'Patna', hindiName: 'पटना', state: 'Bihar', lat: 25.5941, lon: 85.1376 },
];
