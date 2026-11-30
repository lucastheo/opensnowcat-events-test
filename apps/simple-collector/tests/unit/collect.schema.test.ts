import { describe, expect, it } from 'vitest';
import { collectSchema } from '../../src/schemas/collect.schema.js';

describe('collectSchema', () => {
  const body = collectSchema.body as any;

  it('requires the five event fields including app_id', () => {
    expect(body.required).toEqual(['event_id', 'timestamp', 'source', 'event_type', 'app_id']);
  });
  it('restricts source and forbids extras', () => {
    expect(body.properties.source.enum).toEqual(['frontend', 'backend']);
    expect(body.additionalProperties).toBe(false);
  });
  it('requires non-empty strings for required fields and string or null for user_id', () => {
    for (const k of ['event_id', 'timestamp', 'event_type', 'app_id']) {
      expect(body.properties[k]).toMatchObject({ type: 'string', minLength: 1 });
    }
    expect(body.properties.user_id).toMatchObject({ type: ['string', 'null'] });
  });
  it('defines 201 response', () => {
    const r = (collectSchema.response as any)[201];
    expect(r.required).toEqual(['status', 'event_id']);
  });
});
