import { useEffect, useRef } from 'react';

/** Keeps the [data-index] child of a scrolling list in view, without moving the page. */
export default function useScrollToActive(activeIndex) {
  const containerRef = useRef(null);
  useEffect(() => {
    const container = containerRef.current;
    const item = container?.querySelector(`[data-index="${activeIndex}"]`);
    if (!item) return;
    const offset = item.getBoundingClientRect().top - container.getBoundingClientRect().top;
    container.scrollTo({
      top: container.scrollTop + offset - container.clientHeight / 3,
      behavior: 'smooth',
    });
  }, [activeIndex]);
  return containerRef;
}
