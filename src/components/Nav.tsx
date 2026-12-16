import { Link, useLocation } from '@tanstack/react-router';

import { ThemeToggle } from './ThemeToggle';

const sections = [
  { id: 'work', label: 'Work' },
  { id: 'role-fit', label: 'Role fit' },
];

export function Nav() {
  const { pathname, hash } = useLocation();
  return (
    <nav className="site-nav site-container" aria-label="Primary">
      <Link className="site-nav__brand" to="/">
        Ahmed Felfel
      </Link>
      <div className="site-nav__links">
        {sections.map(({ id, label }) => (
          <a
            key={id}
            href={pathname === '/' ? '#' + id : '/#' + id}
            aria-current={
              pathname === '/' && hash === id ? 'location' : undefined
            }
          >
            {label}
          </a>
        ))}
        <Link to="/resume" activeProps={{ 'aria-current': 'page' }}>
          Résumé
        </Link>
        <ThemeToggle />
      </div>
    </nav>
  );
}
