'use client';

import React from 'react';
import { HouseholdProfile } from '@/types/advice';
import { X, Sliders, Users, Home, Train } from 'lucide-react';
import { translations } from '@/lib/i18n/translations';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: HouseholdProfile;
  onSave: (updated: HouseholdProfile) => void;
  lang: 'en' | 'hi';
}

type BooleanProfileKey =
  | 'hasChildren'
  | 'hasInfants'
  | 'hasSeniors'
  | 'hasPregnant'
  | 'hasRespiratoryOrHeartCondition'
  | 'isAthleteOrOutdoorWorker'
  | 'isDailyCommuter'
  | 'isStudent'
  | 'hasAirPurifier'
  | 'hasBalconyOrPlants';

const VALID_COMMUTE_MODES: Array<HouseholdProfile['commuteMode']> = [
  'metro',
  'bus',
  'car',
  'two-wheeler',
  'walk',
  'work-from-home',
];

function isCommuteMode(val: string): val is HouseholdProfile['commuteMode'] {
  return VALID_COMMUTE_MODES.includes(val as HouseholdProfile['commuteMode']);
}

/**
 * Modal dialogue allowing households to configure sensitive members,
 * daily commute modes, and indoor air mitigation capabilities.
 */
export function ProfileModal({
  isOpen,
  onClose,
  profile,
  onSave,
  lang,
}: ProfileModalProps) {
  const [formData, setFormData] = React.useState<HouseholdProfile>(profile);
  const t = translations[lang];

  React.useEffect(() => {
    setFormData(profile);
  }, [profile]);

  // Handle Escape key to close modal (WCAG 2.1 SC 2.1.2)
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  const toggleField = (field: BooleanProfileKey) => {
    setFormData((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const sensitiveFields: Array<{ id: BooleanProfileKey; label: string }> = [
    { id: 'hasChildren', label: t.members.children },
    { id: 'hasInfants', label: t.members.infants },
    { id: 'hasSeniors', label: t.members.seniors },
    { id: 'hasPregnant', label: t.members.pregnant },
    { id: 'hasRespiratoryOrHeartCondition', label: t.members.respiratory },
    { id: 'isAthleteOrOutdoorWorker', label: t.members.athletes },
    { id: 'isDailyCommuter', label: t.members.commuter },
    { id: 'isStudent', label: t.members.student },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 id="profile-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
              {t.profileModalTitle}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label={t.close}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          {/* Section: Sensitive Members */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-3">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              {t.profileNotesTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sensitiveFields.map(({ id, label }) => {
                const checked = Boolean(formData[id]);
                return (
                  <label
                    key={id}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer transition select-none ${
                      checked
                        ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleField(id)}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Section: Commute Mode */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-3">
              <Train className="w-3.5 h-3.5" aria-hidden="true" />
              Primary Commute Mode
            </h3>
            <select
              value={formData.commuteMode}
              onChange={(e) => {
                const val = e.target.value;
                if (isCommuteMode(val)) {
                  setFormData((prev) => ({ ...prev, commuteMode: val }));
                }
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {Object.entries(t.commuteModes).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Section: Indoor Environment */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-3">
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              Indoor Air Assets
            </h3>
            <div className="space-y-3">
              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer">
                <span className="text-sm font-medium text-slate-900 dark:text-white">
                  {t.purifierToggle}
                </span>
                <input
                  type="checkbox"
                  checked={formData.hasAirPurifier}
                  onChange={() => toggleField('hasAirPurifier')}
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-5 w-5"
                />
              </label>

              {formData.hasAirPurifier && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <label htmlFor="purifier-room-size" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.purifierSize}
                  </label>
                  <input
                    id="purifier-room-size"
                    type="number"
                    min="50"
                    max="1000"
                    step="50"
                    value={formData.purifierRoomSizeSqFt ?? 150}
                    onChange={(e) => {
                      const num = Number(e.target.value);
                      setFormData((prev) => ({
                        ...prev,
                        purifierRoomSizeSqFt: Number.isFinite(num) && num > 0 ? num : 150,
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                  />
                </div>
              )}

              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer">
                <span className="text-sm font-medium text-slate-900 dark:text-white">
                  {t.balconyToggle}
                </span>
                <input
                  type="checkbox"
                  checked={formData.hasBalconyOrPlants}
                  onChange={() => toggleField('hasBalconyOrPlants')}
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-5 w-5"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[44px] text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {t.close}
            </button>
            <button
              type="submit"
              className="px-5 py-2 min-h-[44px] text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {t.saveProfile}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
