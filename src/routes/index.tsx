import { createFileRoute, Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';

import { ExperienceList } from '@/components/ExperienceList';
import { expertise, projects, publicLinks } from '@/data/portfolio';
import { AgentAccess } from '@/features/agent-access/AgentAccess';
import { RoleFit } from '@/features/role-fit/RoleFit';

const featured = projects
  .filter((project) => project.featured)
  .sort((a, b) => Number(a.kind === 'system') - Number(b.kind === 'system'));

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
        ({
          id,
          image,
          title,
          shortTitle,
          summary,
          organization,
          ownership,
        }) => (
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
                    loading={id === '3p' ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                ) : (
                  <code className="protocol-tile">{`"builder-cms": {
  "url": "…/mcp/publish",
  "transport": "http"
}`}</code>
                )}
              </div>
            </div>
            <div className="featured-copy">
              <h3>{id === '3p' ? shortTitle : title}</h3>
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
        <h1 id="portfolio-title">I’m Ahmed, a product engineer in Montréal.</h1>
        <p>
          At Builder.io, I build our internal AI GTM stack — multi-model account
          research, territory planning, and inbound/outbound automation built
          around Slack and HubSpot. Alongside GTM, I take on 0→1 special
          projects across the company: I shipped the first production version of
          Builder’s CMS MCP server and built Builder Academy from scratch.
        </p>
        <p>
          Independently, I build developer tools and open-source software:
          @cr8.audio/discogs-sdk and Crate, the record room and MCP server I use
          to plan DJ sets, plus Galite, an alpha macOS app for sharing work
          evidence over MCP. I also take on occasional technical advisory
          engagements, including 3P Packaging’s 3D configurator and factory
          platform.
        </p>
        <nav className="about-links" id="contact" aria-label="Contact Ahmed">
          <Link to="/work">All work</Link>
          <a href={publicLinks.github}>GitHub</a>
          <a href={publicLinks.linkedin}>LinkedIn</a>
          <a href={publicLinks.email}>Email</a>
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
export const Route = createFileRoute('/')({ component: IndexComponent });
