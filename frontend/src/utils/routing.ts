export type RouteState = 'auth' | 'admin' | 'assets';

export function getRouteFromHash(hash: string): RouteState {
  if (hash === '#admin') return 'admin';
  if (hash === '#assets') return 'assets';
  return 'auth';
}
