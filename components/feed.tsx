"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatDay } from "@/lib/dates.js";
import { fill } from "@/lib/fill.js";
import { sectionPath } from "@/lib/routes.js";
import {
  SUBTOPICS,
  TOPICS,
  filtersToQuery,
  isDefaultEdition,
  parseFilters,
  presentStories,
} from "@/lib/search.js";
import type { Dictionary, Locale } from "@/lib/dictionary";
import { Icon } from "@/components/icons";
import { markRead, readIds, type PostData } from "@/components/actions";
import { Post } from "@/components/post";

export type Section = "brazil" | "alagoas" | "world";
export const SECTION_ORDER: Section[] = ["brazil", "alagoas", "world"];

type Filters = {
  q: string;
  topics: string[];
  subtopics: string[];
  countries: string[];
};

type StoryCard = PostData & {
  description: string;
  subtopics: string[];
  countries: string[];
  featured: { until: string; rank: number } | null;
};

const UNREAD_KEY = "newshell:unread-only";
const emptyFilters: Filters = { q: "", topics: [], subtopics: [], countries: [] };

function toggle(current: string[], value: string, order: readonly string[]) {
  const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
  return order.filter((item) => next.includes(item));
}

export function Feed({
  locale,
  section,
  stories,
  dict,
  builtAt,
  about,
}: {
  locale: Locale;
  section: Section;
  stories: StoryCard[];
  dict: Dictionary;
  builtAt: string;
  about: ReactNode;
}) {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [draft, setDraft] = useState<Filters>(emptyFilters);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);

  function write(next: Filters) {
    const query = filtersToQuery(section === "world" ? next : { ...next, countries: [] });
    const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event("app-url"));
  }

  function update(next: Filters) {
    setFilters(next);
    write(next);
  }

  useEffect(() => {
    const read = () => parseFilters(new URLSearchParams(window.location.search)) as Filters;
    const apply = () => {
      const next = read();
      setFilters(next);
      if (section !== "world" && next.countries.length > 0) write(next);
    };
    apply();
    window.addEventListener("popstate", apply);
    return () => window.removeEventListener("popstate", apply);
  }, [section]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Read state as it was when the edition opened: posts read now stay put until the next visit.
  const [readAtLoad, setReadAtLoad] = useState<Set<string> | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  useEffect(() => {
    setReadAtLoad(new Set(Object.keys(readIds())));
    setUnreadOnly(localStorage.getItem(UNREAD_KEY) === "1");
  }, []);

  function chooseUnread(next: boolean) {
    setUnreadOnly(next);
    try {
      localStorage.setItem(UNREAD_KEY, next ? "1" : "0");
    } catch {
      // Private mode: the choice lasts for this visit.
    }
  }

  // A post is read once 60% of it (or 60% of the screen) has shown for its dwell time
  // while the tab is visible. Scrolling past sooner cancels the timer.
  useEffect(() => {
    const timers = new Map<Element, number>();
    const posts = [...document.querySelectorAll<HTMLElement>(".col-main .post[data-id]")];
    const stop = (el: Element) => {
      window.clearTimeout(timers.get(el));
      timers.delete(el);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const screen = entry.rootBounds?.height ?? window.innerHeight;
          const seen = entry.intersectionRatio >= 0.6 || entry.intersectionRect.height >= screen * 0.6;
          if (!seen || document.hidden) {
            stop(el);
          } else if (!timers.has(el)) {
            timers.set(
              el,
              window.setTimeout(() => {
                markRead(el.dataset.id!);
                observer.unobserve(el);
                timers.delete(el);
              }, Number(el.dataset.dwell)),
            );
          }
        }
      },
      { threshold: [0, 0.6, 1] },
    );
    posts.forEach((el) => observer.observe(el));
    const onVisibility = () => {
      timers.forEach((_, el) => stop(el));
      if (!document.hidden) {
        // Observing again replays the current visibility, which restarts the timers.
        posts.forEach((el) => {
          observer.unobserve(el);
          observer.observe(el);
        });
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [filters, unreadOnly, readAtLoad, section]);

  const filtered = !isDefaultEdition(section === "world" ? filters : { ...filters, countries: [] });
  const edition = presentStories(stories, section, filters, builtAt);
  const isRead = (id: string) => readAtLoad?.has(id) ?? false;
  const unreadCount = edition.filter((item) => !isRead(item.story.id)).length;
  const items = unreadOnly ? edition.filter((item) => !isRead(item.story.id)) : edition;
  const countLabel = items.length === 1 ? dict.oneStory : fill(dict.storyCount, { count: items.length });
  const newest = items.map((item) => item.story.sourcePublishedAt).sort().at(-1);
  const countries = [...new Set(stories.flatMap((story) => story.countries))].sort((a, b) => {
    if (a === "INT") return 1;
    if (b === "INT") return -1;
    return a.localeCompare(b);
  });

  function hrefFor(target: Section) {
    const next = target === "world" ? filters : { ...filters, countries: [] };
    const query = filtersToQuery(next);
    return `${sectionPath(locale, target)}${query ? `?${query}` : ""}`;
  }

  function chip(label: string, onRemove: () => void) {
    return (
      <li key={label}>
        <button type="button" className="chip" onClick={onRemove} aria-label={fill(dict.removeFilter, { label })}>
          {label} <span aria-hidden="true">×</span>
        </button>
      </li>
    );
  }

  const chips = [
    filters.q.trim()
      ? chip(fill(dict.chipQuery, { label: filters.q.trim() }), () => update({ ...filters, q: "" }))
      : null,
    ...filters.subtopics.map((topic) =>
      chip(fill(dict.chipSubtopic, { label: dict.subtopics[topic as keyof typeof dict.subtopics] }), () =>
        update({ ...filters, subtopics: filters.subtopics.filter((item) => item !== topic) }),
      ),
    ),
    ...(section === "world"
      ? filters.countries.map((country) =>
          chip(
            fill(dict.chipCountry, {
              label: dict.countries[country as keyof typeof dict.countries] || country,
            }),
            () => update({ ...filters, countries: filters.countries.filter((item) => item !== country) }),
          ),
        )
      : []),
  ];

  return (
    <>
      <header className="col-head">
        <h1 className="visually-hidden">{dict.sections[section]}</h1>
        <nav className="tabs" aria-label={dict.sections[section]}>
          {SECTION_ORDER.map((item) => (
            <Link key={item} className="tab" href={hrefFor(item)} aria-current={item === section ? "page" : undefined}>
              <span>{dict.sections[item]}</span>
            </Link>
          ))}
        </nav>
      </header>
      <aside className="side" aria-label={dict.searchLabel}>
        <form role="search" className="search" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="search" className="visually-hidden">
            {dict.searchLabel}
          </label>
          <Icon name="search" />
          <input
            id="search"
            type="search"
            value={filters.q}
            placeholder={dict.searchPlaceholder}
            onChange={(event) => {
              const next = { ...filters, q: event.target.value };
              setFilters(next);
              window.clearTimeout(timer.current);
              timer.current = window.setTimeout(() => write(next), 200);
            }}
          />
        </form>
        <section className="card topics" aria-labelledby="topics-label">
          <h2 id="topics-label">{dict.topicsLabel}</h2>
          <div className="chips">
            {TOPICS.map((topic) => {
              const pressed = filters.topics.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  className="chip"
                  aria-pressed={pressed}
                  onClick={() => update({ ...filters, topics: toggle(filters.topics, topic, TOPICS) })}
                >
                  {dict.topics[topic as keyof typeof dict.topics]}
                </button>
              );
            })}
            <button
              ref={filterButtonRef}
              type="button"
              className="chip"
              aria-haspopup="dialog"
              onClick={() => {
                setDraft(filters);
                dialogRef.current?.showModal();
              }}
            >
              <Icon name="sliders" /> {dict.filter}
            </button>
          </div>
          {chips.some(Boolean) ? (
            <>
              <h3 className="visually-hidden">{dict.activeFilters}</h3>
              <ul className="chips active">
                {chips}
                <li>
                  <button type="button" className="link-button" onClick={() => update(emptyFilters)}>
                    {dict.clear}
                  </button>
                </li>
              </ul>
            </>
          ) : null}
        </section>
        {about}
      </aside>
      <main id="content" className="col-main">
        <div className="edition-bar">
          <p className="edition-line">
            {!filtered && newest ? <strong>{fill(dict.edition, { date: formatDay(newest) })}</strong> : null}
            <span aria-live="polite">{countLabel}</span>
          </p>
          <div className="read-toggle" role="radiogroup" aria-label={dict.readFilter}>
            <button type="button" role="radio" aria-checked={!unreadOnly} onClick={() => chooseUnread(false)}>
              {dict.allStories}
            </button>
            <button type="button" role="radio" aria-checked={unreadOnly} onClick={() => chooseUnread(true)}>
              {dict.unread}
              {readAtLoad ? <span className="count">{unreadCount}</span> : null}
            </button>
          </div>
        </div>
        {items.map((item) => (
          <Post
            key={item.story.id}
            post={item.story as StoryCard}
            dict={dict}
            locale={locale}
            highlight={item.highlight}
            read={isRead(item.story.id)}
          />
        ))}
        {filtered && items.length === 0 ? (
          <div className="endcap">
            <p>{dict.noResults}</p>
            <button type="button" className="pill" onClick={() => update(emptyFilters)}>
              {dict.clear}
            </button>
          </div>
        ) : filtered ? (
          <div className="endcap">
            <p>{dict.endOfResults}</p>
            <button type="button" className="pill" onClick={() => update(emptyFilters)}>
              {dict.clear}
            </button>
          </div>
        ) : (
          <div className="endcap">
            <Icon name="check" />
            <h2>{dict.caughtUp}</h2>
            <p>{dict.caughtUpText}</p>
          </div>
        )}
      </main>
      <dialog
        ref={dialogRef}
        className="filter-dialog"
        aria-labelledby="filter-title"
        onClose={() => filterButtonRef.current?.focus()}
      >
        <form
          method="dialog"
          onSubmit={(event) => {
            event.preventDefault();
            update({ ...filters, subtopics: draft.subtopics, countries: draft.countries });
            dialogRef.current?.close();
          }}
        >
          <h2 id="filter-title">{dict.filterTitle}</h2>
          {section === "world" ? (
            <fieldset>
              <legend>{dict.countriesLabel}</legend>
              {countries.map((country) => (
                <label key={country}>
                  <input
                    type="checkbox"
                    checked={draft.countries.includes(country)}
                    onChange={() =>
                      setDraft({ ...draft, countries: toggle(draft.countries, country, countries) })
                    }
                  />
                  {dict.countries[country as keyof typeof dict.countries] || country}
                </label>
              ))}
            </fieldset>
          ) : null}
          <fieldset>
            <legend>{dict.subtopicsLabel}</legend>
            {SUBTOPICS.map((topic) => (
              <label key={topic}>
                <input
                  type="checkbox"
                  checked={draft.subtopics.includes(topic)}
                  onChange={() => setDraft({ ...draft, subtopics: toggle(draft.subtopics, topic, SUBTOPICS) })}
                />
                {dict.subtopics[topic as keyof typeof dict.subtopics]}
              </label>
            ))}
          </fieldset>
          <div className="dialog-actions">
            <button type="button" className="pill" onClick={() => dialogRef.current?.close()}>
              {dict.close}
            </button>
            <button type="submit" className="pill primary">
              {dict.apply}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
