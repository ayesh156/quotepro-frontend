import { createContext } from 'react';
import type { AppSettings } from '../types/settings';

export interface SettingsContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  refreshSettings: () => Promise<void>;
  resetSettings: () => void;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);
