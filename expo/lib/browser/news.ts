export type Story = { id: string; title: string; url: string; image: string | null; at: number | null };
export type TopicId = "top" | "india" | "cricket" | "tech" | "entertainment" | "hindi";

const IE = "https://indianexpress.com";
export const topics: { id: TopicId; name: string; source: string; feed: string }[] = [
  { id: "top", name: "Top stories", source: "The Indian Express", feed: `${IE}/feed/` },
  { id: "india", name: "India", source: "The Indian Express", feed: `${IE}/section/india/feed/` },
  { id: "cricket", name: "Cricket", source: "The Indian Express", feed: `${IE}/section/sports/cricket/feed/` },
  { id: "tech", name: "Tech", source: "The Indian Express", feed: `${IE}/section/technology/feed/` },
  { id: "entertainment", name: "Entertainment", source: "The Indian Express", feed: `${IE}/section/entertainment/feed/` },
  { id: "hindi", name: "हिंदी", source: "BBC News हिंदी", feed: "https://feeds.bbci.co.uk/hindi/rss.xml" },
];

const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Plain text from a feed field: CDATA unwrapped, tags dropped, entities decoded. */
export function feedText(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
      if (code[0] !== "#") return named[code.toLowerCase()] ?? whole;
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

const field = (item: string, tag: string) => new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i").exec(item)?.[1] ?? "";

// Only web addresses are kept, always over a secure connection.
function secure(raw: string): string | null {
  const url = feedText(raw);
  if (/^https:\/\/[^\s"'<>]+$/i.test(url)) return url;
  if (/^http:\/\/[^\s"'<>]+$/i.test(url)) return `https://${url.slice(7)}`;
  return null;
}

/** The stories in a news feed, newest first as the feed lists them. A story without a headline or a web address is left out. */
export function parseFeed(xml: string, limit = 20): Story[] {
  const out: Story[] = [];
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  for (const item of items) {
    if (out.length >= limit) break;
    const title = feedText(field(item, "title"));
    const url = secure(field(item, "link"));
    if (!title || !url || out.some((s) => s.url === url)) continue;
    const img = /<(?:media:thumbnail|media:content|enclosure)\b[^>]*\burl=["']([^"']+)["']/i.exec(item)?.[1];
    const at = Date.parse(feedText(field(item, "pubDate")));
    out.push({ id: url, title, url, image: img ? secure(img) : null, at: Number.isNaN(at) ? null : at });
  }
  return out;
}

/** A picture address sized for the phone where the publisher's image server can resize. */
export function sized(image: string, width: number): string {
  return /^https:\/\/images\.indianexpress\.com\/[^?]+$/.test(image) ? `${image}?w=${width}` : image;
}
