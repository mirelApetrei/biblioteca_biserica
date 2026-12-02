// Reactive hash router: `route` always reflects the current URL hash.
import { matchRoute, type RouteMatch } from './routes';

export const route: RouteMatch = $state(matchRoute(''));

/** Starts listening to hash changes. Call once from main.ts. */
export function startRouter(): void {
  const update = () => Object.assign(route, matchRoute(window.location.hash));
  window.addEventListener('hashchange', update);
  update();
}

/** Goes to a path such as "/book/recXYZ". */
export function navigate(path: string): void {
  window.location.hash = `#${path}`;
}
