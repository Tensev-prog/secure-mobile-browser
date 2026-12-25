import type { ReactNode } from "react";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/** Slide what is inside left or right to send it away; a short drag springs back. Up and down still scrolls the list. */
export function SwipeAway({ width, onDismiss, children }: { width: number; onDismiss: () => void; children: ReactNode }) {
  const x = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetX: [-14, 14],
    failOffsetY: [-12, 12],
    onBegin: () => { console.warn('PAN begin'); },
    onActivate: () => { console.warn('PAN activate'); },
    onFinalize: (e) => { console.warn('PAN finalize ' + e.canceled); },
    onUpdate: (e) => {
      console.warn('PAN update ' + e.translationX);
      x.value = e.translationX;
    },
    onDeactivate: (e) => {
      const far = Math.abs(e.translationX) > width * 0.4 || Math.abs(e.velocityX) > 900;
      if (e.canceled || !far) {
        x.value = withSpring(0, { dampingRatio: 1, duration: 250 });
        return;
      }
      x.value = withTiming(Math.sign(e.translationX) * width * 1.4, { duration: 160 }, (done) => {
        if (done) scheduleOnRN(onDismiss);
      });
    },
  });
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
    opacity: 1 - Math.min(1, Math.abs(x.value) / (width * 1.2)),
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ width, userSelect: "none" }, style]}>{children}</Animated.View>
    </GestureDetector>
  );
}
