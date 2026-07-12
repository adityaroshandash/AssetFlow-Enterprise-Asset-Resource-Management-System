export type RouteState = 'auth' | 'admin' | 'assets' | 'bookings';

export function getRouteFromHash(hash: string): RouteState {
  if (hash === '#admin') return 'admin';
  if (hash === '#assets') return 'assets';
  if (hash === '#bookings') return 'bookings';
  return 'auth';
}
