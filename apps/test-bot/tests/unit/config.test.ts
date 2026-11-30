import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { loadConfigFile } from '../../src/config.js';

describe('loadConfigFile (config.ts)', () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bot-cfg-'));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('loads JSON config with camelCase keys', async () => {
    const file = path.join(tmpDir, 'run.json');
    await fs.writeFile(
      file,
      JSON.stringify({
        frontendUrl: 'http://fe:3000',
        backendUrl: 'http://be:4000',
        iterations: 25,
        concurrency: 3,
        delayMs: 15,
        closeDelayMs: 250,
        mode: 'both',
        headless: false
      }),
      'utf-8'
    );

    expect(loadConfigFile(file)).toEqual({
      frontendUrl: 'http://fe:3000',
      backendUrl: 'http://be:4000',
      iterations: 25,
      concurrency: 3,
      delayMs: 15,
      closeDelayMs: 250,
      mode: 'both',
      headless: false
    });
  });

  it('loads JSON config with snake_case keys', async () => {
    const file = path.join(tmpDir, 'run-snake.json');
    await fs.writeFile(
      file,
      JSON.stringify({
        frontend_url: 'http://fe-snake:3000',
        delay_ms: 10,
        close_delay_ms: 0,
        iterations: 5
      }),
      'utf-8'
    );

    expect(loadConfigFile(file)).toEqual({
      frontendUrl: 'http://fe-snake:3000',
      delayMs: 10,
      closeDelayMs: 0,
      iterations: 5
    });
  });

  it('loads .env config files ignoring comments, export prefix, and surrounding quotes', async () => {
    const file = path.join(tmpDir, 'run.env');
    await fs.writeFile(
      file,
      [
        '# Run configuration',
        '',
        'FRONTEND_URL="http://fe-env:3000"',
        'export ITERATIONS=12',
        'CONCURRENCY=2',
        'DELAY_MS=0',
        'HEADLESS=false',
        'MODE=frontend'
      ].join('\n'),
      'utf-8'
    );

    expect(loadConfigFile(file)).toEqual({
      frontendUrl: 'http://fe-env:3000',
      iterations: 12,
      concurrency: 2,
      delayMs: 0,
      headless: false,
      mode: 'frontend'
    });
  });

  it('throws descriptive error when file does not exist', () => {
    expect(() => loadConfigFile(path.join(tmpDir, 'missing.json'))).toThrow(
      /Failed to read config file/
    );
  });

  it('throws descriptive error on malformed JSON or non-object JSON', async () => {
    const badJson = path.join(tmpDir, 'bad.json');
    await fs.writeFile(badJson, '{bad json', 'utf-8');
    expect(() => loadConfigFile(badJson)).toThrow(/Invalid JSON in config file/);

    const arrJson = path.join(tmpDir, 'arr.json');
    await fs.writeFile(arrJson, '[1, 2, 3]', 'utf-8');
    expect(() => loadConfigFile(arrJson)).toThrow(/must contain a JSON object/);
  });
});
