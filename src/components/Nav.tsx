import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { Menu, X } from 'lucide-react';

import { ThemeToggle } from './ThemeToggle';

const sections = [
  { label: 'Work', hash: 'work' },
  { label: 'Role fit', hash: 'role-fit' },
  { label: 'Experience', hash: 'experience' },
];

export function Nav() {
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const closeMenu = () => setOpen(false);

  useEffect(closeMenu, [pathname, hash]);

  useEffect(() => {
    if (!open) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    function closeOutside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !navRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }
    const desktop = window.matchMedia('(min-width: 44rem)');
    desktop.addEventListener('change', closeMenu);
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      desktop.removeEventListener('change', closeMenu);
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOutside);
    };
  }, [open]);

  return (
    <nav
      className="site-nav"
      aria-label="Primary"
      ref={navRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
      }}
    >
      <div className="site-nav__inner site-container">
        <Link className="site-nav__brand" to="/" onClick={closeMenu}>
          <span className="site-nav__mark" aria-hidden="true" />
          Ahmed Felfel
        </Link>
        <button
          ref={trigger}
          type="button"
          className="site-nav__toggle"
          aria-controls={panelId}
          aria-expanded={open}
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <div className="site-nav__links" id={panelId} data-open={open}>
          {sections.map((section) => (
            <a
              key={section.hash}
              href={`${pathname === '/' ? '' : '/'}#${section.hash}`}
              aria-current={
                pathname === '/' && hash === section.hash
                  ? 'location'
                  : undefined
              }
              onClick={closeMenu}
            >
              {section.label}
            </a>
          ))}
          <Link
            to="/resume"
            activeProps={{ 'aria-current': 'page' }}
            onClick={closeMenu}
          >
            Résumé
          </Link>
        </div>
        <ThemeToggle />
      </div>
    </nav>
  );
}
