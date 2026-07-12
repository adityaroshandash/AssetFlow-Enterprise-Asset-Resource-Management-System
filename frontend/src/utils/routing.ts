export type RouteState = 'auth' | 'admin';

export function getRouteFromHash(hash: string): RouteState {
  return hash === '#admin' ? 'admin' : 'auth';
}
