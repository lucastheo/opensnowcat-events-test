import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  ENV,
  VITE_BACKEND_URL,
  VITE_SIMPLE_COLLECTOR_URL,
  VITE_OPENSNOWCAT_URL,
  VITE_OPENSNOWCAT_COLLECTOR_URL,
  DEFAULT_FRONTEND_APP_ID,
  getFrontendConfig
} from '@/config/env';

describe('Environment Configuration', () => {
  beforeEach(() => {
    delete window.__SNOWCAT_ENV__;
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    delete window.__SNOWCAT_ENV__;
    window.history.replaceState({}, '', '/');
  });

  it('provides sensible defaults for all URLs and identity fields', () => {
    expect(VITE_BACKEND_URL).toBeDefined();
    expect(VITE_SIMPLE_COLLECTOR_URL).toBeDefined();
    expect(VITE_OPENSNOWCAT_URL).toBeDefined();
    expect(VITE_OPENSNOWCAT_COLLECTOR_URL).toBeDefined();

    expect(ENV.backendUrl).toBe(VITE_BACKEND_URL);
    expect(ENV.simpleCollectorUrl).toBe(VITE_SIMPLE_COLLECTOR_URL);
    expect(ENV.openSnowcatUrl).toBe(VITE_OPENSNOWCAT_URL);
    expect(VITE_OPENSNOWCAT_COLLECTOR_URL).toBe(VITE_OPENSNOWCAT_URL);
    expect(ENV.frontendAppId).toBe(DEFAULT_FRONTEND_APP_ID);
    expect(ENV.frontendUserId).toBeNull();
  });

  it('matches expected default port numbers', () => {
    expect(ENV.backendUrl).toContain('4000');
    expect(ENV.simpleCollectorUrl).toContain('5000');
    expect(ENV.openSnowcatUrl).toContain('8080');
    expect(VITE_OPENSNOWCAT_COLLECTOR_URL).toContain('8080');
  });

  it('reads runtime container config from window.__SNOWCAT_ENV__', () => {
    window.__SNOWCAT_ENV__ = {
      VITE_BACKEND_URL: 'http://runtime-be:4000',
      FRONTEND_APP_ID: 'fe-container-run',
      FRONTEND_USER_ID: 'fe-user-1'
    };

    const cfg = getFrontendConfig();
    expect(cfg.backendUrl).toBe('http://runtime-be:4000');
    expect(cfg.frontendAppId).toBe('fe-container-run');
    expect(cfg.frontendUserId).toBe('fe-user-1');
  });

  it('ignores URL query params and shared USER_ID, resolving identity strictly from FRONTEND_* env vars', () => {
    window.__SNOWCAT_ENV__ = {
      FRONTEND_APP_ID: 'env-fe',
      USER_ID: 'ignored-shared-user',
      FRONTEND_USER_ID: 'env-fe-user'
    };
    window.history.replaceState({}, '', '/?frontend_app_id=query-fe&user_id=query-user&frontend_user_id=query-fe-user');

    const cfg = getFrontendConfig();
    expect(cfg.frontendAppId).toBe('env-fe');
    expect(cfg.frontendUserId).toBe('env-fe-user');
  });
});
