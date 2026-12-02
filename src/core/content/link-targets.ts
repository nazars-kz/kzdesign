'use server';

import { registry } from '@/content';
import { ok, type ActionResult } from '@/core/actions/result';
import { runAction } from '@/core/actions/run';
import { Permission } from '@/core/auth/permissions';
import { assertPermission } from '@/core/auth/server/session';
import { getCollectionList, type CollectionId } from '@/core/collections/loader';
import { getDb } from '@/core/db/client';
import { readSiteSettings } from '@/core/settings/repository';

import type { LinkTarget } from './editor-types';

const PAGES_GROUP = 'Pages';
/** Hard stop for collections with very many items (the dropdown stays usable). */
const MAX_PAGES_PER_COLLECTION = 10;

/**
 * Pages and published collection items an editor can link to, grouped for a dropdown. The paths
 * are the same ones the site uses, so a link keeps working when an item is renamed to a new slug.
 */
export async function listLinkTargetsAction(): Promise<ActionResult<LinkTarget[]>> {
  return runAction(async () => {
    await assertPermission(Permission.PagesView);
    const { general } = await readSiteSettings(await getDb());
    const targets: LinkTarget[] = registry.pages.map((page) => ({
      group: page.adminGroup ?? PAGES_GROUP,
      label: page.label,
      href: page.path,
    }));
    for (const collection of registry.collections) {
      const id = collection.id as CollectionId;
      for (let page = 1; page <= MAX_PAGES_PER_COLLECTION; page += 1) {
        const list = await getCollectionList(id, general.defaultLocale, { page });
        for (const item of list.items)
          targets.push({ group: collection.label, label: item.title, href: item.href });
        if (page >= list.pageCount) break;
      }
    }
    return ok(targets);
  });
}
