import { describe, expect, test } from "bun:test";

import { classifyHost, shouldBlock } from "./blocker";
import { buildPageScript } from "./inject";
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
