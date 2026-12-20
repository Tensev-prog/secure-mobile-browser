import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton } from "@/components/browser/Row";
import { SiteMark } from "@/components/browser/SiteMark";
import { HeaderActions } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { browser, type Tab, useBrowser } from "@/lib/browser/store";
import { hostOf } from "@/lib/browser/url";
import { useColumns } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";

export default function TabsScreen() {
  const s = useBrowser();
  const router = useRouter();
  const toast = useToast();
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const { columns } = useColumns(160);

  const close = (tab: Tab) => {
    const before = { tabs: s.tabs, activeId: s.activeId };
    browser.closeTab(tab.id);
    toast.show({
      message: "Tab closed",
      // A private tab is gone for good: bringing it back would keep what it promised to forget.
      action: tab.private ? undefined : { label: "Undo", onPress: () => browser.restoreTabs(before.tabs, before.activeId) },
    });
  };

  return (
    <>
      <HeaderActions
        actions={[
          { icon: "eye.slash", label: "New private tab", onPress: () => { browser.newTab(true); router.back(); } },
          { icon: "plus", label: "New tab", onPress: () => { browser.newTab(false); router.back(); } },
        ]}
      />
      <FlatList
        key={columns}
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        data={s.tabs}
        keyExtractor={(t) => t.id}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: 12 } : undefined}
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: insets.bottom + 32 }}
        renderItem={({ item }) => {
          const active = item.id === s.activeId;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.private ? "Private tab, " : ""}${item.title || hostOf(item.url) || "New tab"}`}
              accessibilityState={{ selected: active }}
              onPress={() => { browser.select(item.id); router.back(); }}
              className={`min-h-[132px] flex-1 justify-between rounded-card p-item active:opacity-80 ${item.private ? "bg-[#0e1630] dark:bg-[#1c233b]" : "bg-card"}`}
              style={{
                borderWidth: active ? 2 : 1,
                borderColor: active ? c.primary : dark ? "rgba(255,255,255,0.1)" : "rgba(14,22,48,0.07)",
              }}
            >
              <View className="flex-row items-start justify-between">
                {item.private ? (
                  <View className="h-[36px] w-[36px] items-center justify-center">
                    <SymbolView {...symbolProps("eye.slash.fill")} size={24} tintColor="#ff9552" />
                  </View>
                ) : item.url ? (
                  <SiteMark url={item.url} size={36} />
                ) : (
                  <View className="h-[36px] w-[36px] items-center justify-center rounded-control bg-secondary">
                    <SymbolView {...symbolProps("plus")} size={20} tintColor={c.mutedForeground} />
                  </View>
                )}
                <View className="-mr-stack -mt-stack">
                  <IconButton
                    icon="xmark"
                    label="Close tab"
                    size={16}
                    tint={item.private ? "#b4bad0" : c.mutedForeground}
                    onPress={() => close(item)}
                  />
                </View>
              </View>
              <View>
                <Text className={`text-[15px] font-semibold ${item.private ? "text-white" : ""}`} numberOfLines={2}>
                  {item.title || hostOf(item.url) || (item.private ? "Private tab" : "New tab")}
                </Text>
                {item.url ? (
                  <Text className={`text-[13px] ${item.private ? "text-[#b4bad0]" : "text-muted-foreground"}`} numberOfLines={1}>
                    {hostOf(item.url)}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        }}
      />
    </>
  );
}
