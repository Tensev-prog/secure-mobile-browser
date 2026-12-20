import { Text, View } from "react-native";

import { hostOf } from "@/lib/browser/url";
import { radius } from "@/lib/theme";

// One lightness and chroma, five hues: a site's tile is told apart by hue and its letter.
const hues = ["#3d6cb4", "#b0553c", "#3a8a66", "#7859ad", "#a06f2e"] as const;

export function SiteMark({ url, size = 40 }: { url: string; size?: number }) {
  // The site's own name leads, not "m." or a language prefix.
  const host = hostOf(url).replace(/^((m|en|mobile|amp)\.)+/, "") || "?";
  let sum = 0;
  for (let i = 0; i < host.length; i++) sum += host.charCodeAt(i);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.min(radius.control, size / 3.2),
        backgroundColor: hues[sum % hues.length],
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: "#ffffff", fontSize: size * 0.45, fontWeight: "800", lineHeight: size * 0.6 }}>
        {host[0].toUpperCase()}
      </Text>
    </View>
  );
}
