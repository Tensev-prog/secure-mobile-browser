import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { useBrowser } from "@/lib/browser/store";
import { symbolProps } from "@/lib/symbols";
import { useAppColorScheme } from "@/lib/theme";

const NOVA = "#ff9552";

/** Nova's own surface: a strip of night sky that says what has been kept off the person's pages. */
export function ShieldPlate({ onPress }: { onPress?: () => void }) {
  const s = useBrowser();
  const dark = useAppColorScheme() === "dark";
  const on = s.settings.blockAds || s.settings.blockTrackers;
  const total = s.blocked.ads + s.blocked.trackers;
  const what =
    s.settings.blockAds && s.settings.blockTrackers ? "ads and trackers" : s.settings.blockAds ? "ads" : "trackers";

  const body = (
    <View
      className="flex-row items-center gap-inset rounded-card bg-[#0e1630] p-inset dark:bg-card"
      style={
        dark
          ? { borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }
          : { shadowColor: "#0e1630", shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 }
      }
    >
      <SymbolView {...symbolProps(on ? "shield.fill" : "shield")} size={34} tintColor={on ? NOVA : "#b4bad0"} />
      <View className="flex-1">
        {on && total > 0 ? (
          <View className="flex-row items-baseline gap-stack">
            <Text className="text-[34px] font-extrabold text-[#ff9552]" style={{ fontVariant: ["tabular-nums"], lineHeight: 40, letterSpacing: -0.5 }}>
              {total.toLocaleString("en-IN")}
            </Text>
            <Text className="flex-1 text-[15px] font-semibold text-white">blocked</Text>
          </View>
        ) : (
          <Text className="text-[22px] font-extrabold text-white" style={{ letterSpacing: -0.3 }}>
            {on ? "Shield is on" : "Shield is off"}
          </Text>
        )}
        <Text className="text-[13px] text-[#b4bad0]">
          {on ? `Stopping ${what} on every page` : "Ads and trackers are allowed"}
        </Text>
      </View>
      {onPress ? <SymbolView {...symbolProps("chevron.right")} size={18} tintColor="#b4bad0" /> : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Shield settings" onPress={onPress} className="active:opacity-90">
      {body}
    </Pressable>
  );
}
