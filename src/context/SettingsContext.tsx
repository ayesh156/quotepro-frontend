import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { SettingsContext, type SettingsContextValue } from './settings-context';
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../config/constants';
import { apiFetch, getAuthToken } from '../lib/api';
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
    secondaryPhone: merged.secondaryPhone ?? DEFAULT_SETTINGS.company.secondaryPhone,
    email: merged.email && !LEGACY_EMAILS.has(merged.email) ? merged.email : DEFAULT_SETTINGS.company.email,
    businessHours: merged.businessHours || DEFAULT_SETTINGS.company.businessHours,
  };
}

function loadSettings(): AppSettings {
  const saved = readStorage<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  return {
    company: normalizeCompany(saved.company),
    tax: { ...DEFAULT_SETTINGS.tax, ...saved.tax },
    quotation: { ...DEFAULT_SETTINGS.quotation, ...saved.quotation },
  };
}

/** Company profile, default taxes and quotation defaults, synced with backend API and localStorage cache. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.settings, settings);
  }, [settings]);

  const syncFromServer = useCallback(async () => {
    const token = getAuthToken();
    if (token) {
      try {
        const remote = await apiFetch<AppSettings>('/settings');
        setSettings({
          company: normalizeCompany(remote.company),
          tax: { ...DEFAULT_SETTINGS.tax, ...remote.tax },
          quotation: { ...DEFAULT_SETTINGS.quotation, ...remote.quotation },
        });
        return;
      } catch {
        // Fall through to public branding endpoint
      }
    }

    try {
      const branding = await apiFetch<Partial<CompanyProfile>>('/settings/branding');
      setSettings((prev) => ({
        ...prev,
        company: normalizeCompany({ ...prev.company, ...branding }),
      }));
    } catch {
      // Offline / demo mode keeps localStorage cache
    }
  }, []);

  useEffect(() => {
    void syncFromServer();
    const onAuthChanged = () => void syncFromServer();
    window.addEventListener('quotepro:auth-changed', onAuthChanged);
    return () => window.removeEventListener('quotepro:auth-changed', onAuthChanged);
  }, [syncFromServer]);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>): Promise<void> => {
    if (getAuthToken()) {
      const saved = await apiFetch<AppSettings>('/settings', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setSettings({
        company: normalizeCompany(saved.company),
        tax: { ...DEFAULT_SETTINGS.tax, ...saved.tax },
        quotation: { ...DEFAULT_SETTINGS.quotation, ...saved.quotation },
      });
      return;
    }

    // Offline / demo fallback when no backend token is active
    setSettings((prev) => ({
      company: patch.company ? normalizeCompany({ ...prev.company, ...patch.company }) : prev.company,
      tax: patch.tax ? { ...prev.tax, ...patch.tax } : prev.tax,
      quotation: patch.quotation ? { ...prev.quotation, ...patch.quotation } : prev.quotation,
    }));
  }, []);

  const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, updateSettings, refreshSettings: syncFromServer, resetSettings }),
    [settings, updateSettings, syncFromServer, resetSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
