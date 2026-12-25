import { SymbolView } from "expo-symbols";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Row } from "@/components/browser/Row";
import { Toggle } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { browser, useBrowser } from "@/lib/browser/store";
import { translateLanguages } from "@/lib/browser/tabs";
import { searchEngines } from "@/lib/browser/url";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export default function SettingsScreen() {
  const s = useBrowser();
  const c = useThemeColors();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, { paddingBottom: insets.bottom + 32 }]}
    >
      <Text className="px-margin pb-inline pt-item text-[13px] font-semibold text-muted-foreground">Search with</Text>
      {searchEngines.map((e, i) => (
        <Row
          key={e.id}
          title={e.name}
          leading={<View />}
          onPress={() => { tick(); browser.setSetting("searchEngine", e.id); }}
          last={i === searchEngines.length - 1}
          trailing={
            s.settings.searchEngine === e.id ? (
              <SymbolView {...symbolProps("checkmark")} size={20} tintColor={c.primary} />
            ) : undefined
          }
        />
      ))}

      <Text className="px-margin pb-inline pt-group text-[13px] font-semibold text-muted-foreground">Translate pages to</Text>
      {translateLanguages.map((l, i) => (
        <Row
          key={l.id}
          title={l.name}
          leading={<View />}
          onPress={() => { tick(); browser.setSetting("translateTo", l.id); }}
          last={i === translateLanguages.length - 1}
          trailing={
            s.settings.translateTo === l.id ? (
              <SymbolView {...symbolProps("checkmark")} size={20} tintColor={c.primary} />
            ) : undefined
          }
        />
      ))}

      <View className="mt-group px-margin">
        <Toggle
          label="Desktop site"
          detail="Ask websites for their computer version"
          value={s.settings.desktopSite}
          onChange={(v) => { tick(); browser.setSetting("desktopSite", v); }}
        />
      </View>

      <View className="mt-group">
        <Row
          icon="trash"
          destructive
          title="Clear history"
          detail={s.history.length ? `${s.history.length} ${s.history.length === 1 ? "page" : "pages"}` : "Nothing saved"}
          last
          onPress={() => {
            if (!s.history.length) return;
            const before = s.history;
            browser.setHistory([]);
            toast.show({ message: "History cleared", action: { label: "Undo", onPress: () => browser.setHistory(before) } });
          }}
        />
      </View>
    </ScrollView>
  );
}
