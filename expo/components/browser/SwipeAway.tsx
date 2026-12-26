import { type ReactNode, useCallback, useRef } from "react";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/**
 * Slide what is inside left or right to send it away; a short drag springs back. Up and down still scrolls the list.
 * `children` gets `tap`, which wraps a press so that letting go after a slide is not also read as a press.
 */
export function SwipeAway({
  width,
  onDismiss,
  children,
}: {
  width: number;
  onDismiss: () => void;
  children: (tap: (press: () => void) => () => void) => ReactNode;
}) {
  const x = useSharedValue(0);
  const slidAt = useRef(0);
  const markSlide = useCallback(() => {
    slidAt.current = Date.now();
  }, []);
  const tap = (press: () => void) => () => {
    if (Date.now() - slidAt.current > 400) press();
  };
  const pan = usePanGesture({
    activeOffsetX: [-14, 14],
    failOffsetY: [-12, 12],
    onActivate: () => {
      scheduleOnRN(markSlide);
    },
    onUpdate: (e) => {
      x.value = e.translationX;
    },
    onDeactivate: (e) => {
      scheduleOnRN(markSlide);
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
      <Animated.View style={[{ width, userSelect: "none" }, style]}>{children(tap)}</Animated.View>
    </GestureDetector>
  );
}
