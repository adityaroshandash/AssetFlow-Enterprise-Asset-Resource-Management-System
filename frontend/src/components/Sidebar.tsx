import { UserRole } from '../types/organization';
import { clearToken, getUserRole } from '../utils/auth';

const currentUserRole = getUserRole() ?? UserRole.Employee;

export default function Sidebar(): JSX.Element {
  function handleSignOut(): void {
    clearToken();
    window.location.hash = '#auth';
  }

  return (
    <aside style={{ borderRight: '1px solid var(--border)', padding: '18px 14px', background: 'var(--surface)' }}>
      <div style={{ marginBottom: 18 }}>
        <strong style={{ fontSize: '1.05rem', letterSpacing: '-0.02em' }}>AssetFlow</strong>
        <p style={{ margin: '6px 0 0', color: 'var(--muted)', fontSize: '0.82rem' }}>Enterprise workspace</p>
      </div>
      <nav style={{ display: 'grid', gap: 8 }}>
        <a href="#assets" className="table-action" style={{ borderRadius: 12, textAlign: 'center' }}>
          Asset Directory
        </a>
        <a href="#admin" className="table-action" style={{ borderRadius: 12, textAlign: 'center' }}>
          Organization Setup
        </a>
        <a href="#bookings" className="table-action" style={{ borderRadius: 12, textAlign: 'center' }}>
          Book Resource
        </a>
        <a
          href="#"
          className="table-action"
          style={{ borderRadius: 12, textAlign: 'center' }}
          onClick={(event): void => {
            event.preventDefault();
            handleSignOut();
          }}
        >
          Sign out
        </a>
      </nav>
      <div style={{ marginTop: 18 }}>
        <span className="pill pill--neutral">{currentUserRole}</span>
      </div>
    </aside>
  );
}
