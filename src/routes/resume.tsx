import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowUpRight, ChevronRight, Download, Printer } from 'lucide-react';

import { ExperienceList } from '@/components/ExperienceList';
import { TechStack } from '@/components/TechStack';
import {
  experience,
  projects,
  publicLinks,
  engineeringPractices,
  type Experience,
} from '@/data/portfolio';

const [builder, ...earlierExperience] = experience;
const resumeExperience: Experience[] = [
  builder,
  {
    company: 'Technical advisory',
    roles: [{ title: 'Independent systems engineering', period: '2025–2026' }],
    summary:
      'Built the 3P Packaging web configurator and Convex factory app, and migrated Numedia’s Next.js + Payload CMS storefront and PostgreSQL database to Ubuntu Linux.',
  },
  ...earlierExperience,
];

function ResumeComponent() {
  return (
    <article className="resume-page site-container">
      <header className="resume-header">
        <h1>Ahmed Felfel</h1>
        <p className="resume-title">
          Senior Product Engineer · AI Systems &amp; 0→1 Products · Montréal,
          Canada
        </p>
        <p>
          I build AI systems, developer tools, and 0→1 web products, taking
          early prototypes from first version to production. At Builder.io, I
          launched the v1 CMS MCP server, built Builder Academy from scratch,
          and own our internal AI platform.
        </p>
        <nav className="resume-contacts" aria-label="Résumé contact links">
          <a href={publicLinks.calendar}>Book a call</a>
          <a href={publicLinks.email}>ahmed@galite.ai</a>
          <a href={publicLinks.github}>GitHub</a>
          <a href={publicLinks.linkedin}>LinkedIn</a>
          <a href="https://paprikaf.com">paprikaf.com</a>
        </nav>
        <div className="resume-actions">
          <a href="/resume.pdf" download>
            <Download aria-hidden="true" /> Download PDF
          </a>
          <button type="button" onClick={() => window.print()}>
            <Printer aria-hidden="true" /> Print
          </button>
        </div>
      </header>
      <section
        className="resume-section"
        aria-labelledby="resume-experience-title"
      >
        <h2 id="resume-experience-title">Experience</h2>
        <ExperienceList entries={resumeExperience} />
        <details className="resume-disclosure" id="resume-expertise-title">
          <summary>
            <ChevronRight aria-hidden="true" />
            Engineering practices
          </summary>
          <dl>
            {engineeringPractices.map(({ title, description }) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </details>
      </section>
      <section className="resume-section" aria-labelledby="resume-work-title">
        <h2 id="resume-work-title">
          <Link to="/work">Selected work</Link>
        </h2>
        {projects.map((project) => {
          const link = project.links.find((item) =>
            item.href.startsWith('https:')
          );
          return (
            <article
              className="resume-project"
              key={project.id}
              id={project.id}
            >
              <h3>
                {link ? (
                  <a href={link.href}>
                    {project.title} <ArrowUpRight aria-hidden="true" />
                  </a>
                ) : (
                  project.title
                )}
              </h3>
              <p>{project.summary}</p>
              <TechStack
                items={project.stack}
                label={`${project.title} technologies`}
              />
              {project.id === 'operational-ai' && (
                <details className="resume-disclosure">
                  <summary>
                    <ChevronRight aria-hidden="true" />
                    Territories, outreach, and triage
                  </summary>
                  <ul>
                    <li>
                      Reps generate territories from a prompt, a customer
                      profile, or a template. They do this each quarter and when
                      a new rep joins.
                    </li>
                    <li>
                      A target account’s first login triggers a contact lookup.
                      Reps can see who’s active and start an email sequence from
                      their dashboard.
                    </li>
                    <li>
                      Reps weren’t using the standalone web app. I moved triage
                      into Slack and HubSpot and kept the CRM as the single
                      source of truth.
                    </li>
                    <li>
                      For each vertical, I ran the agent in test mode for
                      several weeks. Slack feedback controls let me compare its
                      decisions with reps’ manual decisions before I enabled
                      automated HubSpot follow-up sequences.
                    </li>
                    <li>
                      RevOps can update product messaging and rep calendar links
                      in a dashboard without changing the orchestration code or
                      data adapters.
                    </li>
                  </ul>
                </details>
              )}
            </article>
          );
        })}
      </section>
      <section
        className="resume-section"
        aria-labelledby="resume-education-title"
      >
        <h2 id="resume-education-title">Education and languages</h2>
        <p>
          Bachelor’s in Computer Science · Collège LaSalle, Montréal{' '}
          <span className="experience-date">(2016–2019)</span>
        </p>
        <p>Fluent in English, French, and Arabic. Conversational in Spanish.</p>
      </section>
    </article>
  );
}

export const Route = createFileRoute('/resume')({
  head: () => ({
    meta: [
      { title: 'Résumé — Ahmed Felfel' },
      {
        name: 'description',
        content:
          'Résumé for Ahmed Felfel, Senior Product Engineer in Montréal building AI systems and 0→1 products.',
      },
    ],
    links: [{ rel: 'canonical', href: 'https://paprikaf.com/resume' }],
  }),
  component: ResumeComponent,
});
