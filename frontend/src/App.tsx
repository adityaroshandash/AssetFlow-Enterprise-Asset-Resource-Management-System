import { useEffect, useState } from 'react';

import LoginSignup from './views/LoginSignup';
import OrganizationSetup from './views/OrganizationSetup';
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

  return route === 'admin' ? <OrganizationSetup /> : <LoginSignup />;
}
