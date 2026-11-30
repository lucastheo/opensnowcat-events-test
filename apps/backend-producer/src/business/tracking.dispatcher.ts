import { openSnowcatClient } from '@/external/opensnowcat.client';
import { simpleCollectorClient } from '@/external/simple-collector.client';
import { getBackendConfig } from '@/config/env';

export const ZERO_UUID = '00000000-0000-0000-0000-000000000000';
export const NIL_UUID = ZERO_UUID;

export interface DualEmissionParams {
  category: string;
  action: string;
  label?: string;
  property?: string;
  value?: number;
  eventType?: string;
}

export interface DualEmissionResult {
  eventId: string;
  timestamp: string;
}

/**
 * Dispatches tracking events sequentially:
 * 1. Produces the event to OpenSnowcat via official @snowplow/node-tracker.
 * 2. Extracts the resulting event_id and timestamp (falls back to zeros uuid if snowplow didn't return event id).
 * 3. Records the audit log entry to Simple Collector with identical event_id, timestamp, app_id, and user_id.
 */
export async function dispatchDualEmission(
  params: DualEmissionParams
): Promise<DualEmissionResult> {
  const {
    tracking: { appId, userId }
  } = getBackendConfig();

  const snowcatResult = await openSnowcatClient.emitStructuredEvent(params);

  const eventId = snowcatResult?.eventId || ZERO_UUID;
  const timestamp = snowcatResult?.timestamp ?? new Date().toISOString();

  await simpleCollectorClient.record({
    event_id: eventId,
    timestamp,
    source: 'backend',
    event_type: params.eventType ?? 'backend_api',
    app_id: appId,
    user_id: userId
  });

  return { eventId, timestamp };
}
