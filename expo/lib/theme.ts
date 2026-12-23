import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// Nova's idea: the page is the picture — a plain neutral ground, white surfaces, and the blue of its logo for what is live.
export const palette = {
  light: {
    background: "#f1f3f6",
    foreground: "#1b1d21",
    card: "#ffffff",
    cardForeground: "#1b1d21",
    primary: "#0b57d0",
    primaryForeground: "#ffffff",
    secondary: "#e3e6eb",
    secondaryForeground: "#1b1d21",
    muted: "#e3e6eb",
    mutedForeground: "#575c66",
    destructive: "#c81e1e",
    destructiveForeground: "#ffffff",
    border: "#d8dce3",
    input: "#e3e6eb",
  },
  dark: {
    background: "#111318",
    foreground: "#e7e9ee",
    card: "#1d2027",
    cardForeground: "#e7e9ee",
    primary: "#a8c7fa",
    primaryForeground: "#062e6f",
    secondary: "#2a2e37",
    secondaryForeground: "#e7e9ee",
    muted: "#2a2e37",
    mutedForeground: "#a6abb6",
    destructive: "#ff6b5e",
    destructiveForeground: "#1a0505",
    border: "#343842",
    input: "#2a2e37",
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
