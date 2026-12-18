// Entry point: wires the HTTP layer to auth, starts the router and mounts the app.
import { registerSW } from 'virtual:pwa-register';
import { mount } from 'svelte';
import App from './App.svelte';
import { configureHttp } from './api/http';
import { startRouter } from './app/router.svelte';
import { auth } from './features/auth/auth.store.svelte';
import { startTapFeedback } from './ui/tap-feedback';
import './ui/styles/tokens.css';
import './ui/styles/base.css';
import { theme } from './ui/theme.svelte';

configureHttp({ getToken: () => auth.token, onUnauthorized: () => auth.logout() });
theme.start();
auth.restore();
startRouter();
startTapFeedback();
// Visitors with the QR code only look at the books: nothing is installed on their phone.
if (!location.hash.startsWith('#/carti')) {
  registerSW({ immediate: true });
  // Ask the browser not to evict our local data under storage pressure.
  void navigator.storage?.persist?.();
}

const target = document.getElementById('app');
if (!target) throw new Error('Missing #app element');
mount(App, { target });
