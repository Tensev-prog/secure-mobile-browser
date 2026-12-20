import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PageView } from "@/components/browser/PageView";
import type { PageHandle, PageState } from "@/components/browser/PageView.shared";
import { IconButton, Row } from "@/components/browser/Row";
import { ShieldPlate } from "@/components/browser/ShieldPlate";
import { SiteMark } from "@/components/browser/SiteMark";
import { Text } from "@/components/ui/Text";
import { buildPageScript } from "@/lib/browser/inject";
import { activeTab, browser, useBrowser } from "@/lib/browser/store";
import { ago, hostOf } from "@/lib/browser/url";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export default function BrowserScreen() {
  const s = useBrowser();
  const tab = activeTab(s);
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const page = useRef<PageHandle>(null);
  const input = useRef<TextInputInstance>(null);

  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [nav, setNav] = useState<Pick<PageState, "canGoBack" | "canGoForward" | "loading">>({
    canGoBack: false,
    canGoForward: false,
    loading: false,
  });
  const [progress, setProgress] = useState(0);

  // A different tab starts with its own page state.
  useEffect(() => {
    setNav({ canGoBack: false, canGoForward: false, loading: false });
    setProgress(0);
    setEditing(false);
  }, [tab.id]);

  const script = useMemo(
    () => buildPageScript({ ads: s.settings.blockAds, trackers: s.settings.blockTrackers, addons: s.addons }),
    [s.settings.blockAds, s.settings.blockTrackers, s.addons],
  );
  // Changing a blocker, an add-on or the desktop setting reloads the page with it applied.
  const pageKey = `${tab.id}:${s.settings.desktopSite}:${script.length}:${JSON.stringify(s.addons)}`;

  const submit = () => {
    if (browser.open(text)) tick();
    input.current?.blur();
    Keyboard.dismiss();
  };

  const shieldOn = s.settings.blockAds || s.settings.blockTrackers;
  const showing = editing ? text : tab.url ? hostOf(tab.url) : "";

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={{ flex: 1, paddingTop: tab.url ? insets.top : 0 }}>
        {tab.url ? (
          <PageView
            key={pageKey}
            ref={page}
            url={tab.url}
            loadSeq={tab.loadSeq}
            isPrivate={tab.private}
            desktop={s.settings.desktopSite}
            blockAds={s.settings.blockAds}
            blockTrackers={s.settings.blockTrackers}
            script={script}
            onState={(st) => {
              setNav({ canGoBack: st.canGoBack, canGoForward: st.canGoForward, loading: st.loading });
              browser.pageChanged(tab.id, st.url, st.title);
            }}
            onProgress={setProgress}
            onBlocked={(ads, trackers) => browser.addBlocked(tab.id, ads, trackers)}
          />
        ) : (
          <NewTab isPrivate={tab.private} topInset={insets.top} onOpen={(url) => browser.open(url)} />
        )}
      </View>

      <View
        className="bg-background"
        style={{
          paddingBottom: editing ? 8 : Math.max(insets.bottom, 8),
          shadowColor: c.foreground,
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -3 },
          elevation: 12,
        }}
      >
        <View className="h-[2px]">
          {tab.url && nav.loading ? (
            <View className="h-[2px] bg-primary" style={{ width: `${Math.max(8, Math.round(progress * 100))}%` }} />
          ) : null}
        </View>

        <View className="flex-row items-center gap-stack px-item pt-stack">
          <View className="min-h-[48px] flex-1 flex-row items-center rounded-card bg-secondary pl-inline pr-inline">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tab.blocked ? `Shield, ${tab.blocked} blocked on this page` : "Shield"}
              onPress={() => router.push("/shield")}
              className="min-h-[44px] min-w-[44px] flex-row items-center justify-center gap-inline rounded-control px-stack active:bg-muted"
            >
              <SymbolView
                {...symbolProps(tab.private ? "eye.slash.fill" : shieldOn ? "shield.fill" : "shield")}
                size={20}
                tintColor={shieldOn && !tab.private ? c.primary : c.mutedForeground}
              />
              {tab.blocked > 0 && !editing ? (
                <Text className="text-[13px] font-bold text-primary" style={{ fontVariant: ["tabular-nums"] }}>
                  {tab.blocked}
                </Text>
              ) : null}
            </Pressable>
            <TextInput
              ref={input}
              accessibilityLabel="Search or type a web address"
              value={showing}
              onChangeText={setText}
              onFocus={() => {
                setText(tab.url ?? "");
                setEditing(true);
              }}
              onBlur={() => setEditing(false)}
              onSubmitEditing={submit}
              placeholder={tab.private ? "Search privately" : "Search or type a web address"}
              placeholderTextColor={c.mutedForeground}
              selectTextOnFocus
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="web-search"
              returnKeyType="go"
              inputMode="url"
              textContentType="URL"
              style={{ flex: 1, minHeight: 44, fontSize: 17, color: c.foreground, paddingVertical: 0 }}
            />
            {editing ? (
              text ? <IconButton icon="xmark.circle.fill" label="Clear" size={18} tint={c.mutedForeground} onPress={() => setText("")} /> : null
            ) : tab.url ? (
              nav.loading ? (
                <IconButton icon="xmark" label="Stop loading" size={18} onPress={() => page.current?.stop()} />
              ) : (
                <IconButton icon="arrow.clockwise" label="Reload" size={18} onPress={() => page.current?.reload()} />
              )
            ) : null}
          </View>
          {editing ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                input.current?.blur();
                Keyboard.dismiss();
              }}
              className="min-h-[44px] justify-center px-stack active:opacity-60"
            >
              <Text className="text-[17px] text-primary">Cancel</Text>
            </Pressable>
          ) : null}
        </View>

        {editing ? null : (
          <View className="flex-row items-center justify-between px-item pt-inline">
            <IconButton icon="chevron.left" label="Back" disabled={!tab.url} onPress={() => (nav.canGoBack ? page.current?.goBack() : browser.home())} />
            <IconButton icon="chevron.right" label="Forward" disabled={!nav.canGoForward} onPress={() => page.current?.goForward()} />
            <IconButton icon="plus" label="New tab" size={24} onPress={() => { tick(); browser.newTab(tab.private); }} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Tabs, ${s.tabs.length} open`}
              onPress={() => router.push("/tabs")}
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control active:bg-secondary"
            >
              <View className="h-[24px] min-w-[24px] items-center justify-center rounded-[7px] border-[1.75px] border-foreground px-[3px]">
                <Text className="text-[12px] font-bold" style={{ lineHeight: 15, fontVariant: ["tabular-nums"] }}>
                  {s.tabs.length > 99 ? "99" : s.tabs.length}
                </Text>
              </View>
            </Pressable>
            <IconButton icon="ellipsis" label="Menu" onPress={() => router.push("/menu")} />
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function NewTab({ isPrivate, topInset, onOpen }: { isPrivate: boolean; topInset: number; onOpen: (url: string) => void }) {
  const s = useBrowser();
  const router = useRouter();
  const recent = s.history.slice(0, 5);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[readable, { paddingTop: topInset + 48, paddingBottom: 32 }]}
    >
      <View className="flex-row items-center gap-item px-margin">
        <Image
          source={require("../assets/icon.png")}
          style={{ width: 52, height: 52, borderRadius: 14 }}
          contentFit="cover"
          accessibilityLabel=""
        />
        <View className="flex-1">
          <Text className="text-[44px] font-extrabold" style={{ lineHeight: 52, letterSpacing: -1.6 }}>
            Nova
          </Text>
        </View>
      </View>

      {isPrivate ? (
        <View className="mt-group gap-stack px-margin">
          <Text className="text-[22px] font-bold">Private tab</Text>
          <Text className="text-[17px] text-muted-foreground" style={{ lineHeight: 22 }}>
            Pages you open here are not saved to your history, and their cookies are gone when you close the tab.
          </Text>
          <Text className="text-[15px] text-muted-foreground">
            Websites and your internet provider can still see what you visit.
          </Text>
        </View>
      ) : (
        <>
          {s.bookmarks.length ? (
            <FlatList
              horizontal
              data={s.bookmarks}
              keyExtractor={(b) => b.url}
              showsHorizontalScrollIndicator={false}
              className="mt-group"
              contentContainerStyle={{ paddingHorizontal: 12 }}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${item.title}`}
                  onPress={() => onOpen(item.url)}
                  className="w-[76px] items-center gap-stack rounded-control py-stack active:bg-secondary"
                >
                  <SiteMark url={item.url} size={52} />
                  <Text className="text-[13px]" numberOfLines={1}>
                    {item.title}
                  </Text>
                </Pressable>
              )}
            />
          ) : null}

          <View className="mt-group px-margin">
            <ShieldPlate onPress={() => router.push("/shield")} />
          </View>

          {recent.length ? (
            <View className="mt-group">
              <Text className="mb-inline px-margin text-[13px] font-semibold text-muted-foreground">Recently visited</Text>
              {recent.map((v, i) => (
                <Row
                  key={v.id}
                  leading={<SiteMark url={v.url} size={36} />}
                  title={v.title || hostOf(v.url)}
                  detail={hostOf(v.url)}
                  trailing={<Text className="text-[13px] text-muted-foreground">{ago(v.at)}</Text>}
                  onPress={() => onOpen(v.url)}
                  last={i === recent.length - 1}
                />
              ))}
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
