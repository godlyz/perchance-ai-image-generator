"use client";

// The site's own header and footer. The kit draws the bar and the drawer; the
// look comes from the recipe's tokens. Every page the site publishes is
// reachable from one of the two.
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import { AccountArea } from "@/components/AccountArea";
import type { SiteConfig } from "@/lib/site-config";

export type SiteChromeProps = {
  config: SiteConfig;
  /** Optional: the page's path. The current path is read from the router too. */
  currentPath?: string;
};

function samePath(a: string, b: string) {
  const norm = (p: string) => ("/" + (p || "/").replace(/^\/+|\/+$/g, "")).replace(/\/$/, "") || "/";
  return norm(a) === norm(b);
}

/** The nav links of one row: the config's links, then pages it does not list yet. */
function navLinks(config: SiteConfig) {
  const links = [...(config.nav ?? [])];
  for (const route of config.routes ?? []) {
    const path = (route.canonical ?? route.path).replace(/\/$/, "") || "/";
    if (route.coverageMode === "redirect") continue;
    if (links.some((l) => samePath(l.href, path))) continue;
    if (links.length >= 4) break;
    const name = path.slice(1).replace(/-/g, " ");
    links.push({ label: name.charAt(0).toUpperCase() + name.slice(1), href: route.path });
  }
  return links;
}

export function SiteHeader({ config, currentPath }: SiteChromeProps) {
  const pathname = usePathname();
  const active = currentPath ?? pathname ?? "";
  const linkItems = navLinks(config);
  return (
    <Header
      className="pc-header"
      menuLabel={t(config).menuLabel}
      brand={<Brand name={config.brandName} logo={config.brandLogo ? <img src={config.brandLogo} alt="" width="28" height="28" /> : undefined} />}
      links={
        <nav className="ss-header-nav" aria-label="Site">
          {linkItems.map((link) => (
            <a key={link.href} href={link.href} aria-current={samePath(active, link.href) ? "page" : undefined}>{link.label}</a>
          ))}
        </nav>
      }
      actions={
        <>
          {config.runtimeRequirements?.requiresAuth ? <AccountArea /> : null}
        </>
      }
    />
  );
}

/** Every group the footer lists, with any published page a group omits added to the last one. */
function footerGroups(config: SiteConfig) {
  const groups = (config.footerGroups ?? []).map((g) => ({ title: g.title, links: [...(g.links ?? [])] }));
  if (!groups.length) groups.push({ title: "Pages", links: [] });
  const listed = new Set(groups.flatMap((g) => g.links.map((l) => l.href.replace(/\/$/, "") || "/")));
  for (const route of config.routes ?? []) {
    const path = (route.canonical ?? route.path).replace(/\/$/, "") || "/";
    if (route.coverageMode === "redirect" || listed.has(path)) continue;
    const name = path === "/" ? "Home" : path.slice(1).replace(/-/g, " ");
    groups[groups.length - 1].links.push({ label: name.charAt(0).toUpperCase() + name.slice(1), href: route.path });
    listed.add(path);
  }
  return groups;
}

function t(config: SiteConfig): { menuLabel: string } {
  return { menuLabel: "Menu" };
}

export function SiteFooter({ config }: SiteChromeProps) {
  return (
    <Footer className="pc-footer" smallprint={<small className="pc-smallprint">{config.footerNote ? <span>{config.footerNote} </span> : null}{config.publicSalesAllowed ? null : <span>Made with <a href="https://shipsite.ai">ShipSite</a>.</span>}</small>}>
      <div className="ss-footer-columns pc-footer-columns">
        {footerGroups(config).map((group) => (
          <div className="pc-footer-group" key={group.title}>
            <p className="pc-footer-title">{group.title}</p>
            <ul>
              {group.links.map((link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}
            </ul>
          </div>
        ))}
      </div>
    </Footer>
  );
}

/** The page's shell: skip link, header, one main, footer. */
export function PageShell({ config, currentPath, children }: SiteChromeProps & { children: ReactNode }) {
  const preview = process.env.NEXT_PUBLIC_BUILD_ENV === "preview";
  return (
    <>
      {preview ? <meta name="robots" content="noindex, nofollow" /> : null}
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} currentPath={currentPath} />
      <main id="main">{children}</main>
      <SiteFooter config={config} />
    </>
  );
}
