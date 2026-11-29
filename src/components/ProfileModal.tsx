'use client';

import React, { useEffect, useRef } from 'react';
import { HouseholdProfile } from '@/types/advice';
import { X, Sliders, Users, Home, Train } from 'lucide-react';
import { translations, TranslationBundle } from '@/lib/i18n/translations';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: HouseholdProfile;
  onSave: (updated: HouseholdProfile) => void;
  lang: 'en' | 'hi';
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

type BooleanProfileKey =
  | 'hasChildren' | 'hasInfants' | 'hasSeniors' | 'hasPregnant'
  | 'hasRespiratoryOrHeartCondition' | 'isAthleteOrOutdoorWorker'
  | 'isDailyCommuter' | 'isStudent' | 'hasAirPurifier' | 'hasBalconyOrPlants';

const VALID_COMMUTE_MODES: Array<HouseholdProfile['commuteMode']> = [
  'metro', 'bus', 'car', 'two-wheeler', 'walk', 'work-from-home',
];

const getSensitiveFields = (t: TranslationBundle): Array<{ id: BooleanProfileKey; label: string }> => [
  { id: 'hasChildren', label: t.members.children },
  { id: 'hasInfants', label: t.members.infants },
  { id: 'hasSeniors', label: t.members.seniors },
  { id: 'hasPregnant', label: t.members.pregnant },
  { id: 'hasRespiratoryOrHeartCondition', label: t.members.respiratory },
  { id: 'isAthleteOrOutdoorWorker', label: t.members.athletes },
  { id: 'isDailyCommuter', label: t.members.commuter },
  { id: 'isStudent', label: t.members.student },
];

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll<HTMLElement>(selector));
}

function handleTabTrap(e: KeyboardEvent, container: HTMLElement | null) {
  if (e.key !== 'Tab' || !container) return;
  const focusable = getFocusableElements(container);
  if (focusable.length === 0) return;
  const first = focusable[0]!;
  const last = focusable[focusable.length - 1]!;
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

function SensitiveMembersSection({ formData, toggleField, t }: {
  formData: HouseholdProfile; toggleField: (field: BooleanProfileKey) => void; t: TranslationBundle;
}) {
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mb-3">
        <Users className="w-3.5 h-3.5" aria-hidden="true" />{t.profileNotesTitle}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {getSensitiveFields(t).map(({ id, label }) => {
          const checked = Boolean(formData[id]);
          return (
            <label
              key={id}
              className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer transition select-none ${
                checked ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200' : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
              }`}
            >
              <input type="checkbox" checked={checked} onChange={() => toggleField(id)} className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4" />
              <span>{label}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function CommuteSection({ formData, setFormData, t }: {
  formData: HouseholdProfile; setFormData: React.Dispatch<React.SetStateAction<HouseholdProfile>>; t: TranslationBundle;
}) {
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mb-3">
        <Train className="w-3.5 h-3.5" aria-hidden="true" />Primary Commute Mode
      </h3>
      <select
        aria-label="Primary Commute Mode"
        value={formData.commuteMode}
        onChange={(e) => {
          const val = e.target.value as HouseholdProfile['commuteMode'];
          if (VALID_COMMUTE_MODES.includes(val)) setFormData((prev) => ({ ...prev, commuteMode: val }));
        }}
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        {Object.entries(t.commuteModes).map(([val, label]) => <option key={val} value={val}>{label}</option>)}
      </select>
    </div>
  );
}

function IndoorAssetsSection({ formData, setFormData, toggleField, t }: {
  formData: HouseholdProfile; setFormData: React.Dispatch<React.SetStateAction<HouseholdProfile>>; toggleField: (field: BooleanProfileKey) => void; t: TranslationBundle;
}) {
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mb-3">
        <Home className="w-3.5 h-3.5" aria-hidden="true" />Indoor Air Assets
      </h3>
      <div className="space-y-3">
        <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer">
          <span className="text-sm font-medium text-slate-900 dark:text-white">{t.purifierToggle}</span>
          <input type="checkbox" checked={formData.hasAirPurifier} onChange={() => toggleField('hasAirPurifier')} className="rounded text-indigo-600 focus:ring-indigo-500 h-5 w-5" />
        </label>
        {formData.hasAirPurifier && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <label htmlFor="purifier-room-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t.purifierSize}</label>
            <input
              id="purifier-room-size" type="number" min="50" max="1000" step="50" value={formData.purifierRoomSizeSqFt ?? 150}
              onChange={(e) => {
                const num = Number(e.target.value);
                setFormData((prev) => ({ ...prev, purifierRoomSizeSqFt: Number.isFinite(num) && num > 0 ? num : 150 }));
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer">
          <span className="text-sm font-medium text-slate-900 dark:text-white">{t.balconyToggle}</span>
          <input type="checkbox" checked={formData.hasBalconyOrPlants} onChange={() => toggleField('hasBalconyOrPlants')} className="rounded text-indigo-600 focus:ring-indigo-500 h-5 w-5" />
        </label>
      </div>
    </div>
  );
}

function ModalHeader({ title, closeLabel, onClose }: { title: string; closeLabel: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2.5">
        <Sliders className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
        <h2 id="profile-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
      </div>
      <button onClick={onClose} className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" aria-label={closeLabel}>
        <X className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ProfileModal({ isOpen, onClose, profile, onSave, lang, triggerRef }: ProfileModalProps) {
  const [formData, setFormData] = React.useState<HouseholdProfile>(profile);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const t = translations[lang];

  useEffect(() => { setFormData(profile); }, [profile]);

  useEffect(() => {
    if (!isOpen) return;
    const prevFocused = (triggerRef?.current ?? document.activeElement) as HTMLElement | null;
    const firstFocusable = dialogRef.current ? getFocusableElements(dialogRef.current)[0] : undefined;
    firstFocusable?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      handleTabTrap(e, dialogRef.current);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => { window.removeEventListener('keydown', handleKeyDown); prevFocused?.focus?.(); };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;
  const toggleField = (field: BooleanProfileKey) => setFormData((prev) => ({ ...prev, [field]: !prev[field] }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
      <div ref={dialogRef} className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
        <ModalHeader title={t.profileModalTitle} closeLabel={t.close} onClose={onClose} />
        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); onClose(); }} className="mt-5 space-y-6">
          <SensitiveMembersSection formData={formData} toggleField={toggleField} t={t} />
          <CommuteSection formData={formData} setFormData={setFormData} t={t} />
          <IndoorAssetsSection formData={formData} setFormData={setFormData} toggleField={toggleField} t={t} />
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 min-h-[44px] text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">{t.close}</button>
            <button type="submit" className="px-5 py-2 min-h-[44px] text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">{t.saveProfile}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
