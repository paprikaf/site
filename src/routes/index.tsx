import { createFileRoute, Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';

import { ExperienceList } from '@/components/ExperienceList';
import { expertise, projects, publicLinks } from '@/data/portfolio';
import { AgentAccess } from '@/features/agent-access/AgentAccess';
import { RoleFit } from '@/features/role-fit/RoleFit';

const featured = projects
  .filter((project) => project.featured)
  .sort((a, b) => Number(a.kind === 'system') - Number(b.kind === 'system'));

const SYSTEM_TILES: Partial<Record<string, string>> = {
  'operational-ai': `triage → Slack review
  ├─ compare vs. rep decision
  └─ gate HubSpot follow-up`,
  mcp: `"builder-cms": {
  "url": "…/mcp/publish",
  "transport": "http"
}`,
};

function SelectedWork() {
  return (
    <section id="work" aria-labelledby="work-title">
      <header className="work-header">
        <h2 id="work-title">Selected work</h2>
        <Link to="/work" className="text-link">
          View all {projects.length} projects{' '}
          <span className="link-arrow" aria-hidden="true">
            →
          </span>
        </Link>
      </header>
      {featured.map(
        ({ id, image, title, summary, organization, ownership }, index) => (
          <Link
            key={id}
            to="/work"
            search={{ project: id }}
            className="featured-row"
            data-project-id={id}
          >
            <div className="mat featured-mat" aria-hidden="true">
              <div className="shot-frame" data-crop={id === 'crate'}>
                {image ? (
                  <img
                    className="shot"
                    src={image.src}
                    alt=""
                    width={1600}
                    height={1000}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                ) : (
                  <code className="protocol-tile">
                    {SYSTEM_TILES[id] ?? ''}
                  </code>
                )}
              </div>
            </div>
            <div className="featured-copy">
              <h3>{title}</h3>
              <p className="project-meta">
                <span>{ownership}</span>
                <span>{organization}</span>
              </p>
              <p className="featured-summary">{summary}</p>
            </div>
            <span className="featured-cue" aria-hidden="true">
              Inspect <span className="link-arrow">→</span>
            </span>
          </Link>
        )
      )}
    </section>
  );
}

function IndexComponent() {
  return (
    <div className="portfolio-page site-container">
      <section className="about" id="about" aria-labelledby="portfolio-title">
        <header className="about-heading">
          <div className="mat about-portrait">
            <img
              src="/avatar.webp"
              alt="Ahmed Felfel"
              width={533}
              height={800}
              decoding="async"
              loading="eager"
            />
          </div>
          <h1 id="portfolio-title">
            Ahmed Felfel — senior product engineer building AI systems and 0→1
            products.
          </h1>
        </header>
        <p>
          Based in Montréal. At Builder.io, I take ambiguous problems from
          prototype to production: I launched the first version of Builder’s CMS
          MCP server, built Builder Academy from scratch, and now own our
          internal AI platform across Slack and HubSpot.
        </p>
        <p>
          Independently, I build developer tools and AI-native software —
          including Crate, @cr8.audio/discogs-sdk, and Galite — and take on
          focused technical advisory builds.
        </p>
        <nav className="about-links" id="contact" aria-label="Contact Ahmed">
          <a href={publicLinks.calendar}>Book a call</a>
          <a href="#role-fit">Check role fit</a>
          <a href={publicLinks.email}>Email</a>
          <a href={publicLinks.github}>GitHub</a>
          <a href={publicLinks.linkedin}>LinkedIn</a>
        </nav>
      </section>
      <SelectedWork />
      <RoleFit />
      <section
        className="portfolio-section"
        id="experience"
        aria-labelledby="experience-title"
      >
        <h2 id="experience-title">Experience</h2>
        <ExperienceList />
        <details className="expertise" id="expertise">
          <summary>
            <ChevronRight aria-hidden="true" />
            How I work
          </summary>
          <dl>
            {expertise.map(({ title, description }) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </details>
      </section>
      <section
        className="portfolio-section"
        id="records"
        aria-labelledby="records-title"
      >
        <h2 id="records-title">Listening</h2>
        <p className="listening-intro">
          I curated “Paprika Selects” from my record collection through{' '}
          <Link to="/work" search={{ project: 'crate' }}>
            Crate’s MCP server
          </Link>
          .
        </p>
        <div className="mat">
          <iframe
            className="record-player"
            src={publicLinks.recordsEmbed}
            title="Paprika Selects on Crate"
            loading="lazy"
            allow="autoplay; encrypted-media; picture-in-picture"
          />
        </div>
      </section>
      <AgentAccess />
    </div>
  );
}

// Legacy ?work= ownership filters no longer apply to the curated homepage.
export const Route = createFileRoute('/')({
  head: () => ({
    meta: [{ title: 'Ahmed Felfel — Senior Product Engineer' }],
    links: [{ rel: 'canonical', href: 'https://paprikaf.com/' }],
  }),
  component: IndexComponent,
});
