import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ScrollView, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { pageNav } from "@/components/browser/PageView.shared";
import { IconButton, Row } from "@/components/browser/Row";
import { useToast } from "@/components/ui/Toast";
import { activeTab, browser, useBrowser } from "@/lib/browser/store";
import { translateLanguages, translateUrl } from "@/lib/browser/tabs";
import { hostOf } from "@/lib/browser/url";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export default function MenuScreen() {
  const s = useBrowser();
  const tab = activeTab(s);
  const router = useRouter();
  const toast = useToast();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const saved = browser.isBookmarked(tab.url);
  const url = tab.url;
  const reading = !!s.addons.reader;
  const language = (translateLanguages.find((l) => l.id === s.settings.translateTo) ?? translateLanguages[0]).name;

  const toggleBookmark = () => {
    if (!url) return;
    tick();
    if (saved) {
      const b = s.bookmarks.find((x) => x.url === url);
      const index = browser.removeBookmark(url);
      toast.show({
        message: "Bookmark removed",
        action: b ? { label: "Undo", onPress: () => browser.addBookmark(b, index) } : undefined,
      });
    } else {
      browser.addBookmark({ url, title: tab.title || hostOf(url) });
      toast.show({ message: "Bookmarked", symbol: "bookmark.fill" });
    }
  };

  const box = (on: boolean) => (
    <SymbolView
      {...symbolProps(on ? "checkmark.square.fill" : "square", { android: on ? "check_box" : "check_box_outline_blank" })}
      size={24}
      tintColor={on ? c.primary : c.mutedForeground}
    />
  );

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, { paddingBottom: insets.bottom + 32 }]}
    >
      <View className="flex-row items-center justify-around border-b-hairline border-border px-stack py-stack">
        <IconButton
          icon="arrow.left"
          label="Go back"
          disabled={!url}
          onPress={() => {
            if (pageNav.canGoBack) pageNav.handle?.goBack();
            else browser.home();
            router.back();
          }}
        />
        <IconButton
          icon="arrow.right"
          label="Go forward"
          disabled={!url || !pageNav.canGoForward}
          onPress={() => {
            pageNav.handle?.goForward();
            router.back();
          }}
        />
        <IconButton
          icon={saved ? "star.fill" : "star"}
          label={saved ? "Remove bookmark" : "Bookmark this page"}
          disabled={!url}
          tint={saved ? c.primary : undefined}
          onPress={toggleBookmark}
        />
        <IconButton
          icon="arrow.clockwise"
          label="Reload"
          disabled={!url}
          onPress={() => {
            pageNav.handle?.reload();
            router.back();
          }}
        />
      </View>

      <Row icon="plus.app" android="add_box" title="New tab" onPress={() => { browser.newTab(false); router.back(); }} />
      <Row
        icon="eye.slash"
        title="New private tab"
        detail="Nothing you open is saved to history"
        onPress={() => { browser.newTab(true); router.back(); }}
        last={tab.private}
      />
      {tab.private ? null : (
        <Row
          icon="plus.square.on.square"
          android="library_add"
          title="Add tab to group"
          onPress={() => router.push({ pathname: "/group", params: { tab: tab.id } })}
          last
        />
      )}

      <View className="h-item" />
      <Row
        icon="clock.arrow.circlepath"
        android="history"
        title="History"
        onPress={() => router.push({ pathname: "/library", params: { view: "history" } })}
      />
      <Row
        icon="trash"
        title="Delete browsing data"
        detail="History and recent tabs"
        onPress={() => {
          if (!s.history.length && !s.closed.length) {
            toast.show({ message: "Nothing to delete" });
            return;
          }
          const before = { history: s.history, closed: s.closed };
          browser.clearData();
          toast.show({
            message: "Browsing data deleted",
            action: { label: "Undo", onPress: () => browser.restoreData(before.history, before.closed) },
          });
        }}
      />
      <Row
        icon="slider.horizontal.3"
        title="Site controls"
        detail="Ad and tracker blocker"
        onPress={() => router.push("/shield")}
        last
      />

      <View className="h-item" />
      <Row
        icon="star.fill"
        title="Bookmarks"
        onPress={() => router.push({ pathname: "/library", params: { view: "bookmarks" } })}
      />
      <Row
        icon="laptopcomputer.and.iphone"
        android="devices"
        title="Recent tabs"
        detail={s.closed.length ? `${s.closed.length} closed lately` : undefined}
        onPress={() => router.push({ pathname: "/library", params: { view: "closed" } })}
        last
      />

      <View className="h-item" />
      {url ? (
        <>
          <Row
            icon="square.and.arrow.up"
            title="Share"
            onPress={() => {
              Share.share({ message: url, url, title: tab.title }).catch(() => {});
            }}
          />
          <Row
            icon="doc.text.magnifyingglass"
            android="find_in_page"
            title="Find in page"
            onPress={() => {
              pageNav.startFind?.();
              router.back();
            }}
          />
          <Row
            icon="character.bubble"
            android="translate"
            title="Translate"
            detail={`To ${language}`}
            onPress={() => {
              browser.open(translateUrl(url, s.settings.translateTo));
              router.back();
            }}
          />
          <Row
            icon="doc.plaintext"
            android="chrome_reader_mode"
            title="Reading mode"
            detail="Only the article, without menus and sidebars"
            trailing={box(reading)}
            onPress={() => {
              tick();
              browser.setAddon("reader", !reading);
              router.back();
            }}
          />
          <Row
            icon="plus.rectangle.on.rectangle"
            android="add_to_home_screen"
            title="Add to home shortcuts"
            onPress={() => {
              tick();
              browser.removeBookmark(url);
              browser.addBookmark({ url, title: tab.title || hostOf(url) }, 0);
              toast.show({ message: "Added to home shortcuts" });
              router.back();
            }}
          />
        </>
      ) : null}
      <Row
        icon="desktopcomputer"
        android="desktop_windows"
        title="Desktop site"
        trailing={box(s.settings.desktopSite)}
        onPress={() => {
          tick();
          browser.setSetting("desktopSite", !s.settings.desktopSite);
        }}
        last
      />

      <View className="h-item" />
      <Row icon="puzzlepiece" title="Add-ons" detail="Extra tools for the pages you read" onPress={() => router.push("/addons")} />
      <Row icon="gearshape" title="Settings" onPress={() => router.push("/settings")} last />
    </ScrollView>
  );
}
