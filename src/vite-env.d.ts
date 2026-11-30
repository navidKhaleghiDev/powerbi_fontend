/// <reference types="vite/client" />

interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_API_TIMEOUT_MS?: string;
  readonly VITE_OPENROUTER_API_KEY?: string;
  readonly VITE_CUBE_API_URL?: string;
  readonly VITE_CUBE_TOKEN?: string;
}
