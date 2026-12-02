/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** Base URL of the Cloudflare Worker, without a trailing slash. */
  readonly VITE_API_BASE?: string;
}
