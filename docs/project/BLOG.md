# Insights (the blog)

List page `/insights`, articles `/insights/<slug>`. Design prototypes: `design/blog/` (local, not committed).

## Where things live

| What                         | Where in the admin                   | In code                                                                   |
| ---------------------------- | ------------------------------------ | ------------------------------------------------------------------------- |
| Articles                     | Pages → Blog & lists → Insights      | `src/content/collections/blog.ts`, text of the seed in `blog-articles/`   |
| Authors (photo, name, bio)   | Pages → Blog & lists → Authors       | `src/content/globals/authors.ts`                                          |
| Categories (the tabs)        | Pages → Blog & lists → Categories    | `src/content/globals/blog-categories.ts`                                  |
| Page title and contact block | Pages → Insights                     | `src/content/pages/insights.ts`                                           |
| Texts of buttons and labels  | Pages → Every page → Interface texts | `src/content/ui-texts.ts` (namespace `blog`), `src/site/messages/en.json` |

## Writing an article

1. Insights → **New article**. Fill the title, **Category**, **Author**, the preview picture and the short description.
2. **Category** and **Author** are dropdowns. **Add new** next to them opens a small dialog: type the name of a
   new category (or the name and position of a new author) and it is saved to the list and chosen at once.
   A new category appears as a tab on the Insights page and on every card.
3. **Article**: paste the text, mark headings with H2/H3/H4 (H2 become the table of contents), and use the buttons
   to insert a **picture** (alt text and caption), a **quote** (author, role, logo) or a **card** (choose the
   service, industry or platform it leads to from the dropdown). Select words and press the link button to turn
   them into a link to a page of the site or to any address. The toolbar stays on screen while you scroll.
4. **Keywords** are shown under the article.
5. The text under the article about the author (photo and "About the author") comes from **Authors**, so do not
   write it in the article.

## How the pages behave

- List: newest first, 9 cards and "Load more" (+6), 3 per row. The tabs filter without leaving the page, and the
  category is in the address (`/insights#ai`).
- Article: category, reading time, title, author and date above the picture; the picture is as wide as the text
  block; the table of contents is on the left (sticky, highlights the current heading); related articles
  (same category first) and the contact block close the page.
- Reading time is counted from the text (200 words a minute).

## Changing default texts

Seeds hold the final texts. After a seed changes, `pnpm content:sync` updates everything nobody has edited. An
article that was edited in the admin keeps its text; use "Reset to code defaults" in the editor to take the seed again.
