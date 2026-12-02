import Image from 'next/image';
import Link from 'next/link';

import type { PostCardData } from '../../blog';
import { fill } from '../../blog-format';
import { SiteImage } from '../ui/site-image';

const AVATAR_SIZE = 20;

/**
 * An article card: preview picture, then category · reading time · author, then the title. The whole
 * card is one link (on the title). Used by the Insights list and by "Related articles".
 */
export function PostCard({
  post,
  minRead,
  headingLevel = 3,
}: {
  post: PostCardData;
  /** Template of the reading time, e.g. "{minutes} min read". */
  minRead: string;
  headingLevel?: 2 | 3;
}) {
  const Heading = `h${headingLevel}` as const;
  return (
    <article className="post">
      <div className="post__media">
        <SiteImage
          image={post.cover}
          sizes="(min-width: 992px) 33vw, (min-width: 768px) 50vw, 100vw"
        />
      </div>
      <div>
        <p className="bl-meta">
          <span className="bl-meta__cat">{post.categoryLabel}</span>
          <i className="bl-meta__dot" aria-hidden="true" />
          <span className="bl-meta__time">{fill(minRead, { minutes: post.minutes })}</span>
          {post.author ? (
            <>
              <i className="bl-meta__dot" aria-hidden="true" />
              <span className="bl-meta__by">
                {post.author.photo ? (
                  <Image
                    src={post.author.photo.src}
                    alt=""
                    width={AVATAR_SIZE}
                    height={AVATAR_SIZE}
                  />
                ) : null}
                {post.author.name}
              </span>
            </>
          ) : null}
        </p>
        <Heading className="post__title">
          <Link className="post__link" href={post.href}>
            {post.title}
          </Link>
        </Heading>
      </div>
    </article>
  );
}
