export type PageState = { url: string; title: string; canGoBack: boolean; canGoForward: boolean; loading: boolean };

export type PageHandle = {
  goBack(): void;
  goForward(): void;
  reload(): void;
  stop(): void;
  /** Runs a script in the page now showing. */
  run(js: string): void;
};

export type PageViewProps = {
  /** The address to load; read again only when `loadSeq` changes. */
  url: string;
  loadSeq: number;
  isPrivate: boolean;
  desktop: boolean;
  blockAds: boolean;
  blockTrackers: boolean;
  /** Runs in the page before its own code. */
  script: string;
  onState(state: PageState): void;
  onProgress(progress: number): void;
  onBlocked(ads: number, trackers: number): void;
  /** Find in page reports which match is showing, out of how many. */
  onFind?(index: number, count: number): void;
};

/** The page now showing, so the menu can step back and forward through it. */
export const pageNav: {
  handle: PageHandle | null;
  canGoBack: boolean;
  canGoForward: boolean;
  /** Opens the find-in-page bar on the browser screen. */
  startFind: (() => void) | null;
} = {
  handle: null,
  canGoBack: false,
  canGoForward: false,
  startFind: null,
};
