import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// Nova's idea: a browser drawn like a star atlas — navy ink, a night ground, and one nova orange for what is live.
export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#0e1630",
    card: "#f4f5f8",
    cardForeground: "#0e1630",
    primary: "#c2410c",
    primaryForeground: "#ffffff",
    secondary: "#eeeff2",
    secondaryForeground: "#0e1630",
    muted: "#eeeff2",
    mutedForeground: "#565d70",
    destructive: "#c81e1e",
    destructiveForeground: "#ffffff",
    border: "#e4e5ea",
    input: "#eeeff2",
  },
  dark: {
    background: "#090d1a",
    foreground: "#f2f4fa",
    card: "#131930",
    cardForeground: "#f2f4fa",
    primary: "#ff9552",
    primaryForeground: "#1a0e05",
    secondary: "#1c233b",
    secondaryForeground: "#f2f4fa",
    muted: "#1c233b",
    mutedForeground: "#a3a9bd",
    destructive: "#ff6b5e",
    destructiveForeground: "#1a0505",
    border: "#262d45",
    input: "#1c233b",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
