'use client';

import { useEffect, useState } from 'react';

import type { LinkTarget } from '@/core/content/editor-types';
import { listLinkTargetsAction } from '@/core/content/link-targets';

let cache: Promise<LinkTarget[]> | null = null;

/** Pages an editor can link to; loaded once per browser tab, on first use. */
function loadTargets(): Promise<LinkTarget[]> {
  cache ??= listLinkTargetsAction().then((result) => {
    if (!result.ok) {
      cache = null;
      return [];
    }
    return result.data;
  });
  return cache;
}

export function useLinkTargets(): { targets: readonly LinkTarget[]; loading: boolean } {
  const [targets, setTargets] = useState<readonly LinkTarget[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    void loadTargets().then((loaded) => {
      if (!alive) return;
      setTargets(loaded);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);
  return { targets, loading };
}

export const SELECT_CLASS =
  'h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30';

/** Dropdown of the site's pages, grouped (Pages, Services, Case studies…). */
export function TargetSelect({
  id,
  value,
  onChange,
  targets,
  loading,
  disabled = false,
  emptyLabel = 'Choose a page…',
}: {
  id?: string;
  value: string;
  onChange: (target: LinkTarget | null, href: string) => void;
  targets: readonly LinkTarget[];
  loading: boolean;
  disabled?: boolean;
  emptyLabel?: string;
}) {
  const groups = new Map<string, LinkTarget[]>();
  for (const target of targets)
    groups.set(target.group, [...(groups.get(target.group) ?? []), target]);
  const known = targets.some((target) => target.href === value);
  return (
    <select
      id={id}
      className={SELECT_CLASS}
      value={value}
      disabled={disabled || loading}
      onChange={(event) => {
        const href = event.target.value;
        onChange(targets.find((target) => target.href === href) ?? null, href);
      }}
    >
      <option value="">{loading ? 'Loading pages…' : emptyLabel}</option>
      {value && !known ? <option value={value}>{value}</option> : null}
      {[...groups].map(([group, items]) => (
        <optgroup key={group} label={group}>
          {items.map((target) => (
            <option key={target.href} value={target.href}>
              {target.label} ({target.href})
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
