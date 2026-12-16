import { Layers, PenLine, ScanLine } from 'lucide-react';
import { useEffect, useRef, useSyncExternalStore } from 'react';

import { FIT_STAGE_IDS, type FitStageId } from './stages';
import { WaitField } from './WaitField';

const STAGE_ICONS = { 1: ScanLine, 2: Layers, 3: PenLine };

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
  const Icon = STAGE_ICONS[stage];
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="wait-plate" data-stage={stage}>
      {appearance !== 'static' && <WaitField key={appearance} stage={stage} />}
      <div className="wait-plate__body" role="status" aria-atomic="true">
        <span className="wait-plate__count">
          Step {stage} of {FIT_STAGE_IDS.length}
        </span>
        <span className="wait-plate__label">
          <Icon aria-hidden="true" />
          {label}
        </span>
      </div>
      <button
        type="button"
        ref={cancelRef}
        className="role-fit__button wait-plate__cancel"
        onClick={onCancel}
      >
        Cancel
      </button>
      <ol className="wait-plate__track" aria-hidden="true">
        {FIT_STAGE_IDS.map((id) => (
          <li key={id} data-active={id <= stage} />
        ))}
      </ol>
    </div>
  );
}
