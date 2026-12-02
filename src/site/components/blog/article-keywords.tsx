'use client';

import { useEffect, useRef, useState } from 'react';

import { cx } from '../ui/cn';

/** Keywords under an article: two rows of chips, the rest behind "Show more". */
export function ArticleKeywords({
  keywords,
  labels,
}: {
  keywords: readonly string[];
  labels: { keywords: string; showMore: string; showLess: string };
}) {
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const list = useRef<HTMLUListElement>(null);

  // The button only appears when the chips need more than two rows.
  useEffect(() => {
    const measure = () => {
      const element = list.current;
      if (element && !open) setOverflows(element.scrollHeight > element.clientHeight + 1);
    };
    measure();
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [keywords, open]);

  if (keywords.length === 0) return null;
  return (
    <section className={cx('ar-keys', open && 'is-open')} aria-labelledby="ar-keys-title">
      <div className="ar-keys__box">
        <h2 className="ar-keys__title" id="ar-keys-title">
          {labels.keywords}
        </h2>
        <ul className="ar-keys__list" id="ar-keys-list" ref={list}>
          {keywords.map((keyword) => (
            <li key={keyword} className="ar-keys__chip">
              {keyword}
            </li>
          ))}
        </ul>
        {overflows || open ? (
          <button
            type="button"
            className="ar-keys__more"
            aria-expanded={open}
            aria-controls="ar-keys-list"
            onClick={() => setOpen((value) => !value)}
          >
            <span>{open ? labels.showLess : labels.showMore}</span>
            <i aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </section>
  );
}
