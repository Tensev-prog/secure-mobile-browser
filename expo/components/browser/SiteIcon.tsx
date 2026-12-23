import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

import { hostOf } from "@/lib/browser/url";

import { SiteMark } from "./SiteMark";

/** A saved site's own icon in a round well; the lettered mark stands in until it arrives or when the site has none. */
export function SiteIcon({ url, size = 52 }: { url: string; size?: number }) {
  const host = hostOf(url).replace(/^((m|en|mobile|amp)\.)+/, "");
  const [state, setState] = useState<"wait" | "ok" | "none">("wait");
  const inner = Math.round(size * 0.54);
  return (
    <View
      className="items-center justify-center border-hairline border-border bg-card"
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      {state !== "ok" ? <SiteMark url={url} size={inner} /> : null}
      {host && state !== "none" ? (
        <Image
          source={{ uri: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128` }}
          style={{ width: inner, height: inner, borderRadius: 6, position: state === "ok" ? "relative" : "absolute", opacity: state === "ok" ? 1 : 0 }}
          contentFit="contain"
          accessibilityLabel=""
          onLoad={() => setState("ok")}
          onError={() => setState("none")}
        />
      ) : null}
    </View>
  );
}
