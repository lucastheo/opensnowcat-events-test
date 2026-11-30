import fs from 'node:fs';
import path from 'node:path';
import type { ExecutionMode } from './runner.js';

export interface BotConfigFile {
  frontendUrl?: string;
  backendUrl?: string;
  simpleCollectorUrl?: string;
  opensnowcatUrl?: string;
  iterations?: number;
  concurrency?: number;
  delayMs?: number;
  closeDelayMs?: number;
  mode?: ExecutionMode;
  headless?: boolean;
}

const KEY_ALIASES: Record<string, keyof BotConfigFile> = {
  frontendurl: 'frontendUrl',
  frontend_url: 'frontendUrl',
  backendurl: 'backendUrl',
  backend_url: 'backendUrl',
  simplecollectorurl: 'simpleCollectorUrl',
  simple_collector_url: 'simpleCollectorUrl',
  opensnowcaturl: 'opensnowcatUrl',
  opensnowcat_url: 'opensnowcatUrl',
  opensnowcatcollectorurl: 'opensnowcatUrl',
  opensnowcat_collector_url: 'opensnowcatUrl',
  iterations: 'iterations',
  concurrency: 'concurrency',
  delayms: 'delayMs',
  delay_ms: 'delayMs',
  closedelayms: 'closeDelayMs',
  close_delay_ms: 'closeDelayMs',
  mode: 'mode',
  headless: 'headless'
};

const NUMBER_FIELDS = new Set<keyof BotConfigFile>([
  'iterations',
  'concurrency',
  'delayMs',
  'closeDelayMs'
]);

function parseEnvContent(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const line = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

function assignNormalizedValue(
  target: Partial<BotConfigFile>,
  field: keyof BotConfigFile,
  rawVal: unknown
): void {
  if (rawVal === undefined || rawVal === null) {
    return;
  }

  if (NUMBER_FIELDS.has(field)) {
    if (typeof rawVal === 'number') {
      (target as Record<string, unknown>)[field] = rawVal;
      return;
    }
    const strVal = String(rawVal).trim();
    if (strVal === '') {
      return;
    }
    const num = /^-?\d+$/.test(strVal) ? Number(strVal) : NaN;
    (target as Record<string, unknown>)[field] = num;
    return;
  }

  if (field === 'headless') {
    if (typeof rawVal === 'boolean') {
      target.headless = rawVal;
    } else {
      target.headless = String(rawVal).trim().toLowerCase() !== 'false';
    }
    return;
  }

  if (field === 'mode') {
    target.mode = String(rawVal).trim() as ExecutionMode;
    return;
  }

  const strVal = String(rawVal).trim();
  if (strVal === '') {
    return;
  }
  (target as Record<string, unknown>)[field] = strVal;
}

/**
 * Loads a per-run configuration file (.json or .env key=value format) relative to cwd.
 */
export function loadConfigFile(filePath: string): Partial<BotConfigFile> {
  const resolvedPath = path.resolve(process.cwd(), filePath);
  let rawContent: string;
  try {
    rawContent = fs.readFileSync(resolvedPath, 'utf-8');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to read config file "${resolvedPath}": ${msg}`);
  }

  const trimmed = rawContent.trim();
  let rawRecord: Record<string, unknown>;

  if (trimmed.startsWith('{') || resolvedPath.toLowerCase().endsWith('.json')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Invalid JSON in config file "${resolvedPath}": ${msg}`);
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(`Config file "${resolvedPath}" must contain a JSON object.`);
    }
    rawRecord = parsed as Record<string, unknown>;
  } else {
    rawRecord = parseEnvContent(rawContent);
  }

  const normalized: Partial<BotConfigFile> = {};
  for (const [rawKey, rawVal] of Object.entries(rawRecord)) {
    const canonical = KEY_ALIASES[rawKey.trim().toLowerCase()];
    if (canonical) {
      assignNormalizedValue(normalized, canonical, rawVal);
    }
  }

  return normalized;
}
