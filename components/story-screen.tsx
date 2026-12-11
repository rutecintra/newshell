import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Avatar, PostActions, topicLine } from "@/components/post";
import { About, Shell } from "@/components/shell";
import { Spans, StoryVisual } from "@/components/visuals";
import { editionStories, reportSource, toIndexEntry } from "@/lib/content.js";
import { formatAbsolute } from "@/lib/dates.js";
import { fill } from "@/lib/fill.js";
import { loadDictionary } from "@/lib/i18n.js";
import { isLocale, sectionPath, storyPath } from "@/lib/routes.js";
import type { Locale } from "@/lib/dictionary";

export function storyStaticParams(locale: "pt-br") {
  return editionStories().map((story) => ({ locale, id: story.id }));
}

export async function storyMetadata(locale: string, id: string): Promise<Metadata> {
  if (!isLocale(locale)) return {};
  const story = editionStories().find((item) => item.id === id);
  if (!story) return {};
  const dict = loadDictionary(locale);
  const copy = story.locales[locale];
  const title = `${copy.title} · ${dict.siteName}`;
  return {
    title,
    description: copy.description,
    alternates: {
      canonical: storyPath(locale, id),
      languages: {
        "pt-BR": storyPath("pt-br", id),
      },
    },
    openGraph: {
      title: copy.title,
      description: copy.description,
      url: storyPath(locale, id),
      type: "article",
      locale: "pt_BR",
    },
    robots: story.status === "published" ? { index: true, follow: true } : { index: false, follow: false },
  };
}

const sections = [
  ["what-happened", "whatHappened"],
  ["in-plain-terms", "inPlainTerms"],
  ["who-may-be-affected", "whoMayBeAffected"],
  ["where-things-stand", "whereThingsStand"],
] as const;

type Span = { type: string; text: string; href?: string };

export async function StoryScreen({ locale, id }: { locale: string; id: string }) {
  if (!isLocale(locale)) notFound();
  const story = editionStories().find((item) => item.id === id);
  if (!story) notFound();
  const dict = loadDictionary(locale);
  const home: "brazil" | "world" = story.sections.includes("brazil") ? "brazil" : "world";
  const copy = story.locales[locale];
  const post = toIndexEntry(story, locale);
  const report = reportSource(story);
  const language = dict.languages[report.language as keyof typeof dict.languages] || report.language;
  const back = fill(dict.backTo, { section: dict.sections[home] });

  const FILLER = new Set([
    "O mecanismo é o que o relato acima descreve.",
    "As pessoas afetadas são as que o relato acima nomeia.",
    "O estágio é só o que o relato acima afirma.",
  ]);
  // Each paragraph is one reply; visuals follow their section; corrections and sources close the thread.
  const replies: { key: string; label?: string; body: ReactNode }[] = [];
  for (const [key, label] of sections) {
    // ponytail: older drafts carry "…o relato acima…" filler from draft.py's fallback; it says nothing, so skip it.
    const paragraphs = (copy.blocks[key] ?? []).filter(
      (spans: Span[]) => !FILLER.has(spans.map((span) => span.text).join("")),
    );
    paragraphs.forEach((spans: Span[], index: number) => {
      replies.push({
        key: `${key}-${index}`,
        label: index === 0 ? dict[label] : undefined,
        body: (
          <p className="reply-text">
            <Spans spans={spans} />
          </p>
        ),
      });
    });
    for (const visual of story.visuals.filter((item: { after: string }) => item.after === key)) {
      replies.push({
        key: `visual-${visual.id}`,
        body: (
          <StoryVisual
            visual={visual}
            locale={locale as Locale}
            dict={dict}
            source={story.sources.find((source: { id: string }) => source.id === visual.sourceId)}
          />
        ),
      });
    }
  }
  if (story.corrections.length > 0) {
    replies.push({
      key: "corrections",
      label: dict.corrections,
      body: (
        <ul className="plain-list">
          {story.corrections.map((correction: { at: string; summary: Record<string, string> }) => (
            <li key={correction.at}>
              <time dateTime={correction.at}>{formatAbsolute(correction.at, locale)}</time>{" "}
              {correction.summary[locale]}
            </li>
          ))}
        </ul>
      ),
    });
  }
  replies.push({
    key: "sources",
    label: dict.sourcesHeading,
    body: (
      <>
        <ul className="plain-list sources">
          {story.sources.map((source: { id: string; kind: string; url: string; outlet: string }) => (
            <li key={source.id}>
              <a className="source-link" href={source.url} target="_blank" rel="noopener noreferrer">
                <Icon name="external" />
                <span>
                  {source.kind === "document"
                    ? dict.primaryDocument
                    : source.kind === "dataset"
                      ? dict.dataset
                      : fill(dict.readOn, { outlet: source.outlet })}
                </span>
                <span className="visually-hidden"> ({dict.newTab})</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="muted small">{fill(dict.reportLanguage, { language })}</p>
        <p className="muted small">{fill(dict.explanationUpdated, { date: formatAbsolute(story.updatedAt, locale) })}</p>
      </>
    ),
  });

  return (
    <Shell locale={locale as Locale} dict={dict} current={home}>
      <header className="col-head thread-head">
        <Link className="icon-button" href={sectionPath(locale, home)} aria-label={back} title={back}>
          <Icon name="back" />
        </Link>
        <p className="head-title">{dict.thread}</p>
      </header>
      <aside className="side">
        <About dict={dict} />
      </aside>
      <main id="content" className="col-main">
        <article className="thread">
          {story.status === "sample" ? <p className="banner">{dict.sampleNotice}</p> : null}
          <header className="lead-post">
            <div className="lead-author">
              <Avatar name={post.outlet} />
              <p>
                <strong>{post.outlet}</strong>
                <span className="muted">{topicLine(post.topics, dict)}</span>
              </p>
            </div>
            <h1>{copy.title}</h1>
            <p className="lead-text">{post.short}</p>
            <p className="lead-meta muted">
              <time dateTime={post.sourcePublishedAt}>{formatAbsolute(post.sourcePublishedAt, locale)}</time>
              <span className="tag">
                {dict.stageLabel}: {dict.stages[story.stage as keyof typeof dict.stages]}
              </span>
            </p>
            <PostActions post={post} dict={dict} locale={locale as Locale} />
          </header>
          <ol className="replies">
            {replies.map((reply) => (
              <li key={reply.key} className="reply">
                <Avatar name={dict.siteName} brand />
                <div className="post-body">
                  <p className="post-head">
                    <strong>{dict.siteName}</strong>
                    {reply.label ? <span className="label">{reply.label}</span> : null}
                  </p>
                  {reply.body}
                </div>
              </li>
            ))}
          </ol>
          <p className="thread-end">
            {dict.threadEnd} <Link href={sectionPath(locale, home)}>{back}</Link>
          </p>
        </article>
      </main>
    </Shell>
  );
}
