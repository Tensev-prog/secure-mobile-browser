import { useRouter } from "expo-router";
import { ScrollView, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { pageNav } from "@/components/browser/PageView.shared";
import { Row } from "@/components/browser/Row";
import { useToast } from "@/components/ui/Toast";
import { activeTab, browser, useBrowser } from "@/lib/browser/store";
import { hostOf } from "@/lib/browser/url";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";

export default function MenuScreen() {
  const s = useBrowser();
  const tab = activeTab(s);
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const saved = browser.isBookmarked(tab.url);
  const url = tab.url;

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, { paddingBottom: insets.bottom + 32 }]}
    >
      <Row icon="plus" title="New tab" onPress={() => { browser.newTab(false); router.back(); }} />
      <Row
        icon="eye.slash"
        title="New private tab"
        detail="Nothing you open is saved to history"
        onPress={() => { browser.newTab(true); router.back(); }}
        last={!url}
      />
      {url ? (
        <>
          <Row
            icon="chevron.left"
            title="Back"
            onPress={() => {
              if (pageNav.canGoBack) pageNav.handle?.goBack();
              else browser.home();
              router.back();
            }}
          />
          {pageNav.canGoForward ? (
            <Row icon="chevron.right" title="Forward" onPress={() => { pageNav.handle?.goForward(); router.back(); }} />
          ) : null}
          <Row icon="arrow.clockwise" title="Reload" onPress={() => { pageNav.handle?.reload(); router.back(); }} />
          <Row
            icon={saved ? "bookmark.fill" : "bookmark"}
            title={saved ? "Remove bookmark" : "Bookmark this page"}
            detail={hostOf(url)}
            onPress={() => {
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
              router.back();
            }}
          />
          <Row
            icon="square.and.arrow.up"
            title="Share page"
            onPress={() => {
              Share.share({ message: url, url, title: tab.title }).catch(() => {});
            }}
            last
          />
        </>
      ) : null}

      <View className="h-group" />
      <Row icon="bookmark" title="Bookmarks and history" onPress={() => router.push("/library")} />
      <Row icon="puzzlepiece" title="Add-ons" detail="Extra tools for the pages you read" onPress={() => router.push("/addons")} />
      <Row icon="shield" title="Shield" detail="Ad and tracker blocker" onPress={() => router.push("/shield")} />
      <Row icon="gearshape" title="Settings" onPress={() => router.push("/settings")} last />
    </ScrollView>
  );
}
