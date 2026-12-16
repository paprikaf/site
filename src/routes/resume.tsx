import { createFileRoute } from '@tanstack/react-router';
import { ArrowUpRight, Download, Printer } from 'lucide-react';
import type { ReactNode } from 'react';
import { TechStack } from '@/components/TechStack';
import {
  experience,
  privateInfrastructure,
  projects,
  publicLinks,
  type Experience,
  type TechItem,
} from '@/data/portfolio';

const portfolio = Object.fromEntries(
  projects.map((project) => [project.id, project])
);

type ResumeProject = {
  title: string;
  href?: string;
  summary: ReactNode;
  stack?: TechItem[];
  details?: string[];
};

const work: ResumeProject[] = [
  {
    title: portfolio.mcp.title,
    href: portfolio.mcp.links[0].href,
    summary:
      'Built and launched the first production server that let AI clients inspect Builder content models and create or update CMS entries. A broader product team now maintains it.',
    stack: portfolio.mcp.stack,
  },
  {
    title: 'Internal AI GTM Platform',
    summary:
      'Built Builder’s internal platform from scratch. Multi-model workflows generate territories and refine ideal customer profiles (ICPs) using HubSpot and product analytics. Exa, Parallel AI, Clay, Similarweb, and Apollo enrich accounts and contacts. A Slack agent triages inbound leads and sends follow-up through HubSpot sequences.',
    stack: portfolio['operational-ai'].stack,
    details: [
      'All sales reps use the platform daily. SDRs and marketing also use it to research accounts, find leads, and prioritize outreach.',
      'Teams generate territories quarterly or when new reps join. They start from prompts, ICP criteria, or templates. The agent enriches each company and finds contacts matching the target personas.',
      'Rep dashboards combine assigned accounts with Builder engagement and usage signals. A target account’s first login triggers enrichment. Champions, power users, and executives inform priority, and reps can start an email or sequence in one click.',
      'The Slack agent enriches and routes incoming leads for qualification, recycling, nurturing, bot filtering, or partnerships. I tuned its decisions and email wording through live testing and human review before automating follow-up.',
      'I route tasks across models based on latency and evaluation results, and use AI coding assistants daily to build and refine the platform.',
    ],
  },
  {
    title: portfolio.academy.title,
    href: portfolio.academy.links[0].href,
    summary:
      'Built the learning platform from the start and owned its application engineering, learner progress tracking, and integrations. Enablement and content teammates joined later. A broader team maintains it today.',
    stack: portfolio.academy.stack,
  },
  {
    title: portfolio['3p'].title,
    href: portfolio['3p'].links[0].href,
    summary:
      'Shipped a bilingual packaging site with a 3D bottle and cap configurator on Cloudflare Workers. Built the factory’s private maintenance and manufacturing app on Convex.',
    stack: portfolio['3p'].stack,
  },
  {
    title: 'Production Infrastructure Migration (Private Client)',
    summary:
      'Migrated a production Next.js and PostgreSQL platform to an Ubuntu VM with Cloudflare Full (strict) TLS and R2 storage. Added persistent DOCKER-USER filtering, restricted CI deploys over SSH, and automated age-encrypted off-host backups.',
    stack: privateInfrastructure.stack,
  },
  {
    title: 'Crate & @cr8.audio/discogs-sdk',
    href: portfolio.crate.links[0].href,
    summary: (
      <>
        Building a record library for DJs to search their Discogs collection,
        play tracks, and share playlists. Created and maintain the{' '}
        <a href={portfolio['discogs-sdk'].links[0].href}>TypeScript SDK</a> for
        Discogs OAuth 1.0a, with a Workers-compatible entry point and separate
        Node.js callbacks.
      </>
    ),
  },
  {
    title: 'Agent Native',
    href: portfolio['agent-native'].links[0].href,
    summary:
      'Contributed six merged pull requests covering organization roles and member search, OAuth URL detection, approval flows, meeting capture and history, and Nomad documentation.',
  },
  {
    title: 'This Site’s MCP Server',
    href: publicLinks.repo + '/blob/main/docs/MCP_SERVER.md',
    summary:
      'Built a stateless TypeScript MCP server that lets AI clients search published work over Streamable HTTP. Its role-comparison tools validate claims and source excerpts on the server.',
  },
];

const advisor: Experience = {
  company: 'Technical Advisor',
  title: 'Fixed-Scope Systems Engineering',
  period: '2026',
  summary:
    'Delivered 3P’s packaging platform and a separate private client migration.',
};

const resumeExperience = experience.flatMap((role) =>
  role.company === 'Builder.io'
    ? [
        {
          ...role,
          summary: 'Built production software in all three roles.',
        },
        advisor,
      ]
    : [role]
);

const ownership = [
  {
    title: 'Product & UX',
    description:
      'Turn ambiguous problems into a core workflow. Cut scope and test the first useful version.',
  },
  {
    title: 'System architecture',
    description:
      'Set boundaries, data flows, and failure modes. Weigh speed, cost, and reliability against room to evolve.',
  },
  {
    title: 'Frontend systems',
    description:
      'Build accessible interfaces and design systems that keep complex workflows clear as products and teams grow.',
  },
  {
    title: 'Backend & cloud systems',
    description:
      'Design APIs, data models, and cloud services. Define secure boundaries and ownership, balancing reliability, cost, and scale.',
  },
  {
    title: 'AI system design',
    description:
      'Design agent orchestration around authoritative context, evaluations, human review, and recovery. Use MCP when it fits the workflow.',
  },
  {
    title: 'Delivery & operations',
    description:
      'Ship safely with CI/CD and infrastructure as code (IaC). Build in observability to diagnose failures and plan for recovery.',
  },
];

function ResumeComponent() {
  return (
    <article className="resume-page">
      <header className="resume-header">
        <div className="resume-heading">
          <h1>Ahmed Felfel</h1>
          <p className="resume-title">
            Software Engineer · AI Tooling, MCP &amp; Full-Stack Systems
          </p>
          <p className="resume-location">
            GTM Engineer at Builder.io · Montréal, Canada
          </p>
        </div>
        <div className="resume-actions">
          <a href="/resume.pdf" download>
            <Download aria-hidden="true" /> Download PDF
          </a>
          <button type="button" onClick={() => window.print()}>
            <Printer aria-hidden="true" /> Print / Save PDF
          </button>
        </div>
        <nav className="resume-contacts" aria-label="Résumé contact links">
          <a href={publicLinks.github}>github.com/paprikaf</a>
          <a href={publicLinks.linkedin}>linkedin.com/in/ahmed-felfel-080895</a>
          <a href="https://paprikaf.com">paprikaf.com</a>
          <a href={publicLinks.email}>ahmed@galite.ai</a>
        </nav>
      </header>

      <div className="resume-body">
        <section
          className="resume-section resume-work"
          aria-labelledby="resume-work-title"
        >
          <h2 id="resume-work-title">Selected Engineering Work</h2>
          {work.map((project) => (
            <article className="resume-project" key={project.title}>
              <h3>
                {project.href ? (
                  <a href={project.href}>
                    {project.title} <ArrowUpRight aria-hidden="true" />
                  </a>
                ) : (
                  project.title
                )}
              </h3>
              <p>{project.summary}</p>
              {project.stack && (
                <>
                  <TechStack
                    items={project.stack}
                    label={project.title + ' technologies'}
                  />
                  <p className="resume-print-stack">
                    {project.stack.map((item) => item.name).join(' · ')}
                  </p>
                </>
              )}
              {project.details && (
                <details className="resume-details">
                  <summary>Territory, outreach &amp; triage workflows</summary>
                  <ul>
                    {project.details.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          ))}
        </section>

        <div className="resume-background">
          <section
            className="resume-section"
            aria-labelledby="resume-experience-title"
          >
            <h2 id="resume-experience-title">Experience</h2>
            {resumeExperience.map((role) => (
              <article className="resume-role" key={role.company}>
                <header>
                  <h3>{role.company}</h3>
                  <span className="resume-date">{role.period}</span>
                </header>
                <p className="resume-role-title">
                  {role.roleProgression?.join(' → ') ?? role.title}
                </p>
                <p>{role.summary}</p>
              </article>
            ))}
          </section>

          <section
            className="resume-section"
            aria-labelledby="resume-expertise-title"
          >
            <h2 id="resume-expertise-title">What I can own</h2>
            <dl className="resume-capabilities">
              {ownership.map(({ title, description }) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section
            className="resume-section"
            aria-labelledby="resume-education-title"
          >
            <h2 id="resume-education-title">Education &amp; Languages</h2>
            <h3>Bachelor’s in Computer Science</h3>
            <p>
              Collège LaSalle, Montréal ·{' '}
              <span className="resume-date">2016—2019</span>
            </p>
            <p className="resume-languages">
              Fluent in English, French, and Arabic. Conversational in Spanish.
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}

export const Route = createFileRoute('/resume')({
  component: ResumeComponent,
});
