"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { formatAbsolute, formatAgo, shortDate } from "@/lib/dates.js";
import type { Dictionary } from "@/lib/dictionary";
import { Icon } from "@/components/icons";

export type PostData = {
  id: string;
  title: string;
  short: string;
  outlet: string;
  sourceUrl: string;
  sourcePublishedAt: string;
  topics: string[];
  status: string;
};

// ponytail: saved posts are snapshots in localStorage (static site, no backend),
// so the Salvos page needs no index fetch and survives a story leaving the edition.
const KEY = "newshell:saved";
const EVENT = "newshell:saved";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function readRaw() {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function useSaved(): PostData[] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  return useMemo(() => {
    try {
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }, [raw]);
}

function writeSaved(list: PostData[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Private mode or full storage: nothing to keep.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function SaveButton({ post, dict }: { post: PostData; dict: Dictionary }) {
  const saved = useSaved();
  const pressed = saved.some((item) => item.id === post.id);
  return (
    <button
      type="button"
      className="action save"
      aria-pressed={pressed}
      aria-label={dict.save}
      title={pressed ? dict.unsave : dict.save}
      onClick={() => {
        const { id, title, short, outlet, sourceUrl, sourcePublishedAt, topics, status } = post;
        writeSaved(
          pressed
            ? saved.filter((item) => item.id !== post.id)
            : [{ id, title, short, outlet, sourceUrl, sourcePublishedAt, topics, status }, ...saved],
        );
      }}
    >
      <Icon name="bookmark" filled={pressed} />
    </button>
  );
}

export function ShareButton({ path, title, dict }: { path: string; title: string; dict: Dictionary }) {
  const [status, setStatus] = useState("");

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus(dict.copied);
      window.setTimeout(() => setStatus(""), 2500);
    } catch {
      window.prompt(dict.copyFallback, url);
    }
  }

  return (
    <>
      <button type="button" className="action" aria-label={dict.share} title={dict.share} onClick={share}>
        <Icon name="share" />
      </button>
      <span className="action-status" role="status">
        {status}
      </span>
    </>
  );
}

export function RelTime({ iso }: { iso: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  return (
    <time dateTime={iso} title={formatAbsolute(iso, "pt-br")}>
      {now === null ? shortDate(iso) : formatAgo(iso, now)}
    </time>
  );
}
