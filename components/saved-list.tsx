"use client";

import type { Dictionary, Locale } from "@/lib/dictionary";
import { useSaved } from "@/components/actions";
import { Icon } from "@/components/icons";
import { Post } from "@/components/post";

export function SavedList({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const saved = useSaved();
  if (saved.length === 0) {
    return (
      <div className="endcap">
        <Icon name="bookmark" />
        <h2>{dict.savedEmpty}</h2>
        <p>{dict.savedEmptyHint}</p>
      </div>
    );
  }
  return (
    <>
      <p className="edition-line">{dict.savedLead}</p>
      {saved.map((post) => (
        <Post key={post.id} post={post} dict={dict} locale={locale} />
      ))}
    </>
  );
}
