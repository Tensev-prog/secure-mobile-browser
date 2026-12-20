import { SymbolView } from "expo-symbols";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Toggle } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { addons } from "@/lib/browser/addons";
import { browser, useBrowser } from "@/lib/browser/store";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export default function AddonsScreen() {
  const s = useBrowser();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, { paddingBottom: insets.bottom + 32 }]}
    >
      <Text className="px-margin pb-item pt-item text-[15px] text-muted-foreground">
        Switch one on and the page you have open reloads with it.
      </Text>
      {addons.map((a, i) => {
        const on = !!s.addons[a.id];
        return (
          <View key={a.id} className="flex-row items-center gap-item px-margin">
            <View className="h-[40px] w-[40px] items-center justify-center rounded-control bg-secondary">
              <SymbolView {...symbolProps(a.icon, { android: a.android })} size={22} tintColor={on ? c.primary : c.foreground} />
            </View>
            <View className={`min-h-[72px] flex-1 justify-center py-stack ${i === addons.length - 1 ? "" : "border-b-hairline border-border"}`}>
              <Toggle
                label={a.name}
                detail={a.does}
                value={on}
                onChange={(v) => {
                  tick();
                  browser.setAddon(a.id, v);
                }}
              />
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
