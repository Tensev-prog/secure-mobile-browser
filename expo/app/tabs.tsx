import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton } from "@/components/browser/Row";
import { SiteIcon } from "@/components/browser/SiteIcon";
import { SwipeAway } from "@/components/browser/SwipeAway";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { browser, type Tab, useBrowser } from "@/lib/browser/store";
import { closeAllKeepingPrivate, searchTabs, type TabGroup } from "@/lib/browser/tabs";
import { hostOf } from "@/lib/browser/url";
import { tick } from "@/lib/haptics";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const GAP = 12;
const MARGIN = 16;
const nameOf = (t: Tab) => t.title || hostOf(t.url) || (t.private ? "Private tab" : "New tab");

export default function TabsScreen() {
  const s = useBrowser();
  const router = useRouter();
  const toast = useToast();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 4 : width >= 520 ? 3 : 2;
  const cardWidth = Math.floor((width - MARGIN * 2 - GAP * (columns - 1)) / columns);

  const [view, setView] = useState<"tabs" | "groups">("tabs");
  const [query, setQuery] = useState("");
  const [groupId, setGroupId] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);

  const group = s.groups.find((g) => g.id === groupId) ?? null;
  const shown = searchTabs(group ? s.tabs.filter((t) => t.groupId === group.id) : s.tabs, query);
  const closable = s.tabs.length - closeAllKeepingPrivate(s.tabs).length;

  const close = (tabs: Tab[], message: string) => {
    if (!tabs.length) return;
    const before = { tabs: s.tabs, activeId: s.activeId, groups: s.groups, closed: s.closed };
    browser.closeTabs(tabs.map((t) => t.id));
    toast.show({
      message,
      // A private tab is gone for good: bringing it back would keep what it promised to forget.
      action: tabs.some((t) => t.private)
        ? undefined
        : { label: "Undo", onPress: () => browser.restoreTabs(before.tabs, before.activeId, before.groups, before.closed) },
    });
  };

  const segment = (value: "tabs" | "groups", label: string, body: React.ReactNode) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: view === value }}
      onPress={() => {
        tick();
        setView(value);
      }}
      className={`min-h-[44px] min-w-[48px] items-center justify-center rounded-[14px] ${view === value ? "bg-card" : ""}`}
    >
      {body}
    </Pressable>
  );

  const header = (
    <View style={{ paddingTop: insets.top }} className="bg-background">
      <View className="flex-row items-center justify-between px-[16px] py-inline">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New tab"
          onPress={() => {
            tick();
            browser.newTab(false);
            router.back();
          }}
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] bg-primary active:opacity-80"
        >
          <SymbolView {...symbolProps("plus")} size={24} tintColor={c.primaryForeground} />
        </Pressable>
        <View className="flex-row gap-[2px] rounded-[16px] bg-secondary p-[2px]">
          {segment(
            "tabs",
            `Tabs, ${s.tabs.length} open`,
            <View className="h-[22px] min-w-[22px] items-center justify-center rounded-[6px] border-[1.75px] border-foreground px-[3px]">
              <Text className="text-[11px] font-bold" style={{ lineHeight: 14, fontVariant: ["tabular-nums"] }}>
                {s.tabs.length > 99 ? "99" : s.tabs.length}
              </Text>
            </View>,
          )}
          {segment("groups", "Tab groups", <SymbolView {...symbolProps("square.grid.2x2")} size={22} tintColor={c.foreground} />)}
        </View>
        <IconButton icon="ellipsis" android="more_vert" label="More" onPress={() => setMenu((m) => !m)} />
      </View>
      <View className="px-[16px] pb-stack">
        <View className="min-h-[48px] flex-row items-center gap-stack rounded-[24px] bg-secondary px-inset">
          <SymbolView {...symbolProps("magnifyingglass")} size={20} tintColor={c.mutedForeground} />
          <TextInput
            accessibilityLabel="Search your tabs"
            value={query}
            onChangeText={(t) => {
              setQuery(t);
              if (t) setView("tabs");
            }}
            placeholder="Search your tabs"
            placeholderTextColor={c.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={{ flex: 1, minWidth: 0, minHeight: 44, fontSize: 17, color: c.foreground, paddingVertical: 0 }}
          />
          {query ? (
            <IconButton icon="xmark.circle.fill" label="Clear search" size={18} tint={c.mutedForeground} onPress={() => setQuery("")} />
          ) : null}
        </View>
        {group && view === "tabs" ? (
          <View className="mt-stack flex-row">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Showing ${group.name}. Show all tabs`}
              onPress={() => setGroupId(null)}
              className="min-h-[44px] flex-row items-center gap-stack rounded-[22px] bg-card px-inset active:opacity-70"
            >
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: group.color }} />
              <Text className="text-[15px] font-semibold">{group.name}</Text>
              <SymbolView {...symbolProps("xmark")} size={16} tintColor={c.mutedForeground} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );

  const card = (item: Tab) => {
    const active = item.id === s.activeId;
    const g = s.groups.find((x) => x.id === item.groupId);
    const name = nameOf(item);
    return (
      <SwipeAway width={cardWidth} onDismiss={() => close([item], `Closed ${name}`)}>
        {(tap) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.private ? "Private tab, " : ""}${name}`}
          accessibilityHint="Slide left or right to close"
          accessibilityState={{ selected: active }}
          onPress={tap(() => {
            browser.select(item.id);
            router.back();
          })}
          onLongPress={item.private ? undefined : tap(() => router.push({ pathname: "/group", params: { tab: item.id } }))}
          className={`overflow-hidden rounded-[18px] active:opacity-80 ${item.private ? "bg-[#202124] dark:bg-[#2a2b2f]" : "bg-secondary"}`}
          style={{ borderWidth: 2, borderColor: active ? c.primary : "transparent" }}
        >
          <View className="flex-row items-center pl-stack">
            {item.private ? (
              <SymbolView {...symbolProps("eye.slash.fill")} size={18} tintColor="#e8eaed" />
            ) : g ? (
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: g.color }} />
            ) : (
              <SymbolView {...symbolProps("globe")} size={18} tintColor={c.mutedForeground} />
            )}
            <Text className={`ml-stack flex-1 text-[15px] font-semibold ${item.private ? "text-white" : ""}`} numberOfLines={1}>
              {name}
            </Text>
            <IconButton
              icon="xmark"
              label={`Close ${name}`}
              size={18}
              tint={item.private ? "#e8eaed" : c.foreground}
              onPress={() => close([item], `Closed ${name}`)}
            />
          </View>
          <View
            // In Quick view a picture under the finger would start a browser drag and cancel the slide.
            style={{ pointerEvents: "none" }}
            className={`mx-[4px] mb-[4px] min-h-[150px] items-center justify-center gap-stack rounded-[14px] px-stack ${item.private ? "bg-[#2d2e32] dark:bg-[#1f2023]" : "bg-card"}`}
          >
            {item.url ? (
              <>
                <SiteIcon url={item.url} size={56} />
                <Text className={`text-[13px] ${item.private ? "text-[#bdc1c6]" : "text-muted-foreground"}`} numberOfLines={1}>
                  {hostOf(item.url)}
                </Text>
              </>
            ) : (
              <Text className={`text-[13px] ${item.private ? "text-[#bdc1c6]" : "text-muted-foreground"}`}>
                {item.private ? "Nothing is saved" : "Home"}
              </Text>
            )}
          </View>
        </Pressable>
        )}
      </SwipeAway>
    );
  };

  const groupRow = (g: TabGroup) => {
    const tabs = s.tabs.filter((t) => t.groupId === g.id);
    const count = `${tabs.length} ${tabs.length === 1 ? "tab" : "tabs"}`;
    return (
      <View className="mb-[2px] flex-row items-center rounded-[18px] bg-secondary">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${g.name}, ${count}`}
          onPress={() => {
            setGroupId(g.id);
            setView("tabs");
          }}
          className="min-h-[88px] flex-1 flex-row items-center gap-item p-stack active:opacity-70"
        >
          <View className="h-[72px] w-[72px] flex-row flex-wrap content-center items-center justify-center gap-[4px] rounded-[14px] bg-card">
            {tabs.slice(0, tabs.length > 4 ? 3 : 4).map((t) =>
              t.url ? (
                <SiteIcon key={t.id} url={t.url} size={28} />
              ) : (
                <View key={t.id} className="h-[28px] w-[28px] rounded-full bg-secondary" />
              ),
            )}
            {tabs.length > 4 ? (
              <View className="h-[28px] w-[28px] items-center justify-center">
                <Text className="text-[12px] text-muted-foreground">+{tabs.length - 3}</Text>
              </View>
            ) : null}
          </View>
          <View className="flex-1">
            <View className="flex-row items-center gap-stack">
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: g.color }} />
              <Text className="flex-1 text-[17px]" numberOfLines={1}>
                {g.name}
              </Text>
            </View>
            <Text className="text-[14px] text-muted-foreground">{count}</Text>
          </View>
        </Pressable>
        <IconButton
          icon="rectangle.stack"
          android="folder_off"
          label={`Ungroup ${g.name}`}
          size={20}
          tint={c.mutedForeground}
          onPress={() => {
            const before = { tabs: s.tabs, activeId: s.activeId, groups: s.groups, closed: s.closed };
            browser.ungroup(g.id);
            toast.show({
              message: `Ungrouped ${g.name}`,
              action: { label: "Undo", onPress: () => browser.restoreTabs(before.tabs, before.activeId, before.groups, before.closed) },
            });
          }}
        />
        <IconButton icon="xmark" label={`Close ${g.name} and its tabs`} size={18} onPress={() => close(tabs, `Closed ${g.name}`)} />
      </View>
    );
  };

  const active = s.tabs.find((t) => t.id === s.activeId);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {header}
      {view === "tabs" ? (
        <FlatList
          key={`tabs-${columns}`}
          data={shown}
          keyExtractor={(t) => t.id}
          numColumns={columns}
          keyboardShouldPersistTaps="handled"
          columnWrapperStyle={{ gap: GAP }}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: MARGIN, paddingTop: 4, gap: GAP, paddingBottom: insets.bottom + 96 }}
          renderItem={({ item }) => card(item)}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center gap-stack px-margin">
              <Text className="text-center text-[17px] font-semibold">No tabs match “{query.trim()}”</Text>
              <Button variant="tinted" onPress={() => setQuery("")}>
                Clear search
              </Button>
            </View>
          }
        />
      ) : (
        <FlatList
          key="groups"
          data={s.groups}
          keyExtractor={(g) => g.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: MARGIN, paddingTop: 4, paddingBottom: insets.bottom + 96 }}
          renderItem={({ item }) => groupRow(item)}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center gap-stack px-margin">
              <Text className="text-center text-[17px] font-semibold">No tab groups yet</Text>
              <Text className="text-center text-[15px] text-muted-foreground">
                Keep related tabs together. Press and hold a tab to add it to a group.
              </Text>
              {active && !active.private ? (
                <Button className="mt-stack" onPress={() => router.push({ pathname: "/group", params: { tab: active.id } })}>
                  Group the open tab
                </Button>
              ) : null}
            </View>
          }
        />
      )}
      {menu ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            onPress={() => setMenu(false)}
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          />
          <View
            className="absolute right-[12px] min-w-[220px] overflow-hidden rounded-[16px] border-hairline border-border bg-card py-[4px] shadow-lg"
            style={{ top: insets.top + 52 }}
          >
            {[
              { label: "New tab", run: () => { browser.newTab(false); router.back(); } },
              { label: "New private tab", run: () => { browser.newTab(true); router.back(); } },
              ...(closable
                ? [{ label: "Close all tabs", run: () => close(s.tabs.filter((t) => !t.private), closable === 1 ? "Closed 1 tab" : `Closed ${closable} tabs`) }]
                : []),
            ].map((a) => (
              <Pressable
                key={a.label}
                accessibilityRole="button"
                accessibilityLabel={a.label}
                onPress={() => {
                  setMenu(false);
                  a.run();
                }}
                className="min-h-[48px] justify-center px-inset active:bg-secondary"
              >
                <Text className="text-[17px]">{a.label}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </KeyboardAvoidingView>
  );
}
