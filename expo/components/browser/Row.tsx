import { type SFSymbol, SymbolView } from "expo-symbols";
import type { AndroidSymbol } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** A list row: something leading, a title with an optional second line, something trailing. The whole row is the target. */
export function Row({
  icon,
  android,
  leading,
  title,
  detail,
  trailing,
  onPress,
  last,
  destructive,
}: {
  icon?: SFSymbol;
  android?: AndroidSymbol;
  leading?: ReactNode;
  title: string;
  detail?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  destructive?: boolean;
}) {
  const c = useThemeColors();
  const body = (
    <>
      {icon ? (
        <View className="w-[28px] items-center">
          <SymbolView {...symbolProps(icon, { android })} size={22} tintColor={destructive ? c.destructive : c.foreground} />
        </View>
      ) : (
        leading
      )}
      <View className={`min-h-[56px] flex-1 flex-row items-center gap-item py-stack ${last ? "" : "border-b-hairline border-border"}`}>
        <View className="flex-1">
          <Text className={`text-[17px] ${destructive ? "text-destructive" : ""}`} numberOfLines={1}>
            {title}
          </Text>
          {detail ? (
            <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
              {detail}
            </Text>
          ) : null}
        </View>
        {trailing}
      </View>
    </>
  );
  if (!onPress) return <View className="flex-row items-center gap-item px-margin">{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className="flex-row items-center gap-item px-margin active:bg-secondary"
    >
      {body}
    </Pressable>
  );
}

export function IconButton({
  icon,
  android,
  label,
  onPress,
  disabled,
  size = 22,
  tint,
}: {
  icon: SFSymbol;
  android?: AndroidSymbol;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
  tint?: string;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control active:bg-secondary"
      style={{ opacity: disabled ? 0.3 : 1 }}
    >
      <SymbolView {...symbolProps(icon, { android })} size={size} tintColor={tint ?? c.foreground} />
    </Pressable>
  );
}
