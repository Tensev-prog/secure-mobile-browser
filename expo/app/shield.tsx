import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ShieldPlate } from "@/components/browser/ShieldPlate";
import { Toggle } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { browser, useBrowser } from "@/lib/browser/store";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";

const stopped = (n: number) => (n === 1 ? "1 stopped so far" : `${n.toLocaleString("en-IN")} stopped so far`);

export default function ShieldScreen() {
  const s = useBrowser();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, { paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32 }]}
    >
      <ShieldPlate />
      <View className="mt-group">
        <View className="min-h-[64px] justify-center border-b-hairline border-border py-stack">
          <Toggle
            label="Block ads"
            detail={stopped(s.blocked.ads)}
            value={s.settings.blockAds}
            onChange={(v) => { tick(); browser.setSetting("blockAds", v); }}
          />
        </View>
        <View className="min-h-[64px] justify-center py-stack">
          <Toggle
            label="Block trackers"
            detail={stopped(s.blocked.trackers)}
            value={s.settings.blockTrackers}
            onChange={(v) => { tick(); browser.setSetting("blockTrackers", v); }}
          />
        </View>
      </View>
      <Text className="mt-group text-[13px] text-muted-foreground" style={{ lineHeight: 18 }}>
        Nova stops pages from loading known ad and tracking services, and always opens sites over a secure connection.
        Some ads built into a site itself can still appear.
      </Text>
    </ScrollView>
  );
}
