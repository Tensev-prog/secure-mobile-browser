import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Row } from "@/components/browser/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { browser, useBrowser } from "@/lib/browser/store";
import { groupColors } from "@/lib/browser/tabs";
import { hostOf } from "@/lib/browser/url";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const colorNames = ["Grey", "Blue", "Red", "Yellow", "Green", "Pink", "Purple"];

export default function GroupScreen() {
  const s = useBrowser();
  const params = useLocalSearchParams<{ tab?: string }>();
  const router = useRouter();
  const toast = useToast();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const tab = s.tabs.find((t) => t.id === params.tab) ?? s.tabs.find((t) => t.id === s.activeId);
  const [name, setName] = useState("");
  const [color, setColor] = useState(groupColors[1]);

  if (!tab || tab.private) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin">
        <Text className="text-center text-[17px] font-semibold">Private tabs can't be grouped</Text>
        <Text className="mt-stack text-center text-[15px] text-muted-foreground">
          A group is saved on your phone, and a private tab never is.
        </Text>
      </View>
    );
  }

  const done = (message: string) => {
    tick();
    toast.show({ message });
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { paddingBottom: insets.bottom + 32 }]}
      >
        <Text className="px-margin pb-item pt-item text-[15px] text-muted-foreground" numberOfLines={2}>
          {tab.title || hostOf(tab.url) || "New tab"}
        </Text>

        {s.groups.length ? (
          <>
            <Text className="px-margin pb-inline text-[13px] font-semibold text-muted-foreground">Add to a group</Text>
            {s.groups.map((g, i) => (
              <Row
                key={g.id}
                leading={
                  <View className="w-[28px] items-center">
                    <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: g.color }} />
                  </View>
                }
                title={g.name}
                last={i === s.groups.length - 1 && !tab.groupId}
                trailing={
                  tab.groupId === g.id ? <SymbolView {...symbolProps("checkmark")} size={20} tintColor={c.primary} /> : undefined
                }
                onPress={() => {
                  browser.setGroup(tab.id, g.id);
                  done(`Added to ${g.name}`);
                }}
              />
            ))}
            {tab.groupId ? (
              <Row
                icon="minus.circle"
                title="Remove from group"
                last
                onPress={() => {
                  browser.setGroup(tab.id, undefined);
                  done("Removed from group");
                }}
              />
            ) : null}
            <View className="h-group" />
          </>
        ) : null}

        <Text className="px-margin pb-inline text-[13px] font-semibold text-muted-foreground">New group</Text>
        <View className="px-margin">
          <TextInput
            accessibilityLabel="Group name"
            value={name}
            onChangeText={setName}
            placeholder="Group name"
            placeholderTextColor={c.mutedForeground}
            returnKeyType="done"
            maxLength={30}
            className="min-h-[52px] rounded-[14px] bg-secondary px-inset"
            style={{ fontSize: 17, color: c.foreground }}
          />
          <View className="mt-item flex-row flex-wrap">
            {groupColors.map((hex, i) => (
              <Pressable
                key={hex}
                accessibilityRole="button"
                accessibilityLabel={colorNames[i]}
                accessibilityState={{ selected: color === hex }}
                onPress={() => setColor(hex)}
                className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
              >
                <View
                  className="items-center justify-center"
                  style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: color === hex ? c.foreground : "transparent" }}
                >
                  <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: hex }} />
                </View>
              </Pressable>
            ))}
          </View>
          <Button
            className="mt-item"
            onPress={() => {
              const label = name.trim() || "Group";
              browser.addGroup(label, color, tab.id);
              done(`Added to ${label}`);
            }}
          >
            Create group
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
