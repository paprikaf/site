import { useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { useIsPresent } from 'motion/react';

import { publicLinks, type Project } from '@/data/portfolio';
import { Architecture, Inspector } from './Inspector';

type Product = Extract<Project, { kind: 'product' }>;

function Screenshot({
  project,
  detail = false,
}: {
  project: Product;
  detail?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [actual, setActual] = useState(false);
  const { src, alt } = project.image;
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className="mat shot-trigger"
        aria-haspopup="dialog"
        aria-label={`Enlarge ${project.title} screenshot`}
        onClick={() => dialog.current?.showModal()}
      >
        <span className="shot-frame" data-crop={detail}>
          <img
            className="shot"
            src={src}
            alt={alt}
            width={1600}
            height={1000}
          />
          <span className="shot-expand">
            <Maximize2 aria-hidden="true" />
          </span>
        </span>
      </button>
      <dialog
        ref={dialog}
        className="shot-viewer"
        aria-label={`${project.title} screenshot`}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onClose={() => {
          setActual(false);
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        <div className="shot-viewer__tools">
          <button
            type="button"
            aria-pressed={!actual}
            onClick={() => setActual(false)}
          >
            Fit
          </button>
          <button
            type="button"
            aria-pressed={actual}
            onClick={() => setActual(true)}
          >
            Actual size
          </button>
          <button type="button" onClick={() => dialog.current?.close()}>
            Close <X aria-hidden="true" />
          </button>
        </div>
        <div className="shot-viewer__canvas" data-actual={actual} tabIndex={0}>
          <img src={src} alt={alt} width={1600} height={1000} />
        </div>
      </dialog>
    </>
  );
}

function Playlist() {
  const present = useIsPresent();
  return present ? (
    <div className="mat">
      <iframe
        className="record-player"
        src={publicLinks.recordsEmbed}
        title="Ahmed’s playlist on Crate"
        allow="autoplay; encrypted-media; picture-in-picture"
      />
    </div>
  ) : null;
}

export function ScreenshotInspector({ project }: { project: Product }) {
  const capture = <Screenshot project={project} />;
  const tabs = {
    '3p': [
      { label: 'Full configurator', content: capture },
      {
        label: 'Bottle & cap detail',
        content: <Screenshot project={project} detail />,
      },
      {
        label: 'Factory CMMS/MES',
        content: (
          <Architecture
            title="One repository, two Workers"
            steps={[
              [
                'Public catalog',
                <>
                  TanStack Start prerenders the bilingual catalog. Three.js
                  loads on demand. Content-hashed hydration files allow{' '}
                  <code>script-src 'self'</code> and{' '}
                  <code>style-src 'self'</code>.
                </>,
              ],
              [
                'Private plant',
                <>
                  A separate Worker serves the factory app. Convex Auth protects
                  the equipment hierarchy, maintenance records, mould runs and
                  stock.
                </>,
              ],
            ]}
            note="The applications have separate deployments and no cross-imports. Factory records stay private."
          />
        ),
      },
    ],
    crate: [
      { label: 'Landing view', content: capture },
      { label: 'Live playlist', content: <Playlist /> },
    ],
    academy: [
      { label: 'Course catalog', content: capture },
      {
        label: 'Platform & handoff',
        content: (
          <Architecture
            title="From the first lesson to team ownership"
            steps={[
              [
                'Workflow shift',
                'Moved onboarding from repetitive live walkthroughs to self-serve lessons with focused checkpoint calls — roughly cutting client onboarding meetings in half and freeing team bandwidth.',
              ],
              [
                'Application',
                'I built the React and TypeScript course catalog, lesson navigation, and Convex-backed progress tracking so learners could return to a course.',
              ],
              [
                'Curriculum',
                'Builder.io serves as the CMS so enablement and content teams can write lessons and publish changes without an application deployment.',
              ],
              [
                'Handoff',
                'I documented the initial application and integrations. A broader team now maintains the platform and expands the catalog.',
              ],
            ]}
          />
        ),
      },
    ],
    numedia: [
      { label: 'Storefront', content: capture },
      {
        label: 'Migration & ops',
        content: (
          <Architecture
            title="Migration record"
            steps={[
              [
                'Cutover',
                'I moved the Next.js 16 storefront, embedded Payload CMS 3 admin and API, and PostgreSQL database to Ubuntu Linux.',
              ],
              [
                'Deployment',
                'Docker packages the runtime. Cloudflare terminates HTTPS and caches product images.',
              ],
              [
                'Recovery',
                'Scheduled jobs encrypt PostgreSQL backups for catalog and order recovery.',
              ],
            ]}
            note="Technical advisory engagement. Hostnames and access details are private."
          />
        ),
      },
    ],
    galite: [
      { label: 'Product overview', content: capture },
      {
        label: 'Trust & OAuth MCP',
        content: (
          <Architecture
            title="Galite · Early alpha"
            steps={[
              [
                'Local intake',
                <>
                  The Rust reader uses <code>cap-std</code> handles for selected
                  directories and known agent stores. It rejects symlinks and
                  sensitive paths.
                </>,
              ],
              [
                'Sign-in',
                'A temporary loopback listener checks OAuth state and PKCE. If macOS Keychain cannot store credentials, sign-in stops.',
              ],
              [
                'Sharing',
                'People review their profile before sharing it. Convex creates a stateless MCP server per request, exposing only tools authorized by the token’s scopes.',
              ],
            ]}
          />
        ),
      },
    ],
    nomad: [
      { label: 'Map cockpit', content: capture },
      {
        label: 'Compliance engine & A2A',
        content: (
          <Architecture
            title="One ledger for the map and agent"
            steps={[
              [
                'Day counts',
                <>
                  <code>shared/compliance.ts</code> uses inclusive calendar
                  dates for rolling Schengen 90/180 counts, 183-day thresholds
                  and visa expiry. It performs no I/O.
                </>,
              ],
              [
                'Concurrent edits',
                <>
                  Drizzle serializes updates per owner through{' '}
                  <code>stayOwnerLocks</code>. Only one confirmed stay can
                  remain open.
                </>,
              ],
              [
                'A2A import',
                'Signed read-only requests ask Agent Native Mail to find travel records. The owner confirms each pending stay before it counts.',
              ],
            ]}
            note="Informational estimates only. Consult a qualified professional for legal or tax advice."
          />
        ),
      },
    ],
  };
  return <Inspector label={`${project.title} views`} tabs={tabs[project.id]} />;
}
