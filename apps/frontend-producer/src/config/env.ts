/**
 * Centralized environment and runtime configuration for Frontend Producer.
 */

export const DEFAULT_FRONTEND_APP_ID = 'frontend-producer';

export interface FrontendConfig {
  backendUrl: string;
  simpleCollectorUrl: string;
  openSnowcatUrl: string;
  frontendAppId: string;
  frontendUserId: string | null;
}

const getBuildEnvVar = (key: string): string | undefined => {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    const envObj = import.meta.env as unknown as Record<string, string | undefined>;
    const val = envObj[key];
    if (typeof val === 'string' && val.trim() !== '') {
      return val.trim();
    }
  }
  return undefined;
};

const getRuntimeEnvVar = (key: string): string | undefined => {
  if (typeof window !== 'undefined' && window.__SNOWCAT_ENV__) {
    const val = window.__SNOWCAT_ENV__[key];
    if (typeof val === 'string' && val.trim() !== '') {
      return val.trim();
    }
  }
  return undefined;
};

const getEnvVar = (key: string, defaultValue: string): string => {
  return getRuntimeEnvVar(key) ?? getBuildEnvVar(key) ?? defaultValue;
};

/**
 * Resolves active Frontend configuration at runtime.
 * All URLs and identity fields (`frontendAppId`, `frontendUserId`) are configured
 * via environment variables (`window.__SNOWCAT_ENV__` > `import.meta.env` > defaults).
 */
export function getFrontendConfig(): FrontendConfig {
  const backendUrl = getEnvVar('VITE_BACKEND_URL', 'http://localhost:4000');
  const simpleCollectorUrl = getEnvVar('VITE_SIMPLE_COLLECTOR_URL', 'http://localhost:5000');
  const openSnowcatUrl =
    getRuntimeEnvVar('VITE_OPENSNOWCAT_COLLECTOR_URL') ??
    getRuntimeEnvVar('VITE_OPENSNOWCAT_URL') ??
    getBuildEnvVar('VITE_OPENSNOWCAT_COLLECTOR_URL') ??
    getBuildEnvVar('VITE_OPENSNOWCAT_URL') ??
    'http://localhost:8080';

  const envFrontendAppId =
    getRuntimeEnvVar('FRONTEND_APP_ID') ??
    getRuntimeEnvVar('VITE_FRONTEND_APP_ID') ??
    getBuildEnvVar('VITE_FRONTEND_APP_ID') ??
    getBuildEnvVar('FRONTEND_APP_ID');

  const envFrontendUserId =
    getRuntimeEnvVar('FRONTEND_USER_ID') ??
    getRuntimeEnvVar('VITE_FRONTEND_USER_ID') ??
    getBuildEnvVar('VITE_FRONTEND_USER_ID') ??
    getBuildEnvVar('FRONTEND_USER_ID') ??
    null;

  const frontendAppId = envFrontendAppId || DEFAULT_FRONTEND_APP_ID;
  const frontendUserId = envFrontendUserId;

  return {
    backendUrl,
    simpleCollectorUrl,
    openSnowcatUrl,
    frontendAppId,
    frontendUserId
  };
}

export const ENV: FrontendConfig = getFrontendConfig();
export const VITE_BACKEND_URL: string = ENV.backendUrl;
export const VITE_SIMPLE_COLLECTOR_URL: string = ENV.simpleCollectorUrl;
export const VITE_OPENSNOWCAT_COLLECTOR_URL: string = ENV.openSnowcatUrl;
export const VITE_OPENSNOWCAT_URL: string = ENV.openSnowcatUrl;
