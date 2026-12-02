'use client';

import { useEffect, useState } from 'react';

import { cx } from '../ui/cn';

/** Distance under the header where a heading counts as the current one (px). */
const SPY_OFFSET = 190;

/**
 * Table of contents of an article: the H2 headings, the current one marked while reading. On narrow
 * screens it folds into a button. Links are plain anchors, so it also works without JavaScript.
 */
export function ArticleToc({
  headings,
  labels,
}: {
  headings: readonly { id: string; text: string }[];
  labels: { contents: string; onThisPage: string };
}) {
  const [active, setActive] = useState(headings[0]?.id ?? '');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const update = () => {
      let current = headings[0]?.id ?? '';
      for (const heading of headings) {
        const element = document.getElementById(heading.id);
        if (element && element.getBoundingClientRect().top <= SPY_OFFSET) current = heading.id;
      }
      // At the end of the page the last section is the current one.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4)
        current = headings[headings.length - 1]?.id ?? current;
      setActive(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [headings]);

  if (headings.length === 0) return null;
  return (
    <aside className={cx('toc', open && 'is-open')} aria-label={labels.contents}>
      <button
        type="button"
        className="toc__btn"
        aria-expanded={open}
        aria-controls="toc-list"
        onClick={() => setOpen((value) => !value)}
      >
        {labels.onThisPage}
        <i aria-hidden="true" />
      </button>
      <p className="toc__title">{labels.contents}</p>
      <ol className="toc__list" id="toc-list">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              className={cx('toc__link', active === heading.id && 'is-active')}
              href={`#${heading.id}`}
              aria-current={active === heading.id ? 'true' : undefined}
              onClick={() => setOpen(false)}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ol>
    </aside>
  );
}
