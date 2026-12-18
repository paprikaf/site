import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CopyAction({
  text,
  label,
  className,
}: {
  text: string;
  label: string;
  className: string;
}) {
  const [feedback, setFeedback] = useState<'idle' | 'copied' | 'manual'>(
    'idle'
  );
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (feedback === 'idle') return;
    const timer = window.setTimeout(
      () => setFeedback('idle'),
      feedback === 'copied' ? 1800 : 6000
    );
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (button.current) setFeedback('manual');
      return;
    }
    if (button.current) setFeedback('copied');
  }

  const copied = feedback === 'copied';
  return (
    <>
      <button
        ref={button}
        type="button"
        className={className}
        data-copied={copied}
        onClick={() => void copy()}
      >
        <span className="icon-swap" aria-hidden="true">
          <Copy data-visible={!copied} />
          <Check data-visible={copied} />
        </span>
        {copied ? 'Copied' : label}
      </button>
      <span
        role="status"
        className={feedback === 'manual' ? 'copy-feedback' : 'sr-only'}
      >
        {copied && 'Copied to clipboard.'}
        {feedback === 'manual' && 'Select the text and copy it manually.'}
      </span>
    </>
  );
}
