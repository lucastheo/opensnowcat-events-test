import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  DEFAULT_BACKEND_APP_ID,
  DEFAULT_CORS_ORIGIN,
  DEFAULT_HOSTNAME,
  DEFAULT_OPENSNOWCAT_COLLECTOR_URL,
  DEFAULT_PORT,
  DEFAULT_SIMPLE_COLLECTOR_URL,
  getBackendConfig
} from './env';

const ENV_KEYS = [
  'PORT',
  'HOSTNAME',
  'CORS_ORIGIN',
  'OPENSNOWCAT_COLLECTOR_URL',
  'SIMPLE_COLLECTOR_URL',
  'BACKEND_APP_ID',
  'BACKEND_USER_ID'
] as const;

describe('getBackendConfig', () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      saved[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = saved[key];
      }
    }
  });

  it('returns default configuration when environment variables are unset', () => {
    expect(getBackendConfig()).toEqual({
      server: {
        port: DEFAULT_PORT,
        hostname: DEFAULT_HOSTNAME
      },
      cors: {
        origin: DEFAULT_CORS_ORIGIN
      },
      collectors: {
        openSnowcatUrl: DEFAULT_OPENSNOWCAT_COLLECTOR_URL,
        simpleCollectorUrl: DEFAULT_SIMPLE_COLLECTOR_URL
      },
      tracking: {
        appId: DEFAULT_BACKEND_APP_ID,
        userId: null
      }
    });
  });

  it('reads custom configuration values from environment variables', () => {
    process.env.PORT = '4100';
    process.env.HOSTNAME = '127.0.0.1';
    process.env.CORS_ORIGIN = 'http://localhost:3000';
    process.env.OPENSNOWCAT_COLLECTOR_URL = 'http://snowcat:8080';
    process.env.SIMPLE_COLLECTOR_URL = 'http://collector:5000';
    process.env.BACKEND_APP_ID = 'be-run-1';
    process.env.BACKEND_USER_ID = 'be-user-1';

    expect(getBackendConfig()).toEqual({
      server: {
        port: 4100,
        hostname: '127.0.0.1'
      },
      cors: {
        origin: 'http://localhost:3000'
      },
      collectors: {
        openSnowcatUrl: 'http://snowcat:8080',
        simpleCollectorUrl: 'http://collector:5000'
      },
      tracking: {
        appId: 'be-run-1',
        userId: 'be-user-1'
      }
    });
  });

  it('trims whitespace and strips trailing slashes from collector URLs and string fields', () => {
    process.env.HOSTNAME = '  0.0.0.0  ';
    process.env.CORS_ORIGIN = '  https://app.example.com  ';
    process.env.OPENSNOWCAT_COLLECTOR_URL = '  http://snowcat.local:8080///  ';
    process.env.SIMPLE_COLLECTOR_URL = '  http://collector.local:5000/  ';
    process.env.BACKEND_APP_ID = '  custom-be  ';
    process.env.BACKEND_USER_ID = '  trimmed-user  ';

    expect(getBackendConfig()).toEqual({
      server: {
        port: DEFAULT_PORT,
        hostname: '0.0.0.0'
      },
      cors: {
        origin: 'https://app.example.com'
      },
      collectors: {
        openSnowcatUrl: 'http://snowcat.local:8080',
        simpleCollectorUrl: 'http://collector.local:5000'
      },
      tracking: {
        appId: 'custom-be',
        userId: 'trimmed-user'
      }
    });
  });

  it('falls back to DEFAULT_PORT for invalid, out-of-range, or empty PORT values', () => {
    for (const invalidPort of ['', '   ', 'abc', '4000px', '0', '-1', '65536']) {
      process.env.PORT = invalidPort;
      expect(getBackendConfig().server.port).toBe(DEFAULT_PORT);
    }

    process.env.PORT = '1';
    expect(getBackendConfig().server.port).toBe(1);

    process.env.PORT = '65535';
    expect(getBackendConfig().server.port).toBe(65535);
  });

  it('reflects live process.env changes across consecutive calls without caching', () => {
    process.env.CORS_ORIGIN = 'http://first.local';
    process.env.BACKEND_APP_ID = 'app-first';
    expect(getBackendConfig()).toMatchObject({
      cors: { origin: 'http://first.local' },
      tracking: { appId: 'app-first' }
    });

    process.env.CORS_ORIGIN = 'http://second.local';
    process.env.BACKEND_APP_ID = 'app-second';
    expect(getBackendConfig()).toMatchObject({
      cors: { origin: 'http://second.local' },
      tracking: { appId: 'app-second' }
    });
  });
});
