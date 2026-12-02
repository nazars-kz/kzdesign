'use client';

import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import type { PostCardData } from '../../blog';
import { fill } from '../../blog-format';
import { ButtonArrow } from '../ui/button-arrow';
import { buttonClasses } from '../ui/button-styles';
import { cx } from '../ui/cn';
import { Container } from '../ui/layout';
import { PostCard } from './post-card';

/** Inline style that only sets a CSS custom property (the token rule allows nothing else). */
const cssVars = (vars: Record<`--${string}`, string | number>) => vars as CSSProperties;

/** The #category of the address (a deep link such as /insights#saas); empty on the server. */
function subscribeHash(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}
const readHash = () => decodeURIComponent(window.location.hash.replace('#', ''));

/** Articles on the first screen, and how many each "Load more" adds. */
const FIRST_COUNT = 9;
const STEP_COUNT = 6;
/** Value of the tab that shows every article; category values are never empty. */
const ALL = '';
/** Space kept between the sticky bar and the start of the list after a tab is chosen (px). */
const LIST_GAP = 16;

export interface BlogLabels {
  /** Name of the tabs (read by screen readers). */
  filters: string;
  allCategories: string;
  loadMore: string;
  /** "Showing {shown} of {total}". */
  showing: string;
  /** "{minutes} min read". */
  minRead: string;
  /** Name of the list of articles (read by screen readers). */
  articles: string;
  /** Shown under the tabs when a category has no articles yet. */
  empty: string;
}

/**
 * The Insights list: category tabs that stay under the header, one list of articles from the newest,
 * {FIRST_COUNT} on the first screen and {STEP_COUNT} more with each "Load more". Every article is in
 * the server HTML (the extra ones are hidden), so the page is complete without JavaScript.
 */
export function BlogBrowser({
  items,
  categories,
  labels,
}: {
  items: readonly PostCardData[];
  categories: readonly { value: string; label: string }[];
  labels: BlogLabels;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [shown, setShown] = useState(FIRST_COUNT);
  const [revealedFrom, setRevealedFrom] = useState<number | null>(null);
  const [stuck, setStuck] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const hash = useSyncExternalStore(subscribeHash, readHash, () => '');
  const active = picked ?? (categories.some((category) => category.value === hash) ? hash : ALL);
  const entries = [{ value: ALL, label: labels.allCategories }, ...categories];
  const visible = active === ALL ? items : items.filter((item) => item.category === active);
  const count = Math.min(shown, visible.length);

  // The hairline under the bar shows once the bar sits under the header with the list behind it.
  useEffect(() => {
    const update = () => {
      const element = bar.current;
      const list = start.current;
      if (!element || !list) return;
      const top = parseFloat(getComputedStyle(element).top) || 0;
      setStuck(
        element.getBoundingClientRect().top <= top + 1 &&
          list.getBoundingClientRect().top < top + element.offsetHeight + 1,
      );
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const choose = (value: string) => {
    setPicked(value);
    setShown(FIRST_COUNT);
    setRevealedFrom(null);
    window.history.replaceState(null, '', value === ALL ? window.location.pathname : `#${value}`);
    // With the bar stuck, bring the start of the list back under it.
    const element = bar.current;
    const list = start.current;
    if (!stuck || !element || !list) return;
    const top = parseFloat(getComputedStyle(element).top) || 0;
    window.scrollTo({
      top:
        list.getBoundingClientRect().top + window.scrollY - top - element.offsetHeight - LIST_GAP,
      behavior: 'smooth',
    });
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + entries.length) % entries.length;
    tabs.current[next]?.focus();
    const entry = entries[next];
    if (entry) choose(entry.value);
  };

  const loadMore = () => {
    setRevealedFrom(count);
    setShown((current) => current + STEP_COUNT);
  };

  return (
    <div className="bl-page">
      <div ref={bar} className={cx('bl-tabs', stuck && 'is-stuck')}>
        <Container>
          <div className="bl-tabs__row" role="tablist" aria-label={labels.filters}>
            {entries.map((entry, index) => (
              <button
                key={entry.value}
                ref={(element) => {
                  tabs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`bl-tab-${entry.value || 'all'}`}
                aria-selected={active === entry.value}
                aria-controls="bl-panel"
                tabIndex={active === entry.value ? 0 : -1}
                className="bl-tab"
                onClick={() => choose(entry.value)}
                onKeyDown={(event) => onTabKey(event, index)}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </Container>
      </div>
      <div ref={start} />
      <section
        id="bl-panel"
        role="tabpanel"
        aria-labelledby={`bl-tab-${active || 'all'}`}
        className="bl-all"
      >
        <Container>
          <h2 className="bl-sr-only">{labels.articles}</h2>
          <ul className="bl-grid">
            {visible.map((post, index) => {
              const entering = revealedFrom !== null && index >= revealedFrom && index < count;
              return (
                <li
                  key={post.slug}
                  hidden={index >= count}
                  className={entering ? 'is-entering' : undefined}
                  style={entering ? cssVars({ '--i': index - revealedFrom }) : undefined}
                >
                  <PostCard post={post} minRead={labels.minRead} />
                </li>
              );
            })}
          </ul>
          {visible.length === 0 ? <p className="bl-empty">{labels.empty}</p> : null}
          <div className="bl-more" hidden={count >= visible.length}>
            <button
              type="button"
              className={buttonClasses('light', undefined, { size: 'lg' })}
              onClick={loadMore}
            >
              {labels.loadMore}
              <ButtonArrow />
            </button>
            <p className="bl-more__count" aria-live="polite">
              {fill(labels.showing, { shown: count, total: visible.length })}
            </p>
          </div>
        </Container>
      </section>
    </div>
  );
}
