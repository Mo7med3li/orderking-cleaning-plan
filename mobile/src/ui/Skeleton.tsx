import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View, type DimensionValue } from "react-native";
import { colors } from "../theme/tokens";

type Props = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
};

/** Gray placeholder block that pulses while content is loading. */
export function Skeleton({ width = "100%", height = 14, radius = 8 }: Props) {
  const opacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[styles.block, { width, height, borderRadius: radius, opacity }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/** Placeholder shaped like a room card, shown while today's rooms load. */
export function RoomCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Skeleton width="55%" height={18} />
        <Skeleton width={72} height={24} radius={12} />
      </View>
      <Skeleton width="35%" height={13} />
      <Skeleton width="45%" height={13} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: "#dbe2ec",
  },
  card: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
