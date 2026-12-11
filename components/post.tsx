import Link from "next/link";
import { fill } from "@/lib/fill.js";
import { storyPath } from "@/lib/routes.js";
import type { Dictionary, Locale } from "@/lib/dictionary";
import { Icon } from "@/components/icons";
import { avatarParts } from "@/lib/avatar.js";
import { RelTime, SaveButton, type PostData } from "@/components/actions";
import { dwellMs } from "@/lib/reading.js";
import { ShareButton } from "@/components/share-sheet";

export function Avatar({ name, brand = false }: { name: string; brand?: boolean }) {
  const { initials, tone } = avatarParts(name);
  return (
    <span className={brand ? "avatar brand-avatar" : `avatar tone-${tone}`} aria-hidden="true">
      {brand ? "N" : initials}
    </span>
  );
}

export function topicLine(topics: string[], dict: Dictionary) {
  return topics.map((topic) => dict.topics[topic as keyof typeof dict.topics] ?? topic).join(" · ");
}

export function PostActions({ post, dict, locale }: { post: PostData; dict: Dictionary; locale: Locale }) {
  return (
    <div className="actions">
      <SaveButton post={post} dict={dict} />
      <ShareButton post={post} path={storyPath(locale, post.id)} dict={dict} />
      <a
        className="action"
        href={post.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={fill(dict.readOn, { outlet: post.outlet })}
      >
        <Icon name="external" />
        <span className="visually-hidden">
          {fill(dict.readOn, { outlet: post.outlet })} ({dict.newTab})
        </span>
      </a>
    </div>
  );
}

export function Post({
  post,
  dict,
  locale,
  highlight = false,
  open = true,
  read = false,
}: {
  post: PostData;
  dict: Dictionary;
  locale: Locale;
  highlight?: boolean;
  open?: boolean;
  read?: boolean;
}) {
  return (
    <article
      className={`post${open ? "" : " lead"}${read ? " is-read" : ""}`}
      data-id={post.id}
      data-dwell={dwellMs(post.short)}
    >
      <Avatar name={post.outlet} />
      <div className="post-body">
        <p className="post-head">
          <strong>{post.outlet}</strong>
          <span className="muted">
            {" · "}
            <RelTime iso={post.sourcePublishedAt} />
          </span>
          {highlight ? <span className="tag">{dict.highlight}</span> : null}
          {post.status === "sample" ? <span className="tag">{dict.sample}</span> : null}
        </p>
        <p className="post-text">{post.short}</p>
        <p className="post-topics muted">{topicLine(post.topics, dict)}</p>
        {open ? (
          <Link className="post-open" href={storyPath(locale, post.id)}>
            <span className="visually-hidden">
              {dict.openExplanation}: {post.title}
            </span>
          </Link>
        ) : null}
        <PostActions post={post} dict={dict} locale={locale} />
      </div>
    </article>
  );
}
