import type { BeforeSendEvent } from '@vercel/analytics';

export const ALLOWED_ANALYTICS_PATHS = [
  '/',
  '/questionnaire',
  '/results',
  '/langkah-selanjutnya',
] as const;

const ALLOWED_PATH_SET = new Set<string>(ALLOWED_ANALYTICS_PATHS);

/**
 * Pure Vercel Web Analytics `beforeSend` filter.
 * Keeps only key pageviews without query params, hash fragments, or DNT traffic.
 */
export function filterAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  const navDnt =
    typeof navigator !== 'undefined'
      ? (navigator as { doNotTrack?: string | null }).doNotTrack
      : undefined;
  const globalDnt = (globalThis as { doNotTrack?: string | null }).doNotTrack;

  if (navDnt === '1' || globalDnt === '1') {
    return null;
  }

  if (!event || typeof event.url !== 'string') {
    return null;
  }

  if (event.type && event.type !== 'pageview') {
    return null;
  }

  const rawUrl = event.url.trim();
  if (!rawUrl || rawUrl.startsWith('//')) {
    return null;
  }

  const isAbsolute = /^https?:\/\//i.test(rawUrl);
  if (!isAbsolute && !rawUrl.startsWith('/')) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = isAbsolute ? new URL(rawUrl) : new URL(rawUrl, 'https://analytics.invalid');
  } catch {
    return null;
  }

  if (isAbsolute && parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const normalizedPath =
    parsed.pathname === '/' ? '/' : parsed.pathname.replace(/\/+$/, '') || '/';

  if (!ALLOWED_PATH_SET.has(normalizedPath)) {
    return null;
  }

  const sanitizedUrl = isAbsolute ? `${parsed.origin}${normalizedPath}` : normalizedPath;

  return {
    ...event,
    url: sanitizedUrl,
  };
}
