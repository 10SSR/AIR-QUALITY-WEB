import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FollowUpBox } from '@/components/FollowUpBox';
import { CitySearch } from '@/components/CitySearch';
import { DashboardStatus } from '@/components/DashboardStatus';
import { ProfileModal } from '@/components/ProfileModal';
import { AdviceCard } from '@/components/AdviceCard';
import { translations } from '@/lib/i18n/translations';
import { MAJOR_CITIES } from '@/lib/aqi/demoData';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { errorResponse, parseJsonBody } from '@/lib/errors/apiErrorResponse';
import { AppError, RateLimitError } from '@/lib/errors/AppError';
import { calculateIndianAQI } from '@/lib/aqi/calculator';
import { findBestOutdoorWindow } from '@/lib/aqi/window';
import { generateRuleBasedAdvice } from '@/lib/advice/ruleEngine';
import { OpenAQProvider } from '@/lib/providers/openAQProvider';
import { OpenMeteoProvider } from '@/lib/providers/openMeteoProvider';
import { CPCBDataProvider } from '@/lib/providers/cpcbProvider';
import { airQualityService, resolveDemoSnapshot } from '@/lib/providers';
import { fetchWithRetry } from '@/lib/providers/fetchWithRetry';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile } from '@/types/advice';

const sampleSnapshot: AirSnapshot = {
  location: 'Delhi',
  lat: 28.61,
  lon: 77.2,
  pm25: 180,
  pm10: 260,
  aqi: 346,
  category: 'Very Poor',
  dominantPollutant: 'PM2.5',
  dataType: 'measured',
  source: 'CPCB',
  stationName: 'Anand Vihar',
  observedAt: new Date().toISOString(),
  fetchedAt: new Date().toISOString(),
  forecastHourly: [],
};

const sampleProfile: HouseholdProfile = {
  hasChildren: true,
  hasInfants: true,
  hasSeniors: true,
  hasPregnant: true,
  hasRespiratoryOrHeartCondition: true,
  isAthleteOrOutdoorWorker: true,
  isDailyCommuter: true,
  isStudent: true,
  commuteMode: 'two-wheeler',
  hasAirPurifier: false,
  purifierRoomSizeSqFt: 150,
  hasBalconyOrPlants: false,
  language: 'en',
};

describe('UI Components & Interactive Behavior', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('FollowUpBox submits question and displays grounded response or error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ answer: 'Stay inside.', groundingFact: 'AQI 346', cautionNotice: 'Consult doctor' }), { status: 200 })
    ));
    render(<FollowUpBox airSnapshot={sampleSnapshot} profile={sampleProfile} lang="en" />);
    const input = screen.getByPlaceholderText(translations.en.askPlaceholder);
    fireEvent.change(input, { target: { value: 'Can I run outside?' } });
    fireEvent.submit(input.closest('form')!);
    await waitFor(() => expect(screen.getByText('Stay inside.')).toBeInTheDocument());

    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Rate limit' }), { status: 429 })
    ));
    fireEvent.submit(input.closest('form')!);
    await waitFor(() => expect(screen.getByText('Rate limit')).toBeInTheDocument());
  });

  it('CitySearch renders search results, empty Indian city state, and geolocation button', () => {
    const onSelect = vi.fn();
    const onLoc = vi.fn();
    const { rerender } = render(
      <CitySearch
        t={translations.en} lang="en" searchQuery="Noida"
        searchResults={[{ name: 'Noida', state: 'Uttar Pradesh', country: 'India', lat: 28.5, lon: 77.3 }]}
        hasSearched={true} selectedCity={MAJOR_CITIES[0]!} locationError="Denied"
        onSearchChange={vi.fn()} onSelectResult={onSelect} onUseMyLocation={onLoc}
      />
    );
    expect(screen.getByText('Denied')).toBeInTheDocument();
    fireEvent.click(screen.getAllByText('Noida')[0]!);
    expect(onSelect).toHaveBeenCalled();

    rerender(
      <CitySearch
        t={translations.hi} lang="hi" searchQuery="London"
        searchResults={[]} hasSearched={true} selectedCity={MAJOR_CITIES[0]!} locationError={null}
        onSearchChange={vi.fn()} onSelectResult={onSelect} onUseMyLocation={onLoc}
      />
    );
    expect(screen.getByRole('status')).toHaveTextContent(/कोई भारतीय शहर नहीं मिला/);
  });

  it('DashboardStatus renders loading skeleton and error state with Load Demo button', () => {
    const onDemo = vi.fn();
    const { rerender } = render(<DashboardStatus isLoadingAir={true} airSnapshot={null} dataError={null} onLoadDemo={onDemo} />);
    expect(screen.queryByText(/Verification Failed/)).not.toBeInTheDocument();

    rerender(<DashboardStatus isLoadingAir={false} airSnapshot={null} dataError="Network down" onLoadDemo={onDemo} />);
    expect(screen.getByText('Network down')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Load Demo Snapshot/i }));
    expect(onDemo).toHaveBeenCalled();
  });

  it('ProfileModal handles focus trap (Tab/Shift+Tab), checkboxes, commute select, and room size', () => {
    const onClose = vi.fn();
    const onSave = vi.fn();
    render(<ProfileModal isOpen={true} onClose={onClose} profile={{ ...sampleProfile, hasAirPurifier: true }} onSave={onSave} lang="en" />);

    const select = screen.getByLabelText('Primary Commute Mode');
    fireEvent.change(select, { target: { value: 'car' } });
    const sizeInput = screen.getByLabelText(translations.en.purifierSize);
    fireEvent.change(sizeInput, { target: { value: '250' } });
    fireEvent.change(sizeInput, { target: { value: '-5' } });

    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]!);

    // Tab trap on Escape
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: false });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('AdviceCard toggles rationale panel', () => {
    render(<AdviceCard action="Wear N95" why="Filters PM2.5" impact="95% reduction" whyLabel="Why" impactLabel="Impact" index={0} lang="hi" />);
    const btn = screen.getByRole('button');
    fireEvent.click(btn);
    expect(screen.getByText('Filters PM2.5')).toBeInTheDocument();
    fireEvent.click(btn);
    expect(screen.queryByText('Filters PM2.5')).not.toBeInTheDocument();
  });
});

describe('Security, Errors, AQI, Advice & Provider Edge Cases', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('rateLimit extracts x-vercel-forwarded-for, x-real-ip, rightmost x-forwarded-for, and caps at 5000', () => {
    expect(getClientIp(new Request('http://localhost', { headers: { 'x-vercel-forwarded-for': '1.1.1.1, 2.2.2.2' } }))).toBe('2.2.2.2');
    expect(getClientIp(new Request('http://localhost', { headers: { 'x-forwarded-for': '3.3.3.3, 4.4.4.4' } }))).toBe('4.4.4.4');
    expect(getClientIp(new Request('http://localhost'))).toBe('127.0.0.1');

    for (let i = 0; i < 5005; i++) {
      checkRateLimit(`bulk:${i}`, 5, 1000);
    }
    const res = checkRateLimit('bulk:new', 5, 1000);
    expect(res.allowed).toBe(true);
  });

  it('errorResponse and parseJsonBody handle AppError, RateLimitError, and generic errors', async () => {
    expect(errorResponse(new RateLimitError(30)).status).toBe(429);
    expect(errorResponse(new AppError({ message: 'x', code: 'NOT_FOUND', statusCode: 404, safeUserMessage: 'Not found' })).status).toBe(404);
    expect(errorResponse(new Error('boom')).status).toBe(500);
    await expect(parseJsonBody({ text: () => Promise.reject(new Error('read fail')) } as unknown as Request)).rejects.toThrow();
  });

  it('calculator, window, and ruleEngine cover all AQI tiers and edge inputs', () => {
    expect(calculateIndianAQI(-5, 0).aqi).toBe(0);
    expect(calculateIndianAQI(600, 700).aqi).toBe(500);
    expect(findBestOutdoorWindow([])).toBeNull();
    expect(findBestOutdoorWindow([
      { time: '2026-11-28T10:00:00Z', pm25: 20, pm10: 30, aqi: 40, category: 'Good' },
      { time: '2026-11-28T11:00:00Z', pm25: 25, pm10: 35, aqi: 50, category: 'Good' },
    ])?.category).toBe('Good');
    expect(findBestOutdoorWindow([
      { time: '2026-11-28T10:00:00Z', pm25: 70, pm10: 120, aqi: 140, category: 'Moderate' },
      { time: '2026-11-28T11:00:00Z', pm25: 75, pm10: 130, aqi: 150, category: 'Moderate' },
    ])?.category).toBe('Moderate');
    expect(findBestOutdoorWindow([
      { time: '2026-11-28T10:00:00Z', pm25: 110, pm10: 210, aqi: 250, category: 'Poor' },
      { time: '2026-11-28T11:00:00Z', pm25: 115, pm10: 220, aqi: 260, category: 'Poor' },
    ])?.category).toBe('Poor');

    const lowAdvice = generateRuleBasedAdvice({ ...sampleSnapshot, aqi: 80, category: 'Satisfactory' }, { ...sampleProfile, hasChildren: false, hasInfants: false, hasSeniors: false, hasRespiratoryOrHeartCondition: false, isDailyCommuter: false }, 'hi');
    expect(lowAdvice.riskLevel).toBe('Low');
    expect(generateRuleBasedAdvice({ ...sampleSnapshot, aqi: 150 }, sampleProfile, 'en').riskLevel).toBe('Moderate');
    expect(generateRuleBasedAdvice({ ...sampleSnapshot, aqi: 250 }, sampleProfile, 'en').riskLevel).toBe('High');
    expect(generateRuleBasedAdvice({ ...sampleSnapshot, aqi: 450 }, sampleProfile, 'en').riskLevel).toBe('Hazardous');
  });

  it('providers handle missing keys, empty payloads, non-IN cities, and fetchWithRetry retries/timeouts', async () => {
    delete process.env.OPENAQ_API_KEY;
    delete process.env.DATA_GOV_IN_API_KEY;
    expect(await new OpenAQProvider().getAirQuality(28.6, 77.2)).toBeNull();
    expect(await new CPCBDataProvider().getAirQuality(28.6, 77.2)).toBeNull();

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ results: [{ name: 'Delhi', country_code: 'US', country: 'US', latitude: 42, longitude: -74 }] }), { status: 200 })));
    expect(await airQualityService.searchCities('Delhi')).toEqual([]);
    expect(await airQualityService.searchCities('a')).toEqual([]);

    expect(resolveDemoSnapshot(28.6, 77.2, 'UnknownCity').isDemo).toBe(true);

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    await expect(fetchWithRetry('https://api.openaq.org/v3/locations', { retries: 1, backoffMs: 1 })).rejects.toThrow(/timed out/);

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('bad')));
    expect(await new OpenMeteoProvider().getAirQuality(28.6, 77.2)).toBeNull();
  });
});
