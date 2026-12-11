import Link from "next/link";
import type { ReactNode } from "react";
import { savedPath, sectionPath } from "@/lib/routes.js";
import type { Dictionary, Locale } from "@/lib/dictionary";
import { Icon, type IconName } from "@/components/icons";

type Current = "brazil" | "alagoas" | "world" | "saved";

export function Shell({
  locale,
  dict,
  current,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  current: Current;
  children: ReactNode;
}) {
  const items: [Current, string, string, IconName][] = [
    ["brazil", sectionPath(locale, "brazil"), dict.sections.brazil, "home"],
    ["alagoas", sectionPath(locale, "alagoas"), dict.sections.alagoas, "pin"],
    ["world", sectionPath(locale, "world"), dict.sections.world, "globe"],
    ["saved", savedPath(locale), dict.saved, "bookmark"],
  ];
  return (
    <>
      <a className="skip" href="#content">
        {dict.skip}
      </a>
      <div className="app">
        <div className="rail">
          <Link className="brand" href={sectionPath(locale, "brazil")}>
            <span className="brand-mark" aria-hidden="true">
              N
            </span>
            <span className="brand-name">{dict.siteName}</span>
          </Link>
          <nav className="nav" aria-label={dict.mainNav}>
            <ul>
              {items.map(([key, href, label, icon]) => (
                <li key={key}>
                  <Link className="nav-item" href={href} aria-current={key === current ? "page" : undefined}>
                    <Icon name={icon} filled={key === current && icon !== "globe" && icon !== "pin"} />
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {children}
      </div>
    </>
  );
}

export function About({ dict, children }: { dict: Dictionary; children?: ReactNode }) {
  return (
    <section className="card about">
      <h2>{dict.about}</h2>
      <p>{dict.siteDescription}</p>
      <p className="muted">{dict.orderedBy}</p>
      <p className="muted">{dict.readHint}</p>
      {children}
    </section>
  );
}
