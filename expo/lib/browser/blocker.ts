export type BlockKind = "ad" | "tracker";

// Hosts that only serve advertising. A match covers the host and every subdomain of it.
export const adHosts = [
  "doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.com", "googletagservices.com",
  "adnxs.com", "taboola.com", "outbrain.com", "criteo.com", "criteo.net", "pubmatic.com", "rubiconproject.com",
  "openx.net", "amazon-adsystem.com", "adsrvr.org", "moatads.com", "media.net", "smartadserver.com", "popads.net",
  "propellerads.com", "adcolony.com", "applovin.com", "unityads.unity3d.com", "inmobi.com", "mgid.com",
  "revcontent.com", "zedo.com", "adform.net", "casalemedia.com", "bidswitch.net", "yieldmo.com", "teads.tv",
  "sharethrough.com", "33across.com", "advertising.com", "ads.yahoo.com", "adsafeprotected.com", "exoclick.com",
  "juicyads.com", "popcash.net", "onclickads.net", "ads.pubmatic.com", "adroll.com", "lijit.com", "indexww.com",
];

// Hosts that only follow people across sites.
export const trackerHosts = [
  "google-analytics.com", "googletagmanager.com", "scorecardresearch.com", "static.hotjar.com", "script.hotjar.com",
  "api.mixpanel.com", "cdn.mxpnl.com", "cdn.segment.com", "api.segment.io", "connect.facebook.net",
  "quantserve.com", "static.chartbeat.com", "ping.chartbeat.net", "nr-data.net", "js-agent.newrelic.com",
  "edge.fullstory.com", "clarity.ms", "api.amplitude.com", "cdn.amplitude.com", "app.link", "appsflyer.com",
  "script.crazyegg.com", "cdn.mouseflow.com", "cdn.optimizely.com", "demdex.net", "omtrdc.net", "krxd.net",
  "bluekai.com", "rlcdn.com", "tapad.com", "agkn.com", "doubleverify.com", "sb.scorecardresearch.com",
  "analytics.tiktok.com", "bat.bing.com", "px.ads.linkedin.com", "analytics.twitter.com",
];

function matches(host: string, list: readonly string[]): boolean {
  return list.some((h) => host === h || host.endsWith(`.${h}`));
}

/** What a host is blocked as, or null when it is allowed. Ads win over trackers. */
export function classifyHost(host: string): BlockKind | null {
  const h = host.toLowerCase().replace(/\.$/, "");
  if (matches(h, adHosts)) return "ad";
  if (matches(h, trackerHosts)) return "tracker";
  return null;
}

/** Whether a request to this address is stopped, given which blockers are switched on. */
export function shouldBlock(url: string, on: { ads: boolean; trackers: boolean }): BlockKind | null {
  const m = /^https?:\/\/([^/?#:]+)/i.exec(url);
  if (!m) return null;
  const kind = classifyHost(m[1]);
  if (kind === "ad") return on.ads ? "ad" : null;
  if (kind === "tracker") return on.trackers ? "tracker" : null;
  return null;
}
