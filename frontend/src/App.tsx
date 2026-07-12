import { useEffect, useState } from 'react';

import LoginSignup from './views/LoginSignup';
import OrganizationSetup from './views/OrganizationSetup';
import AssetDirectory from './views/AssetDirectory';
import BookingView from './views/BookingView';
import Sidebar from './components/Sidebar';
import { getRouteFromHash } from './utils/routing';

export default function App(): JSX.Element {
  const [route, setRoute] = useState<ReturnType<typeof getRouteFromHash>>(() => getRouteFromHash(window.location.hash));

  useEffect(() => {
    function handleHashChange(): void {
      setRoute(getRouteFromHash(window.location.hash));
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (route === 'auth') return <LoginSignup />;

  return (
    <div className="app-layout">
      <Sidebar />
      {route === 'admin' && <OrganizationSetup />}
      {route === 'assets' && <AssetDirectory />}
      {route === 'bookings' && <BookingView />}
    </div>
  );
}
