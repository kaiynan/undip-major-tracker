'use client';

import { Analytics } from '@vercel/analytics/next';
import { filterAnalyticsEvent } from '@/lib/analyticsFilter';

export function AnalyticsGate() {
  if (process.env.NEXT_PUBLIC_ANALYTICS !== 'on') {
    return null;
  }

  return <Analytics beforeSend={filterAnalyticsEvent} />;
}
