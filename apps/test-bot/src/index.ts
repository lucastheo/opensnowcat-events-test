#!/usr/bin/env node
import { Command } from 'commander';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Runner, type RunnerOptions, type ExecutionMode } from './runner.js';
import { loadConfigFile, type BotConfigFile } from './config.js';
import type { MetricsSummary } from './utils/metrics.js';

export function createCli(): Command {
  const program = new Command();

  program
    .name('opensnowcat-bot')
    .description('Test Bot driving synthetic traffic to Frontend and Backend Producers')
    .version('1.0.0')
    .option(
      '--config <path>',
      'Path to a per-run JSON or .env configuration file',
      process.env.BOT_CONFIG
    )
    .option(
      '--frontend-url <url>',
      'Target URL of the Frontend Application',
      process.env.FRONTEND_URL || 'http://localhost:3000'
    )
    .option(
      '--backend-url <url>',
      'Target URL of the Backend Application',
      process.env.BACKEND_URL || 'http://localhost:4000'
    )
    .option(
      '--simple-collector-url <url>',
      'Target URL of Simple Collector',
      process.env.SIMPLE_COLLECTOR_URL || 'http://localhost:5000'
    )
    .option(
      '--opensnowcat-url <url>',
      'Target URL of OpenSnowcat',
      process.env.OPENSNOWCAT_URL || 'http://localhost:8080'
    )
    .option(
      '--iterations <number>',
      'Total number of test cycles to execute',
      (val) => parseInt(val, 10),
      parseInt(process.env.ITERATIONS || '100', 10)
    )
    .option(
      '--concurrency <number>',
      'Number of parallel worker threads / browser contexts',
      (val) => parseInt(val, 10),
      parseInt(process.env.CONCURRENCY || '1', 10)
    )
    .option(
      '--delay-ms <number>',
      'Artificial pause between iterations in milliseconds',
      (val) => parseInt(val, 10),
      parseInt(process.env.DELAY_MS || '50', 10)
    )
    .option(
      '--close-delay-ms <number>',
      'Pause before closing browser on completion in milliseconds',
      (val) => parseInt(val, 10),
      parseInt(process.env.CLOSE_DELAY_MS || '0', 10)
    )
    .option(
      '--mode <mode>',
      'Execution target: frontend, backend, or both',
      process.env.MODE || 'both'
    )
    .option(
      '--headless <boolean>',
      'Run browser in headless mode',
      (val) => val !== 'false',
      process.env.HEADLESS !== undefined ? process.env.HEADLESS !== 'false' : true
    );

  return program;
}

export function parseOptions(argv: string[] = process.argv): RunnerOptions {
  const program = createCli();
  program.exitOverride();

  const isUserArgs = argv.length > 0 && argv[0].startsWith('-');
  program.parse(argv, isUserArgs ? { from: 'user' } : undefined);

  const opts = program.opts<Record<string, unknown>>();
  const configPath = typeof opts.config === 'string' && opts.config.trim() ? opts.config.trim() : undefined;
  const fileConfig: Partial<BotConfigFile> = configPath ? loadConfigFile(configPath) : {};

  const resolveOption = <T>(key: keyof BotConfigFile, fallbackValue: T): T => {
    if (program.getOptionValueSource(key as string) === 'cli') {
      return opts[key as string] as T;
    }
    if (fileConfig[key] !== undefined) {
      return fileConfig[key] as T;
    }
    return fallbackValue;
  };

  const frontendUrl = resolveOption('frontendUrl', opts.frontendUrl as string);
  const backendUrl = resolveOption('backendUrl', opts.backendUrl as string);
  const simpleCollectorUrl = resolveOption('simpleCollectorUrl', opts.simpleCollectorUrl as string);
  const opensnowcatUrl = resolveOption('opensnowcatUrl', opts.opensnowcatUrl as string);
  const iterations = resolveOption('iterations', opts.iterations as number);
  const concurrency = resolveOption('concurrency', opts.concurrency as number);
  const delayMs = resolveOption('delayMs', opts.delayMs as number);
  const closeDelayMs = resolveOption('closeDelayMs', opts.closeDelayMs as number);
  const mode = resolveOption('mode', opts.mode as ExecutionMode);
  const headless = resolveOption('headless', opts.headless as boolean);

  if (isNaN(iterations) || iterations < 0) {
    throw new Error(`Invalid iterations: "${iterations}". Must be a non-negative number.`);
  }

  if (isNaN(concurrency) || concurrency < 1) {
    throw new Error(`Invalid concurrency: "${concurrency}". Must be an integer >= 1.`);
  }

  if (isNaN(delayMs) || delayMs < 0) {
    throw new Error(`Invalid delay-ms: "${delayMs}". Must be a non-negative number.`);
  }

  if (isNaN(closeDelayMs) || closeDelayMs < 0) {
    throw new Error(`Invalid close-delay-ms: "${closeDelayMs}". Must be a non-negative number.`);
  }

  if (!['frontend', 'backend', 'both'].includes(mode)) {
    throw new Error(`Invalid mode: "${mode}". Must be "frontend", "backend", or "both".`);
  }

  return {
    targetUrls: {
      frontendUrl,
      backendUrl,
      simpleCollectorUrl,
      opensnowcatUrl,
    },
    iterations,
    concurrency,
    delayMs,
    closeDelayMs,
    mode,
    headless,
  };
}

export async function runCli(
  argv: string[] = process.argv,
  customRunner?: Runner
): Promise<MetricsSummary> {
  const options = parseOptions(argv);
  const runner = customRunner ?? new Runner(options);
  return await runner.start();
}

const isMain = Boolean(
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
);

if (isMain) {
  runCli(process.argv)
    .then((summary) => {
      if (summary.failed > 0) {
        process.exit(1);
      }
      process.exit(0);
    })
    .catch((err) => {
      if (err && typeof err === 'object' && 'code' in err) {
        if (err.code === 'commander.helpDisplayed' || err.code === 'commander.version') {
          process.exit(typeof err.exitCode === 'number' ? err.exitCode : 0);
        }
      }
      console.error(err);
      process.exit(1);
    });
}
