export type SearchEngine = "google" | "duckduckgo" | "bing" | "brave";

export const searchEngines: { id: SearchEngine; name: string; url: string }[] = [
  { id: "google", name: "Google", url: "https://www.google.com/search?q=" },
  { id: "duckduckgo", name: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  { id: "bing", name: "Bing", url: "https://www.bing.com/search?q=" },
  { id: "brave", name: "Brave Search", url: "https://search.brave.com/search?q=" },
];

const hostLike = /^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?([/?#].*)?$/i;
const ipLike = /^(\d{1,3}\.){3}\d{1,3}(:\d+)?([/?#].*)?$/;

/** Turns what a person typed into a page address: a web address is opened securely, anything else is searched. */
export function resolveInput(input: string, engine: SearchEngine = "google"): string | null {
  const text = input.trim();
  if (!text) return null;
  if (/^https:\/\//i.test(text)) return text;
  // Plain http is always upgraded to a secure connection.
  if (/^http:\/\//i.test(text)) return `https://${text.slice(7)}`;
  if (!/\s/.test(text) && (hostLike.test(text) || ipLike.test(text) || /^localhost(:\d+)?(\/.*)?$/i.test(text))) {
    return `https://${text}`;
  }
  const base = (searchEngines.find((e) => e.id === engine) ?? searchEngines[0]).url;
  return base + encodeURIComponent(text);
}

/** The host of an address without "www.", or an empty string when it has none. */
export function hostOf(url: string | null | undefined): string {
  if (!url) return "";
  const m = /^[a-z][a-z0-9+.-]*:\/\/([^/?#:]+)/i.exec(url);
  return m ? m[1].toLowerCase().replace(/^www\./, "") : "";
}

/** "5 min ago", "3 h ago", "2 d ago". */
export function ago(at: number, now: number = Date.now()): string {
  const min = Math.max(0, Math.round((now - at) / 60000));
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}
