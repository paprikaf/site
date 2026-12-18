import { LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export function BusyLabel({
  busy,
  pending,
  children,
}: {
  busy: boolean;
  pending: string;
  children: ReactNode;
}) {
  return (
    <span className="action-labels">
      <span aria-hidden={busy}>{children}</span>
      <span aria-hidden={!busy}>
        <LoaderCircle
          aria-hidden="true"
          className={busy ? 'busy-spinner' : undefined}
        />
        {pending}
      </span>
    </span>
  );
}
