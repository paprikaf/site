import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLinkProps, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

import { projects, type Project } from '@/data/portfolio';
import { workFilters } from './facets';
import {
  changeFilter,
  selectProject,
  stepProject,
  workSelection,
  type WorkSearch,
} from './search';

const number = (value: number) => String(value).padStart(2, '0');

export function WorkFilters({ search }: { search: WorkSearch }) {
  const navigate = useNavigate({ from: '/work' });
  return (
    <div className="work-filters" role="group" aria-label="Filter work">
      {workFilters.map(({ id, label, projects }) => {
        const active = id === (search.filter ?? 'all');
        return (
          <button
            type="button"
            key={id}
            aria-pressed={active}
            onClick={() => {
              if (!active)
                void navigate({
                  search: changeFilter(search, id),
                  resetScroll: false,
                });
            }}
          >
            {label} <span>{projects.length}</span>
            {active && (
              <motion.span
                aria-hidden="true"
                className="work-indicator"
                layoutId="work-filter-indicator"
                initial={false}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

function IndexRow({
  item,
  index,
  active,
  dimmed,
  search,
}: {
  item: Project;
  index: number;
  active: boolean;
  dimmed: boolean;
  search: WorkSearch;
}) {
  const link = useLinkProps({ to: '/work', search, resetScroll: false });
  return (
    <a
      {...link}
      className="work-index__row"
      data-dimmed={dimmed}
      aria-current={active ? 'true' : undefined}
    >
      {active && (
        <motion.span
          aria-hidden="true"
          className="work-index__bar"
          layoutId="work-active-bar"
          initial={false}
        />
      )}
      <span className="work-number">{number(index + 1)}</span>
      <span className="work-index__name">{item.shortTitle}</span>
      <span className="work-index__org">{item.organization}</span>
      <span className="work-index__year">{item.year}</span>
    </a>
  );
}

export function ProjectIndex({ search }: { search: WorkSearch }) {
  const { project, visible, filter } = workSelection(search);
  const rail = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const list = rail.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !active || !list.clientHeight) return;
    const bottom = active.offsetTop + active.offsetHeight;
    if (active.offsetTop < list.scrollTop) list.scrollTop = active.offsetTop;
    else if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight;
  }, [project.id]);
  return (
    <nav ref={rail} className="work-index" aria-label="Project index">
      {projects.map((item, index) => (
        <IndexRow
          key={item.id}
          item={item}
          index={index}
          active={project.id === item.id}
          dimmed={!visible.includes(item)}
          search={selectProject(filter, item.id)}
        />
      ))}
    </nav>
  );
}

export function ProjectNavigation({ search }: { search: WorkSearch }) {
  const { project, visible, filter, index } = workSelection(search);
  const navigate = useNavigate({ from: '/work' });

  useEffect(() => {
    function step(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        document.querySelector('dialog[open]')
      )
        return;
      if (
        [event.target, document.activeElement].some(
          (target) =>
            target instanceof Element &&
            target.closest(
              'input, textarea, select, iframe, dialog, pre, code, [contenteditable], [role="textbox"], [role="tablist"], [role="slider"], [role="combobox"], [role="listbox"]'
            )
        )
      )
        return;
      const next = stepProject(search, event.key);
      if (!next) return;
      event.preventDefault();
      void navigate({ search: next, replace: true, resetScroll: false });
    }
    window.addEventListener('keydown', step);
    return () => window.removeEventListener('keydown', step);
  }, [navigate, search]);

  function go(key: string) {
    const next = stepProject(search, key);
    if (next) void navigate({ search: next, resetScroll: false });
  }
  return (
    <div className="work-navigation">
      <select
        className="work-chooser"
        aria-label="Select project"
        value={project.id}
        onChange={(event) => {
          const selected = visible.find(({ id }) => id === event.target.value);
          if (selected)
            void navigate({
              search: selectProject(filter, selected.id),
              resetScroll: false,
            });
        }}
      >
        {visible.map((item) => (
          <option value={item.id} key={item.id}>
            {item.title}
          </option>
        ))}
      </select>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {project.title}, project {index + 1} of {visible.length}
      </span>
      <span className="work-number" aria-hidden="true">
        {number(index + 1)} / {number(visible.length)}
      </span>
      <div className="work-step">
        <button
          type="button"
          aria-label="Previous project"
          disabled={index === 0}
          onClick={() => go('k')}
        >
          <ArrowLeft aria-hidden="true" />{' '}
          <span>
            Prev<span className="work-step__long">ious</span>
          </span>
        </button>
        <button
          type="button"
          aria-label="Next project"
          disabled={index === visible.length - 1}
          onClick={() => go('j')}
        >
          Next <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
