import { useId, useState, type CSSProperties } from 'react';

import type { TechItem } from '@/data/portfolio';
import { TechIcon } from './TechIcons';

export type TechStackProps = {
  items: readonly TechItem[];
  label?: string;
};

export function TechStack({
  items,
  label = 'Technology stack',
}: TechStackProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const noteId = useId();
  const active = items.find((item) => item.name === selected);

  return (
    <div className="tech-stack">
      <div className="tech-stack__items" role="group" aria-label={label}>
        {items.map((item) => (
          <button
            key={item.name}
            className="tech-stack__item"
            type="button"
            aria-pressed={expanded && selected === item.name}
            aria-controls={noteId}
            style={{ '--tech-color': item.color } as CSSProperties}
            onClick={() => {
              setSelected(item.name);
              setExpanded(selected !== item.name || !expanded);
            }}
          >
            <TechIcon id={item.icon} />
            {item.name}
          </button>
        ))}
      </div>
      <div
        className="tech-stack__note"
        data-open={expanded}
        aria-hidden={!expanded}
        id={noteId}
        role="status"
        aria-atomic="true"
      >
        <div>
          {active && (
            <span key={active.name}>
              <strong>{active.name}</strong> — {active.note}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
