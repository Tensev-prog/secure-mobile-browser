export type PageState = { url: string; title: string; canGoBack: boolean; canGoForward: boolean; loading: boolean };

export type PageHandle = { goBack(): void; goForward(): void; reload(): void; stop(): void };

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
};
