import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { ACCENT_PRESETS, hueOf, isHexColor } from '@open-workouts/shared';
import { useAppearance } from './appearance';

/**
 * The home-screen icon follows the accent colour. There is one icon per preset (made by
 * scripts/app-icons.mjs, registered in app.json); Mint is the app's own icon, and a custom colour
 * gets the preset icon closest to it in hue.
 */
type Icons = typeof import('expo-alternate-app-icons');
let icons: Icons | null | undefined;
function lib(): Icons | null {
  if (icons === undefined) {
    try {
      // Loaded lazily: a build made before the native module was added must still start.
      const m = require('expo-alternate-app-icons') as Icons;
      icons = m.supportsAlternateIcons ? m : null;
    } catch {
      icons = null;
    }
  }
  return icons;
}

/** The alternate icon's name for an accent; null is the default (Mint) icon. */
export function iconFor(accent: string): string | null {
  let id = accent;
  if (isHexColor(accent)) {
    const hue = hueOf(accent).hue;
    const away = (c: string) => Math.abs(((hueOf(c).hue - hue + 540) % 360) - 180);
    const coloured = ACCENT_PRESETS.filter((p) => p.color);
    id = coloured.reduce((best, p) => (away(p.color!) < away(best.color!) ? p : best)).id;
  }
  return id === 'mint' || !ACCENT_PRESETS.some((p) => p.id === id) ? null : id[0]!.toUpperCase() + id.slice(1);
}

function apply(accent: string) {
  const l = lib();
  if (!l) return;
  try {
    const want = iconFor(accent);
    if (l.getAppIconName() !== want) void l.setAlternateAppIcon(want).catch(() => {});
  } catch {
    // The icon is cosmetic; never let it break the app.
  }
}

export function useThemedAppIcon() {
  const { accent } = useAppearance();
  const latest = useRef(accent);
  latest.current = accent;

  // iOS shows a system alert on every change, so wait until the user has stopped trying colours.
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const timer = setTimeout(() => apply(accent), 1500);
    return () => clearTimeout(timer);
  }, [accent]);

  // Android: some launchers close the app when its icon changes, so swap it once the app is left.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') apply(latest.current);
    });
    return () => sub.remove();
  }, []);
}
