import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Home from '@/app/page';

const mockAirSnapshot = {
  location: 'Delhi (Anand Vihar)',
  lat: 28.64,
  lon: 77.31,
  pm25: 180,
  pm10: 260,
  aqi: 346,
  category: 'Very Poor',
  dominantPollutant: 'PM2.5',
  dataType: 'measured',
  source: 'CPCB CAAQMS (data.gov.in)',
  stationName: 'Anand Vihar',
  observedAt: new Date().toISOString(),
  fetchedAt: new Date().toISOString(),
  forecastHourly: [
    { time: new Date().toISOString(), pm25: 180, pm10: 260, aqi: 346, category: 'Very Poor' },
    { time: new Date(Date.now() + 3600000).toISOString(), pm25: 160, pm10: 240, aqi: 330, category: 'Very Poor' },
  ],
  isDemo: false,
};

const mockAdviceResponse = {
  advice: {
    headline: 'Very Poor air quality.',
    riskLevel: 'Severe',
    dailyRoutine: [{ action: 'Stay indoors', why: 'High PM2.5', impact: 'Less exposure', whenToDo: 'Today' }],
    indoorAir: [{ action: 'Use HEPA', why: 'Filters PM2.5', impact: 'Cleaner indoor air' }],
    sustainableAlternatives: [{ action: 'Use Metro', why: 'Cuts emissions', impact: 'Lower smog' }],
    profileSpecificNotes: [{ memberType: 'Children', advice: 'Avoid outdoor play' }],
    whatToWatch: 'Wind speed',
    healthDisclaimer: 'Not medical advice.',
    cleanAirScore: 70,
  },
  source: 'gemini',
  isFallback: false,
};

describe('Phase 3 Efficiency - Fetch Call Counts & Request Cancellation', () => {
  let airCalls = 0;
  let adviceCalls = 0;

  beforeEach(() => {
    airCalls = 0;
    adviceCalls = 0;
    localStorage.clear();

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.startsWith('/api/air')) {
          airCalls++;
          return new Response(JSON.stringify(mockAirSnapshot), { status: 200 });
        }
        if (url.startsWith('/api/advice')) {
          adviceCalls++;
          return new Response(JSON.stringify(mockAdviceResponse), { status: 200 });
        }
        return new Response(JSON.stringify({ results: [] }), { status: 200 });
      })
    );
  });

  it('fetches /api/air once on load, 0 times on profile save or language toggle, and once on city change', async () => {
    render(<Home />);

    await waitFor(() => {
      expect(airCalls).toBe(1);
      expect(adviceCalls).toBe(1);
    });

    // Save profile -> 0 /api/air, +1 /api/advice
    fireEvent.click(screen.getByRole('button', { name: /Customize Household Profile/i }));
    fireEvent.submit(screen.getByRole('button', { name: /Save & Update Guidance/i }));

    await waitFor(() => {
      expect(adviceCalls).toBe(2);
    });
    expect(airCalls).toBe(1);

    // Toggle language -> 0 /api/air, +1 /api/advice
    fireEvent.click(screen.getByRole('button', { name: /हिंदी में देखें/i }));

    await waitFor(() => {
      expect(adviceCalls).toBe(3);
      expect(document.documentElement.lang).toBe('hi');
    });
    expect(airCalls).toBe(1);

    // City change -> +1 /api/air, +1 /api/advice
    fireEvent.click(screen.getByRole('button', { name: /मुंबई|Mumbai/i }));

    await waitFor(() => {
      expect(airCalls).toBe(2);
      expect(adviceCalls).toBe(4);
    });
  });
});
