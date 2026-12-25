import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton, Row } from "@/components/browser/Row";
import { SiteMark } from "@/components/browser/SiteMark";
import { EmptyState, SegmentedControl } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { browser, useBrowser } from "@/lib/browser/store";
import { ago, hostOf } from "@/lib/browser/url";
import { useThemeColors } from "@/lib/theme";

type Item = { key: string; url: string; title: string; at?: number };
type View3 = "bookmarks" | "history" | "closed";

export default function LibraryScreen() {
  const s = useBrowser();
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<View3>(
    params.view === "history" || params.view === "closed" ? params.view : "bookmarks",
  );
  const router = useRouter();
  const toast = useToast();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();

  const data: Item[] =
    view === "bookmarks"
      ? s.bookmarks.map((b) => ({ key: b.url, url: b.url, title: b.title }))
      : (view === "history" ? s.history : s.closed).map((v) => ({ key: v.id, url: v.url, title: v.title, at: v.at }));

  const open = (item: Item) => {
    // A closed tab comes back as its own tab; a bookmark or a visited page opens in the tab now showing.
    if (view === "closed") browser.reopen(item.key);
    else browser.open(item.url);
    router.dismissTo("/");
  };

  const remove = (item: Item) => {
    if (view === "bookmarks") {
      const b = { url: item.url, title: item.title };
      const index = browser.removeBookmark(item.url);
      toast.show({ message: "Bookmark removed", action: { label: "Undo", onPress: () => browser.addBookmark(b, index) } });
    } else if (view === "closed") {
      const before = s.closed;
      browser.restoreData(s.history, before.filter((x) => x.id !== item.key));
      toast.show({ message: "Removed from recent tabs", action: { label: "Undo", onPress: () => browser.restoreData(s.history, before) } });
    } else {
      const before = s.history;
      browser.removeVisit(item.key);
      toast.show({ message: "Removed from history", action: { label: "Undo", onPress: () => browser.setHistory(before) } });
    }
  };

  return (
    <FlatList
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={data}
      keyExtractor={(i) => i.key}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 32 }}
      ListHeaderComponent={
        <View className="px-margin pb-item pt-item">
          <SegmentedControl
            options={[
              { label: "Bookmarks", value: "bookmarks" },
              { label: "History", value: "history" },
              { label: "Recent tabs", value: "closed" },
            ]}
            value={view}
            onChange={setView}
          />
        </View>
      }
      ListEmptyComponent={
        view === "bookmarks" ? (
          <EmptyState title="No bookmarks yet" description="Open a page, then choose Bookmark this page from the menu." />
        ) : view === "closed" ? (
          <EmptyState title="No recent tabs" description="Tabs you close are listed here so you can open them again. Private tabs never are." />
        ) : (
          <EmptyState title="No history yet" description="Pages you visit outside private tabs are listed here." />
        )
      }
      renderItem={({ item, index }) => (
        <Row
          leading={<SiteMark url={item.url} size={36} />}
          title={item.title || hostOf(item.url)}
          detail={item.at ? `${hostOf(item.url)}, ${ago(item.at)}` : hostOf(item.url)}
          onPress={() => open(item)}
          last={index === data.length - 1}
          trailing={
            <IconButton icon="trash" label={`Remove ${item.title || hostOf(item.url)}`} size={18} tint={c.mutedForeground} onPress={() => remove(item)} />
          }
        />
      )}
    />
  );
}
