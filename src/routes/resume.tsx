import { createFileRoute } from '@tanstack/react-router';
import { ArrowUpRight, Download, Printer } from 'lucide-react';

import { ExperienceList } from '@/components/ExperienceList';
import { TechStack } from '@/components/TechStack';
import {
  experience,
  projects,
  publicLinks,
  siteStack,
  type Experience,
} from '@/data/portfolio';

const [builder, ...earlierExperience] = experience;
const resumeExperience: Experience[] = [
  builder,
  {
    company: 'Technical advisory',
    roles: [{ title: 'Independent systems engineering', period: '2026' }],
    summary:
      'Built the 3P packaging platform and migrated Numedia’s storefront and database.',
  },
  ...earlierExperience,
];

const ownership = [
  {
    title: 'Product design',
    description: 'I test the smallest version that lets someone finish a task.',
  },
  {
    title: 'Architecture',
    description:
      'I map how data moves between services and what happens when one fails.',
  },
  {
    title: 'Interfaces',
    description:
      'I build accessible components that teams can share across products.',
  },
  {
    title: 'Backend',
    description:
      'I design APIs and data models, including who can read or change each record.',
  },
  {
    title: 'AI systems',
    description:
      'I choose the sources an agent can use, test its decisions, and decide where people need to review them.',
  },
  {
    title: 'Operations',
    description:
      'I automate deployments, manage infrastructure in code, and set up logs and recovery procedures.',
  },
];

function ResumeComponent() {
  return (
    <article className="resume-page site-container">
      <header className="resume-header">
        <h1>Ahmed Felfel</h1>
        <p className="resume-title">Product engineer · Montréal, Canada</p>
        <p>
          At Builder.io, I build tools for account research and lead triage. My
          independent work ranges from factory software to a record library for
          DJs.
        </p>
        <nav className="resume-contacts" aria-label="Résumé contact links">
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
          <summary>Engineering practices</summary>
          <dl>
            {ownership.map(({ title, description }) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </details>
      </section>
      <section className="resume-section" aria-labelledby="resume-work-title">
        <h2 id="resume-work-title">Selected work</h2>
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
                  <summary>Territories, outreach, and triage</summary>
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
                      Reps reviewed the agent’s decisions in Slack. Their
                      feedback changed which leads qualified and how the
                      follow-ups read.
                    </li>
                  </ul>
                </details>
              )}
              <p className="resume-print-stack">
                {project.stack.map((item) => item.name).join(' · ')}
              </p>
            </article>
          );
        })}
        <article className="resume-project">
          <h3>
            <a href={publicLinks.repo + '/blob/main/docs/MCP_SERVER.md'}>
              Portfolio MCP server <ArrowUpRight aria-hidden="true" />
            </a>
          </h3>
          <p>
            I built this site’s MCP server so AI clients can search my work.
            Role fit checks each quote against the job description and each
            claim against my published record.
          </p>
          <TechStack items={siteStack} label="Portfolio technologies" />
        </article>
      </section>
      <section
        className="resume-section"
        aria-labelledby="resume-education-title"
      >
        <h2 id="resume-education-title">Education and languages</h2>
        <p>
          Bachelor’s in Computer Science · Collège LaSalle, Montréal{' '}
          <span className="experience-date">(2016 — 2019)</span>
        </p>
        <p>Fluent in English, French, and Arabic. Conversational in Spanish.</p>
      </section>
    </article>
  );
}

export const Route = createFileRoute('/resume')({ component: ResumeComponent });
