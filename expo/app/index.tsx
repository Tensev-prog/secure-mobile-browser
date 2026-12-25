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
import { findScript, findStepScript } from "@/lib/browser/find";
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
  const [finding, setFinding] = useState(false);
  const [findText, setFindText] = useState("");
  const [found, setFound] = useState({ index: 0, count: 0 });
  const stopFinding = useCallback(() => {
    page.current?.run(findScript(""));
    setFinding(false);
    setFindText("");
    setFound({ index: 0, count: 0 });
  }, []);

  // A different tab starts with its own page state.
  useEffect(() => {
    setNav({ canGoBack: false, canGoForward: false, loading: false });
    setProgress(0);
    setEditing(false);
    setFinding(false);
    setFindText("");
    setFound({ index: 0, count: 0 });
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
    pageNav.startFind = tab.url ? () => setFinding(true) : null;
  });

  // The phone's back button: leave the field, then go back a page, then to the home screen, then out of the app.
  const hasPage = !!tab.url;
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (finding) {
          stopFinding();
          return true;
        }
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
    }, [editing, finding, stopFinding, hasPage, nav.canGoBack]),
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
  const homeButton = (
    <IconButton
      icon="house"
      label="Home"
      size={24}
      onPress={() => {
        tick();
        browser.home();
      }}
    />
  );
  const findBar = (
    <View className="flex-row items-center px-stack py-inline">
      <View className="min-h-[48px] flex-1 flex-row items-center rounded-[24px] bg-secondary pl-inset pr-item">
        <TextInput
          accessibilityLabel="Find in page"
          value={findText}
          onChangeText={(t) => {
            setFindText(t);
            if (!t.trim()) setFound({ index: 0, count: 0 });
            page.current?.run(findScript(t));
          }}
          onSubmitEditing={() => page.current?.run(findStepScript(1))}
          placeholder="Find in page"
          placeholderTextColor={c.mutedForeground}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          submitBehavior="submit"
          style={{ flex: 1, minWidth: 0, minHeight: 44, fontSize: 17, color: c.foreground, paddingVertical: 0 }}
        />
        {findText.trim() ? (
          <Text className="text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {found.index}/{found.count}
          </Text>
        ) : null}
      </View>
      <IconButton icon="chevron.up" label="Previous match" disabled={found.count < 2} onPress={() => page.current?.run(findStepScript(-1))} />
      <IconButton icon="chevron.down" label="Next match" disabled={found.count < 2} onPress={() => page.current?.run(findStepScript(1))} />
      <IconButton icon="xmark" label="Close find in page" onPress={stopFinding} />
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View className="bg-background" style={{ paddingTop: insets.top }}>
        {finding && tab.url ? (
          findBar
        ) : (
          <View className={`flex-row items-center py-inline ${editing ? "pl-stack" : "px-inline"}`}>
            {editing ? null : homeButton}
            {showField ? (
              <View className="min-h-[48px] flex-1 flex-row items-center rounded-[24px] bg-secondary pl-inline pr-inset">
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
                {editing && text ? (
                  <IconButton icon="xmark.circle.fill" label="Clear" size={18} tint={c.mutedForeground} onPress={() => setText("")} />
                ) : null}
              </View>
            ) : (
              <View className="flex-1" />
            )}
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
            onFind={(index, count) => setFound({ index, count })}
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

  const shortcuts = s.bookmarks.slice(0, 8);

  const header = (
    <View>
      <View className="flex-row items-center justify-center gap-item pt-inset">
        <Image
          source={require("../assets/logo.png")}
          style={{ width: 56, height: 56 }}
          contentFit="contain"
          accessibilityLabel=""
        />
        <Text className="text-[34px] font-bold" style={{ lineHeight: 42, letterSpacing: -0.8 }}>
          Nova
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPrivate ? "Search privately" : "Search"}
        onPress={onSearch}
        className="mt-group min-h-[52px] flex-row items-center gap-item rounded-[26px] border-hairline border-border bg-card px-inset active:opacity-70"
      >
        <SymbolView {...symbolProps("magnifyingglass")} size={20} tintColor={c.mutedForeground} />
        <Text className="flex-1 text-[17px] text-muted-foreground" numberOfLines={1}>
          {isPrivate ? "Search privately" : "Search or type a web address"}
        </Text>
      </Pressable>

      {isPrivate ? (
        <View className="mt-inset gap-stack rounded-card bg-card p-inset">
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
          <View className="mt-item flex-row justify-center gap-stack">
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                tick();
                browser.newTab(true);
              }}
              className="min-h-[44px] flex-row items-center justify-center gap-stack rounded-[22px] border-hairline border-border bg-card px-inset active:opacity-70"
            >
              <SymbolView {...symbolProps("eye.slash")} size={18} tintColor={c.foreground} />
              <Text className="text-[15px] font-medium">Private tab</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/library")}
              className="min-h-[44px] flex-row items-center justify-center gap-stack rounded-[22px] border-hairline border-border bg-card px-inset active:opacity-70"
            >
              <SymbolView {...symbolProps("bookmark")} size={18} tintColor={c.foreground} />
              <Text className="text-[15px] font-medium">Bookmarks</Text>
            </Pressable>
          </View>

          {shortcuts.length ? (
            <View className="mt-group flex-row flex-wrap">
              {shortcuts.map((item) => (
                <Pressable
                  key={item.url}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${item.title}`}
                  onPress={() => onOpen(item.url)}
                  className="items-center gap-stack py-stack active:opacity-60"
                  style={{ width: "25%" }}
                >
                  <SiteIcon url={item.url} size={52} />
                  <Text className="px-inline text-[13px]" numberOfLines={1}>
                    {item.title}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/shield")}
            className="mt-group min-h-[64px] flex-row items-center gap-item rounded-card bg-card px-inset py-item active:opacity-70"
          >
            <SymbolView
              {...symbolProps(shieldOn ? "shield.fill" : "shield")}
              size={24}
              tintColor={shieldOn ? c.primary : c.mutedForeground}
            />
            <Text className="flex-1 text-[15px]" style={{ lineHeight: 20, fontVariant: ["tabular-nums"] }}>
              {!shieldOn
                ? "Ads and trackers are allowed"
                : total > 0
                  ? `${total.toLocaleString("en-IN")} ${total === 1 ? "ad or tracker" : "ads and trackers"} blocked`
                  : "Ad and tracker blocking is on"}
            </Text>
            {shieldOn ? (
              <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={c.mutedForeground} />
            ) : (
              <Text className="text-[15px] font-semibold text-primary">Turn on</Text>
            )}
          </Pressable>

          {recent.length ? (
            <View className="mt-item overflow-hidden rounded-card bg-card pb-inline pt-inset">
              <Text className="mb-inline px-margin text-[13px] font-semibold text-muted-foreground">Recently visited</Text>
              {recent.map((v, i) => (
                <Row
                  key={v.id}
                  leading={<SiteMark url={v.url} size={32} />}
                  title={v.title || hostOf(v.url)}
                  detail={hostOf(v.url)}
                  trailing={<Text className="text-[13px] text-muted-foreground">{ago(v.at)}</Text>}
                  onPress={() => onOpen(v.url)}
                  last={i === recent.length - 1}
                />
              ))}
            </View>
          ) : null}

          <View className="mt-item rounded-t-card bg-card pt-inline">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 8 }}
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
                    className="min-h-[44px] justify-center px-stack active:opacity-60"
                  >
                    <Text className={`text-[15px] ${picked ? "font-bold" : "font-medium text-muted-foreground"}`}>{t.name}</Text>
                    <View className={`absolute bottom-0 left-[8px] right-[8px] h-[3px] rounded-t-[3px] ${picked ? "bg-primary" : ""}`} />
                  </Pressable>
                );
              })}
            </ScrollView>
            <View className="h-hairline bg-border" />
            <Text className="px-inset pb-stack pt-item text-[13px] text-muted-foreground" numberOfLines={1}>
              {source}
            </Text>
          </View>
        </>
      )}
    </View>
  );

  const empty = isPrivate ? undefined : news.status === "failed" ? (
    <View className="items-start gap-item rounded-b-card bg-card px-margin pb-margin pt-stack">
      <Text className="text-[17px]" style={{ lineHeight: 22 }}>
        Couldn’t load the news. Check your connection and try again.
      </Text>
      <Button variant="tinted" onPress={news.retry}>
        Retry
      </Button>
    </View>
  ) : (
    <View className="gap-inset rounded-b-card bg-card px-inset pb-margin" accessibilityLabel="Loading news">
      <View className="rounded-control bg-muted" style={{ aspectRatio: 16 / 9 }} />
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
      contentContainerStyle={[readable, { paddingTop: 8, paddingBottom: bottomInset + 32, paddingHorizontal: 16 }]}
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
            className={`bg-card px-inset active:opacity-60 ${last ? "rounded-b-card pb-stack" : ""}`}
          >
            {index === 0 ? (
              <View className="gap-stack pb-inset">
                {item.image ? (
                  <Image
                    source={{ uri: sized(item.image, 800) }}
                    style={[{ width: "100%", aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: c.muted }, edge]}
                    contentFit="cover"
                    transition={150}
                    accessibilityLabel=""
                  />
                ) : null}
                <Text className="text-[22px] font-semibold" style={{ lineHeight: 28 }} numberOfLines={4}>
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
