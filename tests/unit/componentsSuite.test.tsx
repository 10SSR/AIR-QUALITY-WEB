import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AQIGauge } from '@/components/AQIGauge';
import { AdviceCard } from '@/components/AdviceCard';
import { BestWindowCard } from '@/components/BestWindowCard';
import { Navbar } from '@/components/Navbar';
import { ObservationProvenance } from '@/components/ObservationProvenance';
import { ProfileModal } from '@/components/ProfileModal';
import { translations } from '@/lib/i18n/translations';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile } from '@/types/advice';

describe('React UI Components (WCAG 2.2 AA & Interaction)', () => {
  const t = translations.en;

  it('renders AQIGauge with accessible text alternatives and pollutant metrics', () => {
    render(
      <AQIGauge
        aqi={425}
        category="Severe"
        dominantPollutant="PM2.5"
        pm25={290}
        pm10={440}
        whoPm25Ratio="19.3x"
        whoPm10Ratio="9.8x"
        categoryLabel="Severe"
      />
    );

    expect(screen.getByText('425')).toBeInTheDocument();
    expect(screen.getByText('Severe')).toBeInTheDocument();
    expect(screen.getByText('290')).toBeInTheDocument();
    expect(screen.getByText('440')).toBeInTheDocument();
    expect(screen.getByText('19.3x')).toBeInTheDocument();

    const gauge = screen.getByRole('region', { name: /Air Quality Index: 425, Category: Severe/i });
    expect(gauge).toBeInTheDocument();
  });

  it('renders AdviceCard and expands/collapses scientific rationale with aria-expanded', () => {
    render(
      <AdviceCard
        index={0}
        action="Shift morning jog to mid-day"
        why="Cold night air compresses smog close to ground."
        impact="Reduces peak sub-micron particulate inhalation."
        whenToDo="12:00 PM - 3:00 PM"
        whyLabel="Why This Works"
        impactLabel="Expected Impact"
      />
    );

    expect(screen.getByText('Shift morning jog to mid-day')).toBeInTheDocument();
    expect(screen.getByText('⏱ 12:00 PM - 3:00 PM')).toBeInTheDocument();

    const toggleButton = screen.getByRole('button', { name: /scientific rationale/i });
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');

    // Click to expand
    fireEvent.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Cold night air compresses smog close to ground.')).toBeInTheDocument();
    expect(screen.getByText('Reduces peak sub-micron particulate inhalation.')).toBeInTheDocument();

    // Click to collapse
    fireEvent.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
  });

  it('renders BestWindowCard with 2-hour window and guidance', () => {
    const windowData = {
      startTime: '01:00 PM',
      endTime: '03:00 PM',
      avgAqi: 75,
      category: 'Satisfactory' as const,
      recommendation: 'Optimal time for outdoor walks.',
    };

    render(
      <BestWindowCard
        windowData={windowData}
        title="Best Window"
        subtitle="Lowest predicted ambient density"
        lang="en"
      />
    );

    expect(screen.getByText('Best Window')).toBeInTheDocument();
    expect(screen.getByText(/01:00 PM — 03:00 PM/)).toBeInTheDocument();
    expect(screen.getByText(/Avg AQI: 75/)).toBeInTheDocument();
  });

  it('renders Navbar with functional toggle buttons', () => {
    const onToggleLang = vi.fn();
    const onOpenProfile = vi.fn();
    const onToggleDemo = vi.fn();

    render(
      <Navbar
        t={t}
        demoMode={false}
        onToggleLanguage={onToggleLang}
        onOpenProfile={onOpenProfile}
        onToggleDemo={onToggleDemo}
      />
    );

    expect(screen.getByText(t.appName)).toBeInTheDocument();

    fireEvent.click(screen.getByText(t.languageToggle));
    expect(onToggleLang).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText(t.profileButton));
    expect(onOpenProfile).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText(t.demoToggle));
    expect(onToggleDemo).toHaveBeenCalledTimes(1);
  });

  it('renders ObservationProvenance with source, station, and live indicator', () => {
    const mockSnapshot: AirSnapshot = {
      location: 'Noida',
      lat: 28.53,
      lon: 77.39,
      pm25: 180,
      pm10: 280,
      aqi: 345,
      category: 'Very Poor',
      dominantPollutant: 'PM2.5',
      dataType: 'measured',
      source: 'OpenAQ v3',
      stationName: 'Sector 62 Station',
      distanceKm: 2.4,
      observedAt: '2026-11-28T08:00:00.000Z',
      fetchedAt: '2026-11-28T08:10:00.000Z',
      forecastHourly: [],
    };

    render(
      <ObservationProvenance
        snapshot={mockSnapshot}
        t={t}
        relativeTime="5 min ago"
      />
    );

    expect(screen.getByText(/OpenAQ v3/)).toBeInTheDocument();
    expect(screen.getByText(/Measured: Sector 62 Station \(2.4 km\)/)).toBeInTheDocument();
    expect(screen.getByText(/5 min ago/)).toBeInTheDocument();
    expect(screen.getByText(t.live)).toBeInTheDocument();
  });

  it('renders ObservationProvenance for modelled data without Live badge', () => {
    const modelledSnapshot: AirSnapshot = {
      location: 'Delhi',
      lat: 28.61,
      lon: 77.2,
      pm25: 110,
      pm10: 190,
      aqi: 267,
      category: 'Poor',
      dominantPollutant: 'PM2.5',
      dataType: 'modelled',
      source: 'Open-Meteo High-Resolution Air Quality (CAMS/ECMWF)',
      stationName: 'Atmospheric Model Grid (28.61°N, 77.20°E)',
      observedAt: '2026-11-28T08:00:00.000Z',
      fetchedAt: '2026-11-28T08:10:00.000Z',
      forecastHourly: [],
    };

    render(
      <ObservationProvenance
        snapshot={modelledSnapshot}
        t={t}
        relativeTime="5 min ago"
      />
    );

    expect(screen.getByText('Modelled')).toBeInTheDocument();
    expect(screen.getByText(/Modelled estimate \(CAMS\/ECMWF\), not a ground station reading/)).toBeInTheDocument();
    expect(screen.queryByText(t.live)).not.toBeInTheDocument();
  });

  it('renders ObservationProvenance for demo data with SAMPLE DATA banner', () => {
    const demoSnapshot: AirSnapshot = {
      location: 'Delhi NCR',
      lat: 28.64,
      lon: 77.31,
      pm25: 285,
      pm10: 420,
      aqi: 418,
      category: 'Severe',
      dominantPollutant: 'PM2.5',
      dataType: 'measured',
      source: 'CPCB CAAQMS Station (Demo Mode)',
      stationName: 'Anand Vihar, Delhi - DPCC',
      observedAt: '2026-11-28T08:00:00.000Z',
      fetchedAt: '2026-11-28T08:10:00.000Z',
      forecastHourly: [],
      isDemo: true,
    };

    render(
      <ObservationProvenance
        snapshot={demoSnapshot}
        t={t}
        relativeTime="15 min ago"
      />
    );

    expect(screen.getByText('SAMPLE DATA - NOT LIVE')).toBeInTheDocument();
    expect(screen.queryByText(t.live)).not.toBeInTheDocument();
  });

  it('renders AQIGauge with "Not reported" when PM2.5 or PM10 is null', () => {
    render(
      <AQIGauge
        aqi={160}
        category="Moderate"
        dominantPollutant="PM10"
        pm25={null}
        pm10={190}
        whoPm25Ratio=""
        whoPm10Ratio="4.2x WHO 24h limit"
        categoryLabel="Moderate"
      />
    );

    expect(screen.getAllByText('Not reported').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('190')).toBeInTheDocument();
  });

  it('renders ProfileModal and handles Escape key press to close', () => {
    const onClose = vi.fn();
    const onSave = vi.fn();
    const mockProfile: HouseholdProfile = {
      hasChildren: true,
      hasInfants: false,
      hasSeniors: false,
      hasPregnant: false,
      hasRespiratoryOrHeartCondition: false,
      isAthleteOrOutdoorWorker: false,
      isDailyCommuter: true,
      isStudent: false,
      commuteMode: 'metro',
      hasAirPurifier: true,
      purifierRoomSizeSqFt: 150,
      hasBalconyOrPlants: false,
      language: 'en',
    };

    render(
      <ProfileModal
        isOpen={true}
        onClose={onClose}
        profile={mockProfile}
        onSave={onSave}
        lang="en"
      />
    );

    expect(screen.getByText(t.profileModalTitle)).toBeInTheDocument();

    // Trigger Escape key
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
