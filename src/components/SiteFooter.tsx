import { publicLinks } from '@/data/portfolio';

export function SiteFooter() {
  // A long-running dev server can span several commits.
  const sha = import.meta.env.DEV ? '' : __BUILD_SHA__;
  return (
    <footer className="site-footer site-container">
      <span>Montréal</span>
      <span>
        {sha ? (
          <>
            Built from <a href={`${publicLinks.repo}/commit/${sha}`}>{sha}</a>
          </>
        ) : (
          'Built locally'
        )}
      </span>
      <nav aria-label="Contact">
        <a href={publicLinks.email}>Email</a>
        <a href={publicLinks.github}>GitHub</a>
        <a href={publicLinks.linkedin}>LinkedIn</a>
        <a href={publicLinks.calendar}>Book a call</a>
      </nav>
    </footer>
  );
}
