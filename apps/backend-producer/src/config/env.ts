/**
 * Centralized environment configuration for Backend Producer.
 * Pure standard TypeScript (no Node built-ins) so it remains Edge Runtime
 * compatible for Next.js middleware.
 */

export const DEFAULT_PORT = 4000;
export const DEFAULT_HOSTNAME = '0.0.0.0';
export const DEFAULT_CORS_ORIGIN = '*';
export const DEFAULT_OPENSNOWCAT_COLLECTOR_URL = 'http://localhost:8080';
export const DEFAULT_SIMPLE_COLLECTOR_URL = 'http://localhost:5000';
export const DEFAULT_BACKEND_APP_ID = 'backend-producer';

export interface ServerConfig {
  port: number;
  hostname: string;
}

export interface CorsConfig {
  origin: string;
}

export interface CollectorsConfig {
  openSnowcatUrl: string;
  simpleCollectorUrl: string;
}

export interface TrackingConfig {
  appId: string;
  userId: string | null;
}

export interface BackendConfig {
  server: ServerConfig;
  cors: CorsConfig;
  collectors: CollectorsConfig;
  tracking: TrackingConfig;
}

function readTrimmedEnv(key: string): string | undefined {
  const val = process.env[key];
  if (typeof val !== 'string') {
    return undefined;
  }
  const trimmed = val.trim();
  return trimmed !== '' ? trimmed : undefined;
}

function normalizeUrl(value: string | undefined, fallback: string): string {
  return (value || fallback).replace(/\/+$/, '');
}

function parsePort(value: string | undefined, fallback: number): number {
  if (!value || !/^\d+$/.test(value)) {
    return fallback;
  }
  const parsed = Number(value);
  return parsed >= 1 && parsed <= 65535 ? parsed : fallback;
}

/**
 * Resolves the structured backend configuration live from process.env.
 */
export function getBackendConfig(): BackendConfig {
  return {
    server: {
      port: parsePort(readTrimmedEnv('PORT'), DEFAULT_PORT),
      hostname: readTrimmedEnv('HOSTNAME') ?? DEFAULT_HOSTNAME
    },
    cors: {
      origin: readTrimmedEnv('CORS_ORIGIN') ?? DEFAULT_CORS_ORIGIN
    },
    collectors: {
      openSnowcatUrl: normalizeUrl(
        readTrimmedEnv('OPENSNOWCAT_COLLECTOR_URL'),
        DEFAULT_OPENSNOWCAT_COLLECTOR_URL
      ),
      simpleCollectorUrl: normalizeUrl(
        readTrimmedEnv('SIMPLE_COLLECTOR_URL'),
        DEFAULT_SIMPLE_COLLECTOR_URL
      )
    },
    tracking: {
      appId: readTrimmedEnv('BACKEND_APP_ID') ?? DEFAULT_BACKEND_APP_ID,
      userId: readTrimmedEnv('BACKEND_USER_ID') ?? null
    }
  };
}
