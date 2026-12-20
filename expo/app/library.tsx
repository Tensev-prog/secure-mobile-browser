import { useRouter } from "expo-router";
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

export default function LibraryScreen() {
  const s = useBrowser();
  const [view, setView] = useState<"bookmarks" | "history">("bookmarks");
  const router = useRouter();
  const toast = useToast();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();

  const data: Item[] =
    view === "bookmarks"
      ? s.bookmarks.map((b) => ({ key: b.url, url: b.url, title: b.title }))
      : s.history.map((v) => ({ key: v.id, url: v.url, title: v.title, at: v.at }));

  const open = (url: string) => {
    browser.open(url);
    router.dismissTo("/");
  };

  const remove = (item: Item) => {
    if (view === "bookmarks") {
      const b = { url: item.url, title: item.title };
      const index = browser.removeBookmark(item.url);
      toast.show({ message: "Bookmark removed", action: { label: "Undo", onPress: () => browser.addBookmark(b, index) } });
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
            ]}
            value={view}
            onChange={setView}
          />
        </View>
      }
      ListEmptyComponent={
        view === "bookmarks" ? (
          <EmptyState title="No bookmarks yet" description="Open a page, then choose Bookmark this page from the menu." />
        ) : (
          <EmptyState title="No history yet" description="Pages you visit outside private tabs are listed here." />
        )
      }
      renderItem={({ item, index }) => (
        <Row
          leading={<SiteMark url={item.url} size={36} />}
          title={item.title || hostOf(item.url)}
          detail={item.at ? `${hostOf(item.url)}, ${ago(item.at)}` : hostOf(item.url)}
          onPress={() => open(item.url)}
          last={index === data.length - 1}
          trailing={
            <IconButton icon="trash" label={`Remove ${item.title || hostOf(item.url)}`} size={18} tint={c.mutedForeground} onPress={() => remove(item)} />
          }
        />
      )}
    />
  );
}
