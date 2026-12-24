import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import type { AddonId } from "./addons";
import {
  type ClosedTab,
  closeAllKeepingPrivate,
  liveGroups,
  rememberClosed,
  type TabGroup,
  type TranslateTo,
} from "./tabs";
import { resolveInput, type SearchEngine } from "./url";

export type Tab = {
  id: string;
  url: string | null;
  title: string;
  private: boolean;
  /** Bumped when the person asks for an address, so the page view loads it. */
  loadSeq: number;
  /** Ads and trackers stopped on the page now showing. */
  blocked: number;
  /** The tab group this tab sits in, if any. */
  groupId?: string;
};
export type Bookmark = { url: string; title: string };
export type Visit = { id: string; url: string; title: string; at: number };
export type Settings = {
  searchEngine: SearchEngine;
  blockAds: boolean;
  blockTrackers: boolean;
  desktopSite: boolean;
  translateTo: TranslateTo;
};

export type BrowserState = {
  tabs: Tab[];
  activeId: string;
  bookmarks: Bookmark[];
  history: Visit[];
  settings: Settings;
  addons: Partial<Record<AddonId, boolean>>;
  blocked: { ads: number; trackers: number };
  groups: TabGroup[];
  /** Tabs closed lately, newest first, so they can be opened again. Private tabs never appear. */
  closed: ClosedTab[];
};

const KEY = "nova.browser.v1";
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const blankTab = (isPrivate = false): Tab => ({ id: newId(), url: null, title: "", private: isPrivate, loadSeq: 0, blocked: 0 });

const firstTab = blankTab();
let state: BrowserState = {
  tabs: [firstTab],
  activeId: firstTab.id,
  bookmarks: [
    { url: "https://www.google.com", title: "Google" },
    { url: "https://m.youtube.com", title: "YouTube" },
    { url: "https://en.m.wikipedia.org", title: "Wikipedia" },
    { url: "https://www.amazon.in", title: "Amazon" },
    { url: "https://www.flipkart.com", title: "Flipkart" },
    { url: "https://www.cricbuzz.com", title: "Cricbuzz" },
    { url: "https://www.ndtv.com", title: "NDTV" },
  ],
  history: [],
  settings: { searchEngine: "google", blockAds: true, blockTrackers: true, desktopSite: false, translateTo: "hi" },
  addons: { cookies: true },
  blocked: { ads: 0, trackers: 0 },
  groups: [],
  closed: [],
};

const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function set(next: Partial<BrowserState>) {
  state = { ...state, ...next };
  for (const l of listeners) l();
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    // Private tabs are never written to the phone.
    const tabs = state.tabs.filter((t) => !t.private).map((t) => ({ ...t, blocked: 0 }));
    const activeId = tabs.some((t) => t.id === state.activeId) ? state.activeId : tabs[0]?.id;
    const groups = liveGroups(state.groups, tabs);
    AsyncStorage.setItem(KEY, JSON.stringify({ ...state, tabs, activeId, groups })).catch(() => {});
  }, 300);
}

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<BrowserState>;
    const tabs = saved.tabs?.length ? saved.tabs : state.tabs;
    state = {
      ...state,
      ...saved,
      tabs,
      activeId: tabs.some((t) => t.id === saved.activeId) ? (saved.activeId as string) : tabs[0].id,
      settings: { ...state.settings, ...saved.settings },
      groups: saved.groups ?? [],
      closed: saved.closed ?? [],
    };
    for (const l of listeners) l();
  })
  .catch(() => {});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useBrowser(): BrowserState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export function activeTab(s: BrowserState): Tab {
  return s.tabs.find((t) => t.id === s.activeId) ?? s.tabs[0];
}

const patchTab = (id: string, patch: Partial<Tab>) =>
  set({ tabs: state.tabs.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

export const browser = {
  /** Opens what was typed in the current tab; false when there was nothing to open. */
  open(input: string): boolean {
    const url = resolveInput(input, state.settings.searchEngine);
    if (!url) return false;
    const tab = activeTab(state);
    patchTab(tab.id, { url, title: "", loadSeq: tab.loadSeq + 1, blocked: 0 });
    return true;
  },
  home() {
    patchTab(state.activeId, { url: null, title: "", blocked: 0 });
  },
  newTab(isPrivate = false) {
    const tab = blankTab(isPrivate);
    set({ tabs: [...state.tabs, tab], activeId: tab.id });
  },
  select(id: string) {
    set({ activeId: id });
  },
  closeTab(id: string) {
    browser.closeTabs([id]);
  },
  closeTabs(ids: string[]) {
    const gone = state.tabs.filter((t) => ids.includes(t.id));
    if (!gone.length) return;
    let tabs = state.tabs.filter((t) => !ids.includes(t.id));
    if (!tabs.length) tabs = [blankTab()];
    const activeId = tabs.some((t) => t.id === state.activeId) ? state.activeId : tabs[tabs.length - 1].id;
    set({ tabs, activeId, groups: liveGroups(state.groups, tabs), closed: rememberClosed(state.closed, gone) });
  },
  /** Closes every tab except private ones. */
  closeAll() {
    browser.closeTabs(state.tabs.filter((t) => !closeAllKeepingPrivate(state.tabs).includes(t)).map((t) => t.id));
  },
  /** Puts tabs back as they were before a close, for Undo. */
  restoreTabs(tabs: Tab[], activeId: string, groups: TabGroup[] = state.groups, closed: ClosedTab[] = state.closed) {
    set({ tabs, activeId, groups, closed });
  },
  /** Opens a lately closed tab again in a new tab. */
  reopen(closedId: string) {
    const c = state.closed.find((x) => x.id === closedId);
    if (!c) return;
    const tab = { ...blankTab(), url: c.url, title: c.title, loadSeq: 1 };
    set({ tabs: [...state.tabs, tab], activeId: tab.id, closed: state.closed.filter((x) => x.id !== closedId) });
  },
  /** Makes a group and puts the tab in it. */
  addGroup(name: string, color: string, tabId: string) {
    const group: TabGroup = { id: newId(), name: name.trim() || "Group", color };
    const tabs = state.tabs.map((t) => (t.id === tabId ? { ...t, groupId: group.id } : t));
    set({ tabs, groups: [...liveGroups(state.groups, tabs), group] });
  },
  /** Moves a tab into a group, or out of every group. */
  setGroup(tabId: string, groupId: string | undefined) {
    const tabs = state.tabs.map((t) => (t.id === tabId ? { ...t, groupId } : t));
    set({ tabs, groups: liveGroups(state.groups, tabs) });
  },
  /** Keeps the tabs open and drops the group around them. */
  ungroup(groupId: string) {
    set({
      tabs: state.tabs.map((t) => (t.groupId === groupId ? { ...t, groupId: undefined } : t)),
      groups: state.groups.filter((g) => g.id !== groupId),
    });
  },
  /** History and the list of lately closed tabs. */
  clearData() {
    set({ history: [], closed: [] });
  },
  restoreData(history: Visit[], closed: ClosedTab[]) {
    set({ history, closed });
  },
  /** The page in a tab moved to another address or got its title. */
  pageChanged(id: string, url: string, title: string) {
    const tab = state.tabs.find((t) => t.id === id);
    if (!tab || !/^https?:/i.test(url)) return;
    const moved = tab.url !== url;
    const name = title && !/^https?:/i.test(title) ? title : moved ? "" : tab.title;
    const tabs = state.tabs.map((t) => (t.id === id ? { ...t, url, title: name, blocked: moved ? 0 : t.blocked } : t));
    let history = state.history;
    if (!tab.private) {
      if (history[0]?.url === url) {
        if (name && history[0].title !== name) history = [{ ...history[0], title: name }, ...history.slice(1)];
      } else {
        history = [{ id: newId(), url, title: name, at: Date.now() }, ...history].slice(0, 500);
      }
    }
    set({ tabs, history });
  },
  addBlocked(id: string, ads: number, trackers: number) {
    if (!ads && !trackers) return;
    set({
      tabs: state.tabs.map((t) => (t.id === id ? { ...t, blocked: t.blocked + ads + trackers } : t)),
      blocked: { ads: state.blocked.ads + ads, trackers: state.blocked.trackers + trackers },
    });
  },
  isBookmarked(url: string | null): boolean {
    return !!url && state.bookmarks.some((b) => b.url === url);
  },
  addBookmark(b: Bookmark, index = state.bookmarks.length) {
    if (state.bookmarks.some((x) => x.url === b.url)) return;
    const next = [...state.bookmarks];
    next.splice(index, 0, b);
    set({ bookmarks: next });
  },
  removeBookmark(url: string): number {
    const index = state.bookmarks.findIndex((b) => b.url === url);
    if (index >= 0) set({ bookmarks: state.bookmarks.filter((b) => b.url !== url) });
    return index;
  },
  removeVisit(id: string) {
    set({ history: state.history.filter((v) => v.id !== id) });
  },
  setHistory(history: Visit[]) {
    set({ history });
  },
  setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    set({ settings: { ...state.settings, [key]: value } });
  },
  setAddon(id: AddonId, on: boolean) {
    set({ addons: { ...state.addons, [id]: on } });
  },
};
