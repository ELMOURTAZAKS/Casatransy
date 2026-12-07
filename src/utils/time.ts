/**
 * Formatting helpers for GTFS seconds-since-midnight (including >= 24:00:00)
 * and pilot simulation-relative seconds (0 s = 07:00:00 Africa/Casablanca).
 */

export const PILOT_START_MIDNIGHT_S = 7 * 3600; // 25200 s = 07:00:00

export function formatSecondsSinceMidnight(totalSeconds: number, showSeconds = false): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return 'Non disponible';
  const rounded = Math.round(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  if (!showSeconds) return `${hh}:${mm}`;
  const ss = String(seconds).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatSimTime(simSeconds: number, showSeconds = true): string {
  if (!Number.isFinite(simSeconds) || simSeconds < 0) return 'Non disponible';
  return formatSecondsSinceMidnight(PILOT_START_MIDNIGHT_S + simSeconds, showSeconds);
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return 'Non disponible';
  const sign = seconds < 0 ? '-' : '';
  const abs = Math.round(Math.abs(seconds));
  if (abs < 60) return `${sign}${abs} s`;
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  if (m < 60) return s === 0 ? `${sign}${m} min` : `${sign}${m} min ${String(s).padStart(2, '0')} s`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return `${sign}${h} h ${String(remM).padStart(2, '0')} min`;
}

export function formatSignedSeconds(seconds: number): string {
  if (!Number.isFinite(seconds)) return '—';
  const rounded = Math.round(seconds);
  if (rounded === 0) return '0 s';
  return rounded > 0 ? `+${rounded} s` : `${rounded} s`;
}

export function hasNonMonotonicTimes(arrivalSeconds: number[]): boolean {
  for (let i = 1; i < arrivalSeconds.length; i++) {
    if (arrivalSeconds[i] < arrivalSeconds[i - 1]) return true;
  }
  return false;
}
