import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SavedList } from "@/components/saved-list";
import { About, Shell } from "@/components/shell";
import { loadDictionary } from "@/lib/i18n.js";
import type { Locale } from "@/lib/dictionary";

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ locale: "pt-br" }];
}

export async function generateMetadata(): Promise<Metadata> {
  const dict = loadDictionary("pt-br");
  return { title: `${dict.saved} · ${dict.siteName}`, robots: { index: false, follow: true } };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "pt-br") notFound();
  const dict = loadDictionary(locale);
  return (
    <Shell locale={locale as Locale} dict={dict} current="saved">
      <header className="col-head">
        <h1 className="head-title">{dict.saved}</h1>
      </header>
      <aside className="side">
        <About dict={dict} />
      </aside>
      <main id="content" className="col-main">
        <SavedList locale={locale as Locale} dict={dict} />
      </main>
    </Shell>
  );
}
