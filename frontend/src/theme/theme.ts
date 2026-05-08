import React from 'react';
import { useColorScheme } from 'react-native';

export interface ThemeColors {
  primary: string;
  primaryHover: string;
  primaryFg: string;
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  error: string;
  errorBg: string;
  info: string;
  infoBg: string;
}

export const lightColors: ThemeColors = {
  primary: '#2563EB',
  primaryHover: '#1D4ED8',
  primaryFg: '#FFFFFF',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  text: '#0F172A',
  textMuted: '#64748B',
  success: '#16A34A',
  successBg: '#DCFCE7',
  warning: '#D97706',
  warningBg: '#FEF3C7',
  error: '#DC2626',
  errorBg: '#FEE2E2',
  info: '#0284C7',
  infoBg: '#E0F2FE',
};

export const darkColors: ThemeColors = {
  primary: '#3B82F6',
  primaryHover: '#60A5FA',
  primaryFg: '#FFFFFF',
  background: '#0F172A',
  surface: '#1E293B',
  surfaceAlt: '#0B1220',
  border: '#334155',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  success: '#22C55E',
  successBg: '#14532D',
  warning: '#F59E0B',
  warningBg: '#78350F',
  error: '#EF4444',
  errorBg: '#7F1D1D',
  info: '#38BDF8',
  infoBg: '#0C4A6E',
};

export interface Theme {
  colors: ThemeColors;
  isDark: boolean;
  spacing: (n: number) => number;
  radius: { sm: number; md: number; lg: number; xl: number; full: number };
  shadow: any;
}

export function buildTheme(isDark: boolean, primaryOverride?: string): Theme {
  const base = isDark ? { ...darkColors } : { ...lightColors };
  if (primaryOverride) {
    base.primary = primaryOverride;
  }
  return {
    colors: base,
    isDark,
    spacing: (n: number) => n * 4,
    radius: { sm: 8, md: 12, lg: 16, xl: 20, full: 999 },
    shadow: isDark
      ? { shadowColor: '#000', shadowOpacity: 0, elevation: 0 }
      : {
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 2,
        },
  };
}

export const ThemeContext = React.createContext<Theme>(buildTheme(false));

export function useTheme(): Theme {
  return React.useContext(ThemeContext);
}

export function useSystemDark(): boolean {
  const scheme = useColorScheme();
  return scheme === 'dark';
}
