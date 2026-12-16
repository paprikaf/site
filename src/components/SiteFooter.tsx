import { publicLinks } from '@/data/portfolio';

const BUILD_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

function buildDate(): string | null {
  const parsed = new Date(__BUILD_TIME__);
  return Number.isNaN(parsed.getTime())
    ? null
    : BUILD_DATE_FORMATTER.format(parsed);
}

const contactLinks = [
  { label: 'Email', href: publicLinks.email },
  { label: 'GitHub', href: publicLinks.github },
  { label: 'LinkedIn', href: publicLinks.linkedin },
  { label: 'Book a call', href: publicLinks.calendar },
];

export function SiteFooter() {
  const sha = __BUILD_SHA__;
  const date = buildDate();

  return (
    <footer className="site-footer">
      <div className="site-footer__inner site-container">
        <p className="site-footer__location">Montréal, Canada</p>
        <nav className="site-footer__links" aria-label="Contact">
          {contactLinks.map(({ label, href }) => (
            <a key={label} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <p className="site-footer__build">
          {sha ? (
            <>
              Built from{' '}
              <a
                href={`${publicLinks.repo}/commit/${sha}`}
                aria-label={`View build commit ${sha} on GitHub`}
              >
                {sha}
              </a>
            </>
          ) : (
            'Built locally'
          )}
          {date && <> · {date}</>}
        </p>
      </div>
    </footer>
  );
}
