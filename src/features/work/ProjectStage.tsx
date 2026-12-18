import { Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';

import { TechStack } from '@/components/TechStack';
import { projects, type Project } from '@/data/portfolio';
import { ScreenshotInspector } from './ScreenshotInspector';
import { SystemInspector } from './SystemInspector';
import { selectProject } from './search';

export function ProjectStage({ project }: { project: Project }) {
  const related = projects.find(({ id }) => id === project.relatedProjectId);
  return (
    <article
      className="work-stage"
      data-project-id={project.id}
      aria-labelledby="project-title"
    >
      <header className="work-stage__header">
        <div>
          <h2 id="project-title">{project.title}</h2>
          <p className="project-meta">
            <span>{project.ownership}</span>
            <span>{project.organization}</span>
          </p>
        </div>
        {project.links.length > 0 && (
          <div className="project-links">
            {project.links.map(({ href, label }) => {
              if (href.startsWith('/')) {
                const [toPath, hash] = href.split('#');
                return (
                  <Link key={href} to={toPath || '/'} hash={hash}>
                    {label}
                  </Link>
                );
              }
              return (
                <a key={href} href={href}>
                  {label}
                  {href.startsWith('https:') && (
                    <ArrowUpRight aria-hidden="true" />
                  )}
                </a>
              );
            })}
          </div>
        )}
      </header>
      {project.kind === 'product' ? (
        <ScreenshotInspector key={project.id} project={project} />
      ) : (
        <SystemInspector key={project.id} project={project} />
      )}
      {related && (
        <Link
          className="work-related"
          to="/work"
          search={selectProject('all', related.id)}
        >
          {project.id === 'crate' ? 'Built on' : 'Powers'}{' '}
          <span className="link-arrow" aria-hidden="true">
            →
          </span>{' '}
          <span className="text-link">{related.title}</span>
        </Link>
      )}
      <div className="project-story">
        <p>
          <span>{project.story[0]}</span> {project.story[1]}
        </p>
        <h3>Technical highlights</h3>
        <ul>
          {project.highlights.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>
        <TechStack
          key={project.id}
          items={project.stack}
          label={`${project.title} technologies`}
        />
      </div>
    </article>
  );
}
