import { useId, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';

function Crossfade({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="work-crossfade">
      <AnimatePresence initial={false}>
        <FadeLayer key={id}>{children}</FadeLayer>
      </AnimatePresence>
    </div>
  );
}

function FadeLayer({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  return (
    <motion.div
      inert={!present}
      className="work-layer"
      initial={{ opacity: 0, scale: 0.992 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.14, ease: 'easeOut' } }}
      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Inspector({
  label,
  tabs,
}: {
  label: string;
  tabs: { label: string; content: ReactNode }[];
}) {
  const [active, setActive] = useState(0);
  const id = useId();

  function select(index: number, focus = false) {
    setActive(index);
    const el = document.getElementById(`${id}-tab-${index}`);
    if (focus) el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  return (
    <div className="work-inspector">
      <div className="artifact-tabs" role="tablist" aria-label={label}>
        {tabs.map((tab, index) => (
          <button
            type="button"
            role="tab"
            key={tab.label}
            id={`${id}-tab-${index}`}
            aria-selected={active === index}
            tabIndex={active === index ? 0 : -1}
            aria-controls={id}
            onClick={() => select(index)}
            onKeyDown={(event) => {
              const next = new Map([
                ['ArrowLeft', (index + tabs.length - 1) % tabs.length],
                ['ArrowRight', (index + 1) % tabs.length],
                ['Home', 0],
                ['End', tabs.length - 1],
              ]).get(event.key);
              if (next === undefined) return;
              event.preventDefault();
              select(next, true);
            }}
          >
            {tab.label}
            {active === index && (
              <motion.span
                aria-hidden="true"
                className="work-indicator"
                layoutId={`work-artifact-indicator-${id}`}
                initial={false}
              />
            )}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={id}
        aria-labelledby={`${id}-tab-${active}`}
        tabIndex={0}
      >
        <Crossfade id={tabs[active].label}>{tabs[active].content}</Crossfade>
      </div>
    </div>
  );
}

export function Architecture({
  title,
  steps,
  note,
}: {
  title: string;
  steps: [string, ReactNode][];
  note?: string;
}) {
  return (
    <div className="mat">
      <div className="artifact-sheet">
        <h3>{title}</h3>
        <dl className="artifact-steps">
          {steps.map(([name, description]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
        {note && <p className="artifact-note">{note}</p>}
      </div>
    </div>
  );
}
