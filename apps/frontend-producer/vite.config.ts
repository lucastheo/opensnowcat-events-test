import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const ROOT_ENV_KEYS = [
  'VITE_BACKEND_URL',
  'VITE_SIMPLE_COLLECTOR_URL',
  'VITE_OPENSNOWCAT_URL',
  'VITE_OPENSNOWCAT_COLLECTOR_URL',
  'VITE_FRONTEND_APP_ID',
  'FRONTEND_APP_ID',
  'VITE_FRONTEND_USER_ID',
  'FRONTEND_USER_ID'
];

export default defineConfig(({ mode }) => {
  const rootDir = fileURLToPath(new URL('../..', import.meta.url));
  const rootEnv = loadEnv(mode, rootDir, '');
  const localEnv = loadEnv(mode, process.cwd(), '');

  const defineFallbacks: Record<string, string> = {};
  for (const key of ROOT_ENV_KEYS) {
    const val = process.env[key] ?? localEnv[key] ?? rootEnv[key];
    if (val !== undefined && localEnv[key] === undefined && process.env[key] === undefined) {
      defineFallbacks[`import.meta.env.${key}`] = JSON.stringify(val);
    }
  }

  return {
    plugins: [react()],
    envPrefix: ['VITE_', 'FRONTEND_'],
    define: defineFallbacks,
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      port: 3000,
      host: true
    },
    preview: {
      port: 3000,
      host: true
    }
  };
});
