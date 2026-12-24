import { describe, expect, test } from "bun:test";

import { classifyHost, shouldBlock } from "./blocker";
import { buildPageScript } from "./inject";
import { feedText, parseFeed, sized } from "./news";
import { findScript } from "./find";
import type { Tab } from "./store";
import { closeAllKeepingPrivate, liveGroups, rememberClosed, searchTabs, translateUrl } from "./tabs";
import { hostOf, resolveInput } from "./url";

describe("address bar", () => {
  test("a web address opens securely", () => {
    expect(resolveInput("wikipedia.org")).toBe("https://wikipedia.org");
    expect(resolveInput("http://example.com/a")).toBe("https://example.com/a");
    expect(resolveInput("  https://x.com/y ")).toBe("https://x.com/y");
  });
  test("anything else is searched with the chosen search engine", () => {
    expect(resolveInput("ipl score today")).toBe("https://www.google.com/search?q=ipl%20score%20today");
    expect(resolveInput("weather", "duckduckgo")).toBe("https://duckduckgo.com/?q=weather");
    expect(resolveInput("   ")).toBeNull();
  });
  test("host drops www", () => {
    expect(hostOf("https://www.Flipkart.com/x?y")).toBe("flipkart.com");
  });
});

describe("blocker", () => {
  test("ad and tracker hosts and their subdomains are recognised", () => {
    expect(classifyHost("ad.doubleclick.net")).toBe("ad");
    expect(classifyHost("www.google-analytics.com")).toBe("tracker");
    expect(classifyHost("wikipedia.org")).toBeNull();
    expect(classifyHost("notdoubleclick.net")).toBeNull();
  });
  test("a switched-off blocker lets its hosts through", () => {
    const url = "https://pagead2.googlesyndication.com/x.js";
    expect(shouldBlock(url, { ads: true, trackers: true })).toBe("ad");
    expect(shouldBlock(url, { ads: false, trackers: true })).toBeNull();
    expect(shouldBlock("https://www.googletagmanager.com/gtm.js", { ads: true, trackers: false })).toBeNull();
  });
  test("the page script is valid and carries only what is switched on", () => {
    const off = buildPageScript({ ads: false, trackers: false, addons: {} });
    expect(off).not.toContain("doubleclick.net");
    const on = buildPageScript({ ads: true, trackers: true, addons: { dark: true } });
    expect(on).toContain("doubleclick.net");
    expect(on).toContain("invert(1)");
    expect(() => new Function(on)).not.toThrow();
  });
});

describe("news feed", () => {
  const xml = `<rss><channel><title>Feed</title>
    <item><title><![CDATA[India win &amp; level the series]]></title><link>https://example.com/a?x=1&#038;y=2</link>
      <pubDate>Sun, 20 Dec 2026 08:59:07 +0000</pubDate><media:thumbnail url="http://img.example.com/a.jpg" /></item>
    <item><title>Bad link</title><link>javascript:alert(1)</link></item>
    <item><title></title><link>https://example.com/untitled</link></item>
    <item><title>No picture, no date</title><link>http://example.com/b</link></item>
    <item><title>Repeat</title><link>https://example.com/b</link></item>
  </channel></rss>`;

  test("stories carry a clean headline, a secure address, a picture and a time", () => {
    const stories = parseFeed(xml);
    expect(stories.map((s) => s.title)).toEqual(["India win & level the series", "No picture, no date"]);
    expect(stories[0].url).toBe("https://example.com/a?x=1&y=2");
    expect(stories[0].image).toBe("https://img.example.com/a.jpg");
    expect(stories[0].at).toBe(Date.UTC(2026, 11, 20, 8, 59, 7));
    expect(stories[1]).toMatchObject({ url: "https://example.com/b", image: null, at: null });
  });

  test("no more stories than asked for", () => {
    expect(parseFeed(xml, 1)).toHaveLength(1);
  });

  test("markup and entities in a headline become plain text", () => {
    expect(feedText("<b>‘Quote’</b> &#8211; 5&nbsp;&lt; 6 &#x939;")).toBe("‘Quote’ – 5 < 6 ह");
  });

  test("only a publisher that can resize gets a width", () => {
    expect(sized("https://images.indianexpress.com/2026/12/a.jpg", 640)).toBe("https://images.indianexpress.com/2026/12/a.jpg?w=640");
    expect(sized("https://ichef.bbci.co.uk/a.jpg", 640)).toBe("https://ichef.bbci.co.uk/a.jpg");
  });
});

const tab = (id: string, over: Partial<Tab> = {}): Tab => ({
  id,
  url: `https://${id}.com`,
  title: id,
  private: false,
  loadSeq: 0,
  blocked: 0,
  ...over,
});

describe("tabs", () => {
  test("close all leaves private tabs open", () => {
    const tabs = [tab("a"), tab("secret", { private: true }), tab("b")];
    expect(closeAllKeepingPrivate(tabs).map((t) => t.id)).toEqual(["secret"]);
  });
  test("a closed private tab is never remembered", () => {
    const closed = rememberClosed([], [tab("a"), tab("secret", { private: true }), tab("blank", { url: null })], 5);
    expect(closed.map((c) => c.url)).toEqual(["https://a.com"]);
  });
  test("recent tabs list the newest first, each address once", () => {
    const first = rememberClosed([], [tab("a")], 1);
    const second = rememberClosed(first, [tab("b")], 2);
    expect(rememberClosed(second, [tab("a")], 3).map((c) => c.url)).toEqual(["https://a.com", "https://b.com"]);
  });
  test("searching tabs matches the title or the address", () => {
    const tabs = [tab("flipkart", { title: "Online Shopping" }), tab("cricbuzz", { title: "Live scores" })];
    expect(searchTabs(tabs, "shop").map((t) => t.id)).toEqual(["flipkart"]);
    expect(searchTabs(tabs, "CRIC").map((t) => t.id)).toEqual(["cricbuzz"]);
    expect(searchTabs(tabs, "  ")).toHaveLength(2);
  });
  test("a group with no tabs left goes away", () => {
    const groups = [{ id: "g1", name: "Work", color: "#1a73e8" }, { id: "g2", name: "Old", color: "#d93025" }];
    expect(liveGroups(groups, [tab("a", { groupId: "g1" })]).map((g) => g.id)).toEqual(["g1"]);
  });
  test("translate keeps the whole page address", () => {
    expect(translateUrl("https://a.com/x?y=1", "hi")).toBe(
      "https://translate.google.com/translate?sl=auto&tl=hi&u=https%3A%2F%2Fa.com%2Fx%3Fy%3D1",
    );
  });
  test("find in page cannot be broken out of by what is typed", () => {
    expect(findScript('");alert(1);//')).toContain(JSON.stringify('");alert(1);//'));
  });
});
