import type { Tab } from "./store";
import { hostOf } from "./url";

export type TabGroup = { id: string; name: string; color: string };
export type ClosedTab = { id: string; url: string; title: string; at: number };

/** The colours a tab group can carry, as people pick them. */
export const groupColors = ["#5f6368", "#1a73e8", "#d93025", "#f29900", "#188038", "#e52592", "#a142f4"];

/** "Close all tabs" leaves private tabs open: they close only one at a time, on purpose. */
export function closeAllKeepingPrivate(tabs: Tab[]): Tab[] {
  return tabs.filter((t) => t.private);
}

/** Adds just-closed tabs to the recent list. A private tab or an empty tab is never remembered. */
export function rememberClosed(closed: ClosedTab[], tabs: Tab[], now: number = Date.now()): ClosedTab[] {
  const added: ClosedTab[] = [];
  for (const t of tabs) {
    if (t.private || !t.url) continue;
    added.unshift({ id: `${t.id}-${now}`, url: t.url, title: t.title, at: now });
  }
  if (!added.length) return closed;
  const urls = new Set(added.map((a) => a.url));
  return [...added, ...closed.filter((c) => !urls.has(c.url))].slice(0, 25);
}

/** Tabs whose title or address holds what was typed. */
export function searchTabs(tabs: Tab[], query: string): Tab[] {
  const q = query.trim().toLowerCase();
  if (!q) return tabs;
  return tabs.filter((t) => `${t.title} ${t.url ?? ""} ${hostOf(t.url)}`.toLowerCase().includes(q));
}

/** Groups that still hold at least one tab. */
export function liveGroups(groups: TabGroup[], tabs: Tab[]): TabGroup[] {
  const used = new Set(tabs.map((t) => t.groupId).filter(Boolean));
  return groups.filter((g) => used.has(g.id));
}

export type TranslateTo = "hi" | "en";
export const translateLanguages: { id: TranslateTo; name: string }[] = [
  { id: "hi", name: "Hindi" },
  { id: "en", name: "English" },
];

/** The address that shows a page translated into the chosen language. */
export function translateUrl(url: string, to: TranslateTo): string {
  return `https://translate.google.com/translate?sl=auto&tl=${to}&u=${encodeURIComponent(url)}`;
}
