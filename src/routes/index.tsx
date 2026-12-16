import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';

import { TechStack } from '@/components/TechStack';
import {
  experience,
  expertise,
  privateInfrastructure,
  projects,
  publicLinks,
  siteStack,
} from '@/data/portfolio';
import { AgentAccess } from '@/features/agent-access/AgentAccess';
import {
  DEFAULT_AGENT_WAY,
  type AgentWayId,
} from '@/features/agent-access/ways';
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

const localTime = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function MontrealClock() {
  const [time, setTime] = useState('');

  useEffect(() => {
    let timer: number;
    function update() {
      const now = new Date();
      setTime(localTime.format(now));
      timer = window.setTimeout(update, 60_000 - (now.getTime() % 60_000));
    }
    update();
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <p className="portfolio-hero__location">
      Montréal
      {time && (
        <>
          <span aria-hidden="true">·</span>
          <time dateTime={time}>{time}</time>
        </>
      )}
    </p>
  );
}

function IndexComponent() {
  const navigate = useNavigate({ from: '/' });
  const { work } = Route.useSearch();
  const selected = parseFacets(work);
  const visible = filterProjects(projects, selected);
  const [agentWay, setAgentWay] = useState<AgentWayId>(DEFAULT_AGENT_WAY);

  function setFacets(next: WorkFacet[]) {
    void navigate({
      search: { work: serializeFacets(next) },
      replace: true,
      resetScroll: false,
    });
  }

  return (
    <div className="portfolio-page">
      <section className="portfolio-hero" aria-labelledby="portfolio-title">
        <MontrealClock />
        <div className="portfolio-hero__intro">
          <h1 id="portfolio-title">
            I build products <em>from scratch.</em>
          </h1>
          <div className="portfolio-hero__context">
            <p className="portfolio-hero__lede">
              I’m a GTM Engineer at Builder.io, where I built and launched the
              first production Builder CMS MCP server. I also built the internal
              AI GTM platform our sales reps use every day.
            </p>
            <div className="portfolio-hero__actions">
              <Link className="button-link button-link--primary" to="/resume">
                Read résumé <ArrowRight aria-hidden="true" />
              </Link>
              <nav
                className="portfolio-hero__links"
                id="contact"
                aria-label="Contact Ahmed"
              >
                <a className="home-link" href={publicLinks.github}>
                  GitHub <ArrowUpRight aria-hidden="true" />
                </a>
                <a className="home-link" href={publicLinks.linkedin}>
                  LinkedIn <ArrowUpRight aria-hidden="true" />
                </a>
                <a className="home-link" href={publicLinks.email}>
                  Email
                </a>
              </nav>
            </div>
          </div>
        </div>
        <AgentAccess
          way={agentWay}
          onWayChange={setAgentWay}
          onCopy={() => {}}
        />
      </section>

      <section className="work-preview" id="work" aria-labelledby="work-title">
        <header className="work-preview__header">
          <h2 className="home-heading" id="work-title">
            Selected work
          </h2>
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

        <div className="evidence-list">
          {visible.map((project) => (
            <article className="evidence-row" key={project.id}>
              <div className="evidence-row__meta">
                <span>{project.organization}</span>
                <span>{project.ownership}</span>
              </div>
              <div className="evidence-row__story">
                <h3>{project.title}</h3>
                <p>{project.summary}</p>
                <TechStack
                  items={project.stack}
                  label={`${project.title} technologies`}
                />
              </div>
              <div className="evidence-row__links">
                {project.links.map((link) => (
                  <a
                    className="home-link"
                    href={link.href}
                    key={link.href}
                    target={link.href.startsWith('http') ? '_blank' : undefined}
                    rel={
                      link.href.startsWith('http') ? 'noreferrer' : undefined
                    }
                  >
                    {link.label}
                    {link.href.startsWith('http') ? (
                      <ArrowUpRight aria-hidden="true" />
                    ) : (
                      <ArrowRight aria-hidden="true" />
                    )}
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>

        <aside className="private-work" aria-labelledby="private-work-title">
          <h3 id="private-work-title">{privateInfrastructure.title}</h3>
          <div>
            <p>{privateInfrastructure.summary}</p>
            <TechStack
              items={privateInfrastructure.stack}
              label="Private infrastructure technologies"
            />
          </div>
        </aside>
      </section>

      <div className="home-role-fit">
        <RoleFit />
      </div>

      <section
        className="career-section"
        id="experience"
        aria-labelledby="role-title"
      >
        <h2 className="home-heading" id="role-title">
          Experience
        </h2>
        <div className="experience-ledger">
          {experience.map((role) => (
            <article className="experience-row" key={role.company}>
              <p className="experience-row__period">{role.period}</p>
              <h3>{role.company}</h3>
              <div className="experience-row__detail">
                {role.roleProgression ? (
                  <ol aria-label="Role progression">
                    {role.roleProgression.map((title, index) => (
                      <li key={title}>
                        {index > 0 && <ArrowRight aria-hidden="true" />}
                        {title}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="experience-row__title">{role.title}</p>
                )}
                <p>{role.summary}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        className="expertise-section"
        id="expertise"
        aria-labelledby="expertise-title"
      >
        <h2 className="home-heading" id="expertise-title">
          How I work
        </h2>
        <div className="expertise-grid">
          {expertise.map((item) => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        className="record-room"
        id="records"
        aria-labelledby="records-title"
      >
        <div className="record-room__intro" id="about">
          <h2 className="home-heading" id="records-title">
            Record room
          </h2>
          <p>
            I live in Montréal, where I DJ, ski, and build music tools. Here’s a
            playlist from my collection, shared through Crate.
          </p>
          <a className="home-link" href="https://cr8.audio">
            Visit Crate <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
        <iframe
          className="record-room__player"
          src={publicLinks.recordsEmbed}
          title="Ahmed’s record collection playlist on Crate"
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture"
        />
      </section>

      <section className="site-colophon" aria-labelledby="colophon-title">
        <h2 id="colophon-title">Built with</h2>
        <TechStack items={siteStack} label="This site technologies" />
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
