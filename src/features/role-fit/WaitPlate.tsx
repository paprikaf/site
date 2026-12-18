import { Check, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { FIT_STAGE_COPY, FIT_STAGE_IDS, type FitStageId } from './stages';
import { WaitField } from './WaitField';

// WaitField reads its GPU palette at startup. Recreate it when the active
// theme changes so a running comparison follows the rest of the page.
function subscribeToAppearance(update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  const appearance = window.matchMedia('(prefers-color-scheme: dark)');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  appearance.addEventListener('change', update);
  motion.addEventListener('change', update);
  return () => {
    observer.disconnect();
    appearance.removeEventListener('change', update);
    motion.removeEventListener('change', update);
  };
}

function readAppearance() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return 'static';
  }
  return (
    document.documentElement.dataset.theme ??
    (window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light')
  );
}

export function WaitPlate({
  stage,
  label,
  onCancel,
}: {
  stage: FitStageId;
  label: string;
  onCancel: () => void;
}) {
  const appearance = useSyncExternalStore(
    subscribeToAppearance,
    readAppearance,
    () => 'static'
  );
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    cancelRef.current?.focus({ preventScroll: true });
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="wait-plate" data-stage={stage} aria-busy="true">
      {appearance !== 'static' && <WaitField key={appearance} stage={stage} />}
      <div className="wait-plate__head">
        <div className="wait-plate__body">
          <div role="status" aria-atomic="true">
            <span className="wait-plate__label">
              <LoaderCircle className="role-fit__spinner" aria-hidden="true" />
              <span>{label}…</span>
            </span>
            <span className="wait-plate__count">
              Step {stage} of {FIT_STAGE_IDS.length}
            </span>
          </div>
          {elapsedSeconds > 0 ? (
            <span className="wait-plate__count" aria-hidden="true">
              {elapsedSeconds}s elapsed
            </span>
          ) : null}
        </div>
        <button
          type="button"
          ref={cancelRef}
          className="role-fit__button wait-plate__cancel"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
      <ol className="wait-plate__steps" aria-label="Comparison steps">
        {FIT_STAGE_IDS.map((id) => {
          const state =
            id < stage ? 'done' : id === stage ? 'active' : 'pending';
          return (
            <li key={id} data-state={state}>
              <span className="wait-plate__step-dot" aria-hidden="true">
                {state === 'done' ? <Check size={12} strokeWidth={2.5} /> : id}
              </span>
              <span>{FIT_STAGE_COPY[id]}</span>
            </li>
          );
        })}
      </ol>
      <ol className="wait-plate__track" aria-hidden="true">
        {FIT_STAGE_IDS.map((id) => (
          <li
            key={id}
            data-active={id <= stage}
            data-current={id === stage || undefined}
          />
        ))}
      </ol>
    </div>
  );
}
