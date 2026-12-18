// Route table and the pure matcher for hash URLs such as "#/book/recXYZ".

export type RouteName =
  | 'catalog'
  | 'book'
  | 'bookEdit'
  | 'bookNew'
  | 'sell'
  | 'report'
  | 'inventory'
  | 'settings'
  | 'confirm'
  | 'history'
  | 'adders'
  | 'qr'
  | 'guest'
  | 'guestBook'
  | 'notFound';

export interface RouteMatch {
  name: RouteName;
  params: Record<string, string>;
  query: Record<string, string>;
}

const TABLE: { name: RouteName; pattern: RegExp; keys: string[] }[] = [
  { name: 'catalog', pattern: /^\/catalog$/, keys: [] },
  { name: 'bookNew', pattern: /^\/add$/, keys: [] },
  { name: 'bookEdit', pattern: /^\/book\/([^/]+)\/edit$/, keys: ['id'] },
  { name: 'book', pattern: /^\/book\/([^/]+)$/, keys: ['id'] },
  { name: 'sell', pattern: /^\/sell$/, keys: [] },
  { name: 'report', pattern: /^\/report$/, keys: [] },
  { name: 'inventory', pattern: /^\/inventory$/, keys: [] },
  { name: 'settings', pattern: /^\/settings$/, keys: [] },
  { name: 'confirm', pattern: /^\/confirm$/, keys: [] },
  { name: 'history', pattern: /^\/history$/, keys: [] },
  { name: 'adders', pattern: /^\/adders$/, keys: [] },
  { name: 'qr', pattern: /^\/qr$/, keys: [] },
  // For church members, without login. The printed QR code points to #/carti: never change it.
  { name: 'guest', pattern: /^\/carti$/, keys: [] },
  { name: 'guestBook', pattern: /^\/carti\/([^/]+)$/, keys: ['id'] },
];

/** Matches a location hash (with or without "#") to a route. Empty hash means the catalog. */
export function matchRoute(hash: string): RouteMatch {
  const raw = hash.replace(/^#/, '') || '/catalog';
  const [path = '', search = ''] = raw.split('?');
  const query = Object.fromEntries(new URLSearchParams(search));
  for (const route of TABLE) {
    const found = route.pattern.exec(path);
    if (found) {
      const params = Object.fromEntries(
        route.keys.map((k, i) => [k, decodeURIComponent(found[i + 1] ?? '')]),
      );
      return { name: route.name, params, query };
    }
  }
  return { name: 'notFound', params: {}, query };
}
