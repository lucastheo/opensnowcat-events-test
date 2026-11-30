import { getFrontendConfig } from '@/config/env';

export interface SimpleCollectorPayload {
  event_id: string;
  timestamp: string;
  source: 'frontend' | 'backend';
  event_type: string;
  app_id: string;
  user_id: string | null;
}

export interface SimpleCollectorResponse {
  status: string;
  event_id: string;
}

/**
 * Report audit ping to Simple Collector service.
 */
export async function reportToSimpleCollector(
  eventId: string,
  timestamp: string,
  source: 'frontend' | 'backend' = 'frontend',
  eventType: string = 'generic'
): Promise<SimpleCollectorResponse | null> {
  const cfg = getFrontendConfig();
  const payload: SimpleCollectorPayload = {
    event_id: eventId,
    timestamp,
    source,
    event_type: eventType,
    app_id: cfg.frontendAppId,
    user_id: cfg.frontendUserId
  };

  try {
    const response = await fetch(`${cfg.simpleCollectorUrl}/collect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      console.warn(
        `[SimpleCollector] Server returned HTTP ${response.status}: ${response.statusText}`
      );
      return null;
    }

    const data = (await response.json()) as SimpleCollectorResponse;
    return data;
  } catch (error) {
    console.warn('[SimpleCollector] Failed to report event to Simple Collector:', error);
    return null;
  }
}
