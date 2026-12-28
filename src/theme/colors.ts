import { EffectiveThemeMode } from '../types/models';

export interface ThemePalette {
  mode: EffectiveThemeMode;
  name: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  emerald: string;
  emeraldSoft: string;
  kerahat: string;
  kerahatSoft: string;
  tabBarBg: string;
  tabBarBorder: string;
  danger: string;
  statusBarStyle: 'light' | 'dark';
}

export const DARK_PALETTE: ThemePalette = {
  mode: 'dark',
  name: 'Gece Huzuru',
  background: '#0D1318',
  surface: '#151E26',
  surfaceElevated: '#1C2732',
  border: '#22303C',
  textPrimary: '#F2F5F7',
  textSecondary: '#A8B7C4',
  textMuted: '#6E8090',
  accent: '#D4A853',
  accentSoft: 'rgba(212, 168, 83, 0.14)',
  accentText: '#0D1318',
  emerald: '#2E8B6E',
  emeraldSoft: 'rgba(46, 139, 110, 0.16)',
  kerahat: '#E07A5F',
  kerahatSoft: 'rgba(224, 122, 95, 0.16)',
  tabBarBg: '#111920',
  tabBarBorder: '#1E2A35',
  danger: '#E06C65',
  statusBarStyle: 'light',
};

export const LIGHT_PALETTE: ThemePalette = {
  mode: 'light',
  name: 'Seher Fildişi',
  background: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceElevated: '#F0ECE3',
  border: '#E6E1D6',
  textPrimary: '#16211D',
  textSecondary: '#4E5E57',
  textMuted: '#808E87',
  accent: '#1B5E4B',
  accentSoft: 'rgba(27, 94, 75, 0.10)',
  accentText: '#FFFFFF',
  emerald: '#1B5E4B',
  emeraldSoft: 'rgba(27, 94, 75, 0.10)',
  kerahat: '#D96245',
  kerahatSoft: 'rgba(217, 98, 69, 0.12)',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E6E1D6',
  danger: '#C94A3E',
  statusBarStyle: 'dark',
};

export function getPalette(mode: EffectiveThemeMode): ThemePalette {
  return mode === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}
