import { useLayoutEffect, useRef } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { MotionConfig } from 'motion/react';

import {
  ProjectIndex,
  ProjectNavigation,
  WorkFilters,
} from '@/features/work/ProjectIndex';
import { ProjectStage } from '@/features/work/ProjectStage';
import { validateWorkSearch, workSelection } from '@/features/work/search';
import '@/styles/work.css';

function WorkPage() {
  const search = Route.useSearch();
  const { project } = workSelection(search);
  const view = useRef<HTMLDivElement>(null);
  const previous = useRef(project.id);

  useLayoutEffect(() => {
    // Sticky controls can change projects while the heading is above the viewport.
    if (
      previous.current !== project.id &&
      view.current &&
      view.current.getBoundingClientRect().top < 0
    ) {
      view.current.scrollIntoView({ block: 'start' });
    }
    previous.current = project.id;
  }, [project.id]);

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
    >
      <div className="work-page site-container">
        <header className="work-heading">
          <h1>Work</h1>
          <p>
            Eleven products, internal systems, and open-source tools — noting
            what I built, what I contributed, and where each one stands today.
          </p>
          <WorkFilters search={search} />
        </header>
        <div className="work-layout">
          <ProjectIndex search={search} />
          <div ref={view} className="work-view">
            <ProjectNavigation search={search} />
            <ProjectStage project={project} />
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

export const Route = createFileRoute('/work')({
  validateSearch: validateWorkSearch,
  head: () => ({
    meta: [
      { title: 'Work — Ahmed Felfel' },
      {
        name: 'description',
        content:
          'Eleven products, internal AI systems, MCP servers, and open-source tools built or contributed to by Ahmed Felfel.',
      },
    ],
    links: [{ rel: 'canonical', href: 'https://paprikaf.com/work' }],
  }),
  component: WorkPage,
});
