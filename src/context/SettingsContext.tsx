import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { SettingsContext, type SettingsContextValue } from './settings-context';
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../config/constants';
import { readStorage, writeStorage } from '../lib/storage';
import type { AppSettings, CompanyProfile } from '../types/settings';

const LEGACY_NAMES = new Set(['QuotePro (Pvt) Ltd', 'My Company (Pvt) Ltd']);
const LEGACY_ADDRESSES = new Set(['No. 42, Galle Road\nColombo 03', 'No. 42, Galle Road, Colombo 03']);
const LEGACY_PHONES = new Set(['+94 11 234 5678']);
const LEGACY_EMAILS = new Set(['hello@quotepro.lk']);

function normalizeCompany(saved?: Partial<CompanyProfile>): CompanyProfile {
  const merged = { ...DEFAULT_SETTINGS.company, ...saved };
  return {
    ...merged,
    name: merged.name && !LEGACY_NAMES.has(merged.name) ? merged.name : DEFAULT_SETTINGS.company.name,
    logo: merged.logo || DEFAULT_SETTINGS.company.logo,
    address: merged.address && !LEGACY_ADDRESSES.has(merged.address) ? merged.address : DEFAULT_SETTINGS.company.address,
    phone: merged.phone && !LEGACY_PHONES.has(merged.phone) ? merged.phone : DEFAULT_SETTINGS.company.phone,
    email: merged.email && !LEGACY_EMAILS.has(merged.email) ? merged.email : DEFAULT_SETTINGS.company.email,
    businessHours: merged.businessHours || DEFAULT_SETTINGS.company.businessHours,
  };
}

/** Merges saved settings over the defaults so new fields added later still get values. */
function loadSettings(): AppSettings {
  const saved = readStorage<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  return {
    company: normalizeCompany(saved.company),
    tax: { ...DEFAULT_SETTINGS.tax, ...saved.tax },
    quotation: { ...DEFAULT_SETTINGS.quotation, ...saved.quotation },
  };
}

/** Company profile, default taxes and quotation defaults, saved in localStorage. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.settings, settings);
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, updateSettings, resetSettings }),
    [settings, updateSettings, resetSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
