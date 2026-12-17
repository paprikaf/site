import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

export function useTabIndicator<T extends string>(
  selected: T,
  active: boolean
) {
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef(new Map<T, HTMLButtonElement>());
  const [indicator, setIndicator] = useState<CSSProperties>();

  useLayoutEffect(() => {
    const list = tabListRef.current;
    const tabs = tabRefs.current;
    const current = tabs.get(selected);
    if (!active || !list || !current) return;

    const sync = () => {
      setIndicator({
        '--tab-x': `${current.offsetLeft}px`,
        '--tab-y': `${current.offsetTop + current.offsetHeight}px`,
        '--tab-w': `${current.offsetWidth}px`,
      } as CSSProperties);
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(sync);
    observer.observe(list);
    // A font swap can move the selected tab without resizing the list.
    tabs.forEach((tab) => observer.observe(tab));
    return () => observer.disconnect();
  }, [selected, active]);

  return { tabListRef, tabRefs, indicator };
}
