import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, TouchableOpacity } from 'react-native';
import { colors } from '../utils/colors';

/**
 * Animated streak pill — TryHackMe style.
 * Shows 🔥 emoji + streak number with pulsing glow.
 * Different states:
 *  - streak === 0: dim, no fire (cold)
 *  - streak >= 1 && checked_in_today: bright, fully animated
 *  - streak >= 1 && !checked_in_today: medium glow with subtle pulse
 *  - is_sunday_today: 🛌 emoji with calmer glow
 *  - streak_at_risk: 💔 warning glow
 */
export default function StreakPill({ streak, onPress }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.5)).current;

  const current = streak?.current_streak || 0;
  const checkedInToday = streak?.checked_in_today || false;
  const atRisk = streak?.streak_at_risk || false;
  const isSunday = streak?.is_sunday_today || false;

  useEffect(() => {
    let pulseLoop, glowLoop;

    if (current > 0 && !isSunday) {
      // Pulse animation - "burning" effect
      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.12,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      glowLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0.5,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ])
      );

      pulseLoop.start();
      glowLoop.start();
    } else {
      pulseAnim.setValue(1);
      glowAnim.setValue(0.3);
    }

    return () => {
      if (pulseLoop) pulseLoop.stop();
      if (glowLoop) glowLoop.stop();
    };
  }, [current, isSunday, checkedInToday]);

  // Pick emoji + color based on state
  let emoji = '🔥';
  let pillStyle = styles.pillActive;
  let textColor = '#FF8C32';

  if (current === 0) {
    emoji = '💤';
    pillStyle = styles.pillDim;
    textColor = colors.textMuted;
  } else if (isSunday) {
    emoji = '🛌';
    pillStyle = styles.pillSunday;
    textColor = '#9D7BFE';
  } else if (atRisk && !checkedInToday) {
    emoji = '💔';
    pillStyle = styles.pillRisk;
    textColor = '#FF6B6B';
  } else if (current >= 90) {
    emoji = '👑';
    pillStyle = styles.pillLegend;
    textColor = '#FFD700';
  } else if (current >= 30) {
    emoji = '🔥';
    pillStyle = styles.pillHot;
    textColor = '#FF4500';
  } else {
    emoji = '🔥';
    pillStyle = styles.pillActive;
    textColor = '#FF8C32';
  }

  // Animated shadow opacity for the glow effect
  const shadowOpacity = current > 0 && !isSunday
    ? glowAnim.interpolate({ inputRange: [0.5, 1], outputRange: [0.4, 0.9] })
    : 0.2;

  const Wrapper = onPress ? TouchableOpacity : View;

  return (
    <Wrapper onPress={onPress} activeOpacity={0.7}>
      <Animated.View
        style={[
          styles.pill,
          pillStyle,
          {
            transform: [{ scale: pulseAnim }],
            shadowOpacity,
          },
        ]}
      >
        <Text style={styles.emoji}>{emoji}</Text>
        <Text style={[styles.number, { color: textColor }]}>{current}</Text>
      </Animated.View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    minWidth: 70,
    justifyContent: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 12,
  },
  emoji: {
    fontSize: 18,
    marginRight: 6,
  },
  number: {
    fontSize: 17,
    fontWeight: '700',
  },
  pillActive: {
    backgroundColor: 'rgba(255, 107, 0, 0.15)',
    borderColor: '#FF8C32',
    shadowColor: '#FF8C32',
  },
  pillHot: {
    backgroundColor: 'rgba(255, 69, 0, 0.2)',
    borderColor: '#FF4500',
    shadowColor: '#FF4500',
  },
  pillLegend: {
    backgroundColor: 'rgba(255, 215, 0, 0.18)',
    borderColor: '#FFD700',
    shadowColor: '#FFD700',
  },
  pillDim: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderColor: '#333',
    shadowColor: 'transparent',
  },
  pillSunday: {
    backgroundColor: 'rgba(157, 123, 254, 0.15)',
    borderColor: '#9D7BFE',
    shadowColor: '#9D7BFE',
  },
  pillRisk: {
    backgroundColor: 'rgba(255, 107, 107, 0.15)',
    borderColor: '#FF6B6B',
    shadowColor: '#FF6B6B',
  },
});
