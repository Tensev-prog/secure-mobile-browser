import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BackHandler,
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
import { type PageHandle, type PageState, pageNav } from "@/components/browser/PageView.shared";
import { IconButton, Row } from "@/components/browser/Row";
import { SiteIcon } from "@/components/browser/SiteIcon";
import { SiteMark } from "@/components/browser/SiteMark";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { buildPageScript } from "@/lib/browser/inject";
import { sized, topics } from "@/lib/browser/news";
import { activeTab, browser, useBrowser } from "@/lib/browser/store";
import { ago, hostOf } from "@/lib/browser/url";
import { useNews } from "@/lib/browser/useNews";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, useThemeColors } from "@/lib/theme";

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
  // Home carries its own search field; the bar's field joins it only while the person types.
  const showField = editing || !!tab.url;

  // The menu steps back and forward through the page now showing.
  useEffect(() => {
    pageNav.handle = tab.url ? page.current : null;
    pageNav.canGoBack = nav.canGoBack;
    pageNav.canGoForward = nav.canGoForward;
  });

  // The phone's back button: leave the field, then go back a page, then to the home screen, then out of the app.
  const hasPage = !!tab.url;
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (editing) {
          input.current?.blur();
          Keyboard.dismiss();
          setEditing(false);
          return true;
        }
        if (!hasPage) return false;
        if (nav.canGoBack) page.current?.goBack();
        else browser.home();
        return true;
      });
      return () => sub.remove();
    }, [editing, hasPage, nav.canGoBack]),
  );

  const tabsButton = (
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
  );
  const newTabButton = (
    <IconButton icon="plus" label="New tab" size={24} onPress={() => { tick(); browser.newTab(tab.private); }} />
  );
  const menuButton = <IconButton icon="ellipsis" android="more_vert" label="Menu" onPress={() => router.push("/menu")} />;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View className="bg-background" style={{ paddingTop: insets.top }}>
        {showField ? (
          <View className="flex-row items-center px-stack py-inline">
            <View className="min-h-[48px] flex-1 flex-row items-center rounded-[24px] bg-secondary pl-inline pr-inline">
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
                autoFocus={!tab.url}
                selectTextOnFocus
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="web-search"
                returnKeyType="go"
                inputMode="url"
                textContentType="URL"
                style={{ flex: 1, minWidth: 0, minHeight: 44, fontSize: 17, color: c.foreground, paddingVertical: 0 }}
              />
              {editing ? (
                text ? <IconButton icon="xmark.circle.fill" label="Clear" size={18} tint={c.mutedForeground} onPress={() => setText("")} /> : null
              ) : nav.loading ? (
                <IconButton icon="xmark" label="Stop loading" size={18} onPress={() => page.current?.stop()} />
              ) : (
                <IconButton icon="arrow.clockwise" label="Reload" size={18} onPress={() => page.current?.reload()} />
              )}
            </View>
            {editing ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  input.current?.blur();
                  Keyboard.dismiss();
                }}
                className="min-h-[44px] justify-center px-item active:opacity-60"
              >
                <Text className="text-[17px] text-primary">Cancel</Text>
              </Pressable>
            ) : (
              <>
                {newTabButton}
                {tabsButton}
                {menuButton}
              </>
            )}
          </View>
        ) : (
          <View className="flex-row items-center px-stack py-inline">
            {newTabButton}
            <View className="flex-1" />
            {tabsButton}
            {menuButton}
          </View>
        )}
        <View className="h-[2px]">
          {tab.url && nav.loading ? (
            <View className="h-[2px] bg-primary" style={{ width: `${Math.max(8, Math.round(progress * 100))}%` }} />
          ) : null}
        </View>
      </View>

      <View style={{ flex: 1, paddingBottom: tab.url ? insets.bottom : 0 }}>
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
          <NewTab
            isPrivate={tab.private}
            bottomInset={insets.bottom}
            onOpen={(url) => browser.open(url)}
            onSearch={() => {
              setText("");
              setEditing(true);
            }}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function NewTab({
  isPrivate,
  bottomInset,
  onOpen,
  onSearch,
}: {
  isPrivate: boolean;
  bottomInset: number;
  onOpen: (url: string) => void;
  onSearch: () => void;
}) {
  const s = useBrowser();
  const router = useRouter();
  const c = useThemeColors();
  const recent = s.history.slice(0, 5);
  const shieldOn = s.settings.blockAds || s.settings.blockTrackers;
  const total = s.blocked.ads + s.blocked.trackers;
  const news = useNews(!isPrivate);
  const source = (topics.find((t) => t.id === news.topic) ?? topics[0]).source;
  const now = Date.now();

  const header = (
    <View>
      <View className="flex-row items-center justify-center gap-item">
        <Image
          source={require("../assets/icon.png")}
          style={{ width: 44, height: 44, borderRadius: 12 }}
          contentFit="cover"
          accessibilityLabel=""
        />
        <Text className="text-[44px] font-extrabold" style={{ lineHeight: 52, letterSpacing: -1.6 }}>
          Nova
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPrivate ? "Search privately" : "Search"}
        onPress={onSearch}
        className="mt-group min-h-[60px] flex-row items-center gap-item rounded-[30px] bg-secondary px-margin active:opacity-70"
      >
        <SymbolView {...symbolProps("magnifyingglass")} size={22} tintColor={c.foreground} />
        <Text className="flex-1 text-[17px] text-muted-foreground" numberOfLines={1}>
          {isPrivate ? "Search privately" : "Search or type a web address"}
        </Text>
      </Pressable>

      {isPrivate ? (
        <View className="mt-item gap-stack rounded-hero bg-card p-margin">
          <View className="flex-row items-center gap-stack">
            <SymbolView {...symbolProps("eye.slash.fill")} size={22} tintColor={c.foreground} />
            <Text className="flex-1 text-[22px] font-bold">Private tab</Text>
          </View>
          <Text className="text-[17px] text-muted-foreground" style={{ lineHeight: 22 }}>
            Pages you open here are not saved to your history, and their cookies are gone when you close the tab.
          </Text>
          <Text className="text-[15px] text-muted-foreground">
            Websites and your internet provider can still see what you visit.
          </Text>
        </View>
      ) : (
        <>
          <View className="mt-stack flex-row gap-stack">
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                tick();
                browser.newTab(true);
              }}
              className="min-h-[48px] flex-1 flex-row items-center justify-center gap-stack rounded-[24px] bg-secondary px-item active:opacity-70"
            >
              <SymbolView {...symbolProps("eye.slash")} size={20} tintColor={c.foreground} />
              <Text className="text-[15px] font-semibold">Private tab</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/library")}
              className="min-h-[48px] flex-1 flex-row items-center justify-center gap-stack rounded-[24px] bg-secondary px-item active:opacity-70"
            >
              <SymbolView {...symbolProps("bookmark")} size={20} tintColor={c.foreground} />
              <Text className="text-[15px] font-semibold">Bookmarks</Text>
            </Pressable>
          </View>

          {s.bookmarks.length ? (
            <View className="mt-item overflow-hidden rounded-hero bg-card py-inset">
              <FlatList
                horizontal
                data={s.bookmarks}
                keyExtractor={(b) => b.url}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 8 }}
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${item.title}`}
                    onPress={() => onOpen(item.url)}
                    className="w-[74px] items-center gap-stack rounded-control py-inline active:opacity-60"
                  >
                    <SiteIcon url={item.url} size={52} />
                    <Text className="px-inline text-[13px] text-muted-foreground" numberOfLines={1}>
                      {item.title}
                    </Text>
                  </Pressable>
                )}
              />
            </View>
          ) : null}

          <View className="mt-item rounded-hero bg-card p-margin">
            <Text className="text-[15px] font-semibold text-muted-foreground">Shield</Text>
            <View className="mt-item flex-row items-center gap-inset">
              <View className="h-[60px] w-[60px] items-center justify-center rounded-[18px] bg-secondary">
                <SymbolView
                  {...symbolProps(shieldOn ? "shield.fill" : "shield")}
                  size={30}
                  tintColor={shieldOn ? c.primary : c.mutedForeground}
                />
              </View>
              <Text className="flex-1 text-[22px]" style={{ lineHeight: 28, fontVariant: ["tabular-nums"] }}>
                {!shieldOn
                  ? "Ads and trackers are allowed"
                  : total > 0
                    ? `Nova blocked ${total.toLocaleString("en-IN")} ${total === 1 ? "ad or tracker" : "ads and trackers"}`
                    : "Nova is blocking ads and trackers"}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/shield")}
              className="mt-item min-h-[44px] items-center justify-center self-end rounded-[22px] bg-primary px-margin active:opacity-80"
            >
              <Text className="text-[15px] font-semibold text-primary-foreground">{shieldOn ? "Review" : "Turn on"}</Text>
            </Pressable>
          </View>

          {recent.length ? (
            <View className="mt-item overflow-hidden rounded-hero bg-card pb-stack pt-margin">
              <Text className="mb-inline px-margin text-[15px] font-semibold text-muted-foreground">Recently visited</Text>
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

          <View className="mt-item rounded-t-hero bg-card pt-margin">
            <View className="flex-row items-baseline gap-item px-margin">
              <Text className="flex-1 text-[15px] font-semibold text-muted-foreground">News</Text>
              <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
                {source}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}
            >
              {topics.map((t) => {
                const picked = t.id === news.topic;
                return (
                  <Pressable
                    key={t.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: picked }}
                    onPress={() => {
                      tick();
                      news.setTopic(t.id);
                    }}
                    className={`min-h-[44px] items-center justify-center rounded-[22px] px-inset active:opacity-70 ${picked ? "bg-foreground" : "bg-secondary"}`}
                  >
                    <Text className={`text-[15px] font-semibold ${picked ? "text-background" : ""}`}>{t.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </>
      )}
    </View>
  );

  const empty = isPrivate ? undefined : news.status === "failed" ? (
    <View className="items-start gap-item rounded-b-hero bg-card px-margin pb-margin pt-stack">
      <Text className="text-[17px]" style={{ lineHeight: 22 }}>
        Couldn’t load the news. Check your connection and try again.
      </Text>
      <Button variant="tinted" onPress={news.retry}>
        Retry
      </Button>
    </View>
  ) : (
    <View className="gap-inset rounded-b-hero bg-card px-inset pb-margin" accessibilityLabel="Loading news">
      <View className="rounded-[18px] bg-muted" style={{ aspectRatio: 16 / 9 }} />
      <View className="h-[20px] w-[85%] rounded-[6px] bg-muted" />
      {[0, 1].map((i) => (
        <View key={i} className="flex-row items-center gap-item">
          <View className="flex-1 gap-stack">
            <View className="h-[16px] rounded-[6px] bg-muted" />
            <View className="h-[16px] w-[60%] rounded-[6px] bg-muted" />
          </View>
          <View className="h-[72px] w-[96px] rounded-control bg-muted" />
        </View>
      ))}
    </View>
  );

  return (
    <FlatList
      data={isPrivate ? [] : news.stories}
      keyExtractor={(story) => story.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[readable, { paddingTop: 16, paddingBottom: bottomInset + 32, paddingHorizontal: 16 }]}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      refreshing={isPrivate ? undefined : news.refreshing}
      onRefresh={isPrivate ? undefined : news.refresh}
      renderItem={({ item, index }) => {
        const last = index === news.stories.length - 1;
        const when = item.at ? ago(item.at, now) : "";
        const edge = { borderWidth: hairline, borderColor: c.border };
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => onOpen(item.url)}
            className={`bg-card px-inset active:opacity-60 ${last ? "rounded-b-hero pb-stack" : ""}`}
          >
            {index === 0 ? (
              <View className="gap-stack pb-inset">
                {item.image ? (
                  <Image
                    source={{ uri: sized(item.image, 800) }}
                    style={[{ width: "100%", aspectRatio: 16 / 9, borderRadius: 18, backgroundColor: c.muted }, edge]}
                    contentFit="cover"
                    transition={150}
                    accessibilityLabel=""
                  />
                ) : null}
                <Text className="text-[22px] font-bold" style={{ lineHeight: 28 }} numberOfLines={4}>
                  {item.title}
                </Text>
                {when ? <Text className="text-[13px] text-muted-foreground">{when}</Text> : null}
              </View>
            ) : (
              <View className="flex-row items-center gap-item border-t-hairline border-border py-item">
                <View className="flex-1 gap-inline">
                  <Text className="text-[17px]" style={{ lineHeight: 22 }} numberOfLines={3}>
                    {item.title}
                  </Text>
                  {when ? <Text className="text-[13px] text-muted-foreground">{when}</Text> : null}
                </View>
                {item.image ? (
                  <Image
                    source={{ uri: sized(item.image, 320) }}
                    style={[{ width: 96, height: 72, borderRadius: 12, backgroundColor: c.muted }, edge]}
                    contentFit="cover"
                    transition={150}
                    accessibilityLabel=""
                  />
                ) : null}
              </View>
            )}
          </Pressable>
        );
      }}
    />
  );
}
