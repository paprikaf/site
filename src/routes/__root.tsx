import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  useLocation,
} from '@tanstack/react-router';
import { Nav } from '@/components/Nav';
import { SiteFooter } from '@/components/SiteFooter';

function RootComponent() {
  const gallery = useLocation({
    select: (location) => location.pathname === '/work',
  });
  return (
    <div className="site-frame" data-gallery={gallery}>
      <HeadContent />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Nav />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}

function NotFoundComponent() {
  return (
    <div className="not-found-page site-container">
      <p className="eyebrow">404</p>
      <h1>Page not found.</h1>
      <Link className="text-link" to="/">
        Back to home
      </Link>
    </div>
  );
}

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});
