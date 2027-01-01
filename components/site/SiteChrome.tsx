"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/site-config";

type ChromeProps = { config: SiteConfig; currentPath?: string };

function isActive(pathname: string, href: string) {
  const a = pathname.replace(/\/$/, "") || "/";
  const b = href.replace(/\/$/, "") || "/";
  return a === b;
}

export function Brand({ config }: { config: SiteConfig }) {
  return (
    <Link href="/" className="ss-brand" aria-label={config.brandName}>
      {config.brandLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="brand-logo" src={config.brandLogo} alt="" width="28" height="28" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/brand/logo.svg" alt="" width="28" height="28" />
      )}
      <span className="ss-brand-name">{config.brandName}</span>
    </Link>
  );
}

export function SiteHeader({ config, currentPath }: ChromeProps) {
  const pathname = currentPath ?? usePathname() ?? "/";
  const home = pathname.replace(/\/$/, "") || "/";
  // The brand mark already opens the home page; a second link to it would repeat an action on the row.
  const links: { label: string; href: string }[] = [
    ...config.nav.filter((item) => item.href !== "/"),
    { label: "Contact", href: "/contact/" },
  ];
  // The phone drawer is rendered only on the client, so the exported page carries one entry per destination.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <header className="ss-site-header">
      <div className="ss-header-row">
        <Brand config={config} />
        <nav className="ss-nav-row" aria-label="Main">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="ss-nav-link"
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <details className="ss-menu">
          <summary aria-label="Menu">Menu</summary>
          <div className="ss-menu-drawer">
            {mounted && home !== "/" ? <Link href="/" className="ss-menu-link">{config.brandName}</Link> : null}
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="ss-menu-link"
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <footer className="ss-site-footer">
      <div className="ss-footer-inner">
        <div className="ss-footer-brand">
          <Brand config={config} />
          {config.footerNote ? <p className="ss-footer-note">{config.footerNote}</p> : null}
        </div>
        {(config.footerGroups ?? []).map((group) => (
          <nav className="ss-footer-group" key={group.title} aria-label={group.title}>
            <p className="ss-footer-title">{group.title}</p>
            <ul>
              {group.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}

export function SiteChrome({ config, currentPath, children }: ChromeProps & { children: ReactNode }) {
  return (
    <>
      <a className="ss-skip" href="#main">
        Skip to content
      </a>
      <SiteHeader config={config} currentPath={currentPath} />
      {children}
      <SiteFooter config={config} />
    </>
  );
}
