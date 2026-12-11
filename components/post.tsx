import Link from "next/link";
import { fill } from "@/lib/fill.js";
import { storyPath } from "@/lib/routes.js";
import type { Dictionary, Locale } from "@/lib/dictionary";
import { Icon } from "@/components/icons";
import { RelTime, SaveButton, ShareButton, type PostData } from "@/components/actions";

export function Avatar({ name, brand = false }: { name: string; brand?: boolean }) {
  const words = name.split(/\s+/).filter((word) => /^\p{Lu}/u.test(word));
  const initials = (words.length > 0 ? words : [name]).slice(0, 2).map((word) => word[0]).join("");
  const tone = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5;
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
      <ShareButton path={storyPath(locale, post.id)} title={post.title} dict={dict} />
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
}: {
  post: PostData;
  dict: Dictionary;
  locale: Locale;
  highlight?: boolean;
  open?: boolean;
}) {
  return (
    <article className={open ? "post" : "post lead"}>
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
