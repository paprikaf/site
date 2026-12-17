import { Link, useLocation } from '@tanstack/react-router';
import { ThemeToggle } from './ThemeToggle';

export function Nav() {
  const { pathname, hash } = useLocation();
  return (
    <nav className="site-nav site-container" aria-label="Primary">
      <Link className="site-nav__brand" to="/">
        Ahmed Felfel
      </Link>
      <div className="site-nav__links">
        <Link
          to="/work"
          activeOptions={{ includeSearch: false }}
          activeProps={{ 'aria-current': 'page' }}
        >
          Work
        </Link>
        <a
          href={pathname === '/' ? '#role-fit' : '/#role-fit'}
          aria-current={
            pathname === '/' && hash === 'role-fit' ? 'location' : undefined
          }
        >
          Role fit
        </a>
        <Link to="/resume" activeProps={{ 'aria-current': 'page' }}>
          Résumé
        </Link>
        <ThemeToggle />
      </div>
    </nav>
  );
}
