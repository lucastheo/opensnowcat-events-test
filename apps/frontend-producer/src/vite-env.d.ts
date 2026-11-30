/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BACKEND_URL?: string;
  readonly VITE_SIMPLE_COLLECTOR_URL?: string;
  readonly VITE_OPENSNOWCAT_URL?: string;
  readonly VITE_OPENSNOWCAT_COLLECTOR_URL?: string;
  readonly VITE_FRONTEND_APP_ID?: string;
  readonly FRONTEND_APP_ID?: string;
  readonly VITE_FRONTEND_USER_ID?: string;
  readonly FRONTEND_USER_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  __SNOWCAT_ENV__?: Record<string, string | undefined>;
}
