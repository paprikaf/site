import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';

import { ExperienceList } from '@/components/ExperienceList';
import { TechStack } from '@/components/TechStack';
import { expertise, projects, publicLinks } from '@/data/portfolio';
import { AgentAccess } from '@/features/agent-access/AgentAccess';
import { RoleFit } from '@/features/role-fit/RoleFit';
import {
  countByFacet,
  filterProjects,
  parseFacets,
  serializeFacets,
  toggleFacet,
  WORK_FACETS,
  type WorkFacet,
} from '@/features/work/facets';

const facetLabels: Record<WorkFacet, string> = {
  built: 'Built',
  building: 'Building',
  contributed: 'Contributed',
};
const facetCounts = countByFacet(projects);

function SelectedWork() {
  const navigate = useNavigate({ from: '/' });
  const { work } = Route.useSearch();
  const selected = parseFacets(work);
  const visible = filterProjects(projects, selected);
  const firstImage = visible.find((project) => project.image)?.id;

  function setFacets(next: WorkFacet[]) {
    void navigate({
      search: { work: serializeFacets(next) },
      replace: true,
      resetScroll: false,
    });
  }

  return (
    <section id="work" aria-labelledby="work-title">
      <header className="work-header">
        <h2 id="work-title">Selected work</h2>
        <div className="work-filter" role="group" aria-label="Filter work">
          <button
            type="button"
            aria-pressed={selected.length === 0}
            onClick={() => setFacets([])}
          >
            All <span>{projects.length}</span>
          </button>
          {WORK_FACETS.map((facet) => (
            <button
              key={facet}
              type="button"
              aria-pressed={selected.includes(facet)}
              onClick={() => setFacets(toggleFacet(selected, facet))}
            >
              {facetLabels[facet]} <span>{facetCounts[facet]}</span>
            </button>
          ))}
        </div>
      </header>
      <p className="sr-only" role="status">
        {visible.length} {visible.length === 1 ? 'project' : 'projects'} shown
      </p>
      {visible.map(
        ({ id, image, title, summary, stack, organization, links }) => (
          <article className="project" key={id}>
            <header className="project-heading">
              <h3>{title}</h3>
              <span>{organization}</span>
            </header>
            {image && (
              <a
                className="project-frame"
                href={image.src}
                aria-label={`View full-size screenshot of ${title}`}
              >
                <img
                  src={image.src}
                  alt={image.alt}
                  width={1600}
                  height={1000}
                  loading={id === firstImage ? 'eager' : 'lazy'}
                  decoding="async"
                />
              </a>
            )}
            <p className="project-description">{summary}</p>
            <TechStack items={stack} label={`${title} technologies`} />
            {links.length > 0 && (
              <div className="project-links">
                {links.map((link) => (
                  <a href={link.href} key={link.href}>
                    {link.label}
                    {link.href.startsWith('https:') && (
                      <ArrowUpRight aria-hidden="true" />
                    )}
                  </a>
                ))}
              </div>
            )}
          </article>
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
          I work on AI tools for sales reps at Builder.io. I built Builder
          Academy and launched the first production version of our CMS MCP
          server.
        </p>
        <p>I made Crate to plan my DJ sets.</p>
        <nav className="about-links" id="contact" aria-label="Contact Ahmed">
          <Link to="/resume">Résumé</Link>
          <a href={publicLinks.github}>GitHub</a>
          <a href={publicLinks.linkedin}>LinkedIn</a>
          <a href={publicLinks.email}>Email</a>
        </nav>
        <AgentAccess />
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
          <summary>How I work</summary>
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
          A few records from my collection on{' '}
          <a href="https://cr8.audio">Crate</a>.
        </p>
        <iframe
          className="record-player"
          src={publicLinks.recordsEmbed}
          title="Ahmed’s playlist on Crate"
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture"
        />
      </section>
    </div>
  );
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { work?: string } => ({
    work: serializeFacets(parseFacets(search.work)),
  }),
  component: IndexComponent,
});
