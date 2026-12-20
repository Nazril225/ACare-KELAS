/**
 * PerformanceBadge — indikator dev-only untuk Task 01 Week 13.
 *
 * FPS diukur dari frame requestAnimationFrame yang benar-benar terjadi dalam
 * satu jendela 1 detik. CPU/RAM tidak dibaca dari JavaScript karena tidak
 * tersedia secara andal di Expo Go; keduanya dicatat dari profiler native
 * saat demo (lihat docs/WEEK13-PERFORMANCE.md).
 *
 * State badge sengaja isolate di komponen ini agar sampling tidak memicu
 * re-render seluruh dashboard.
 */

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ACareColors } from '@/constants/theme';

const SAMPLE_MS = 1000;

export function PerformanceBadge() {
  const [fps, setFps] = useState<number | null>(null);

  useEffect(() => {
    let isMounted = true;
    let frameCount = 0;
    let startedAt: number | null = null;
    let frameId: number | null = null;

    const tick = (timestamp: number) => {
      if (startedAt === null) {
        startedAt = timestamp;
      }
      frameCount += 1;

      const elapsed = timestamp - startedAt;
      if (elapsed >= SAMPLE_MS) {
        if (isMounted) {
          setFps(Math.round((frameCount * 1000) / elapsed));
        }
        return;
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      isMounted = false;
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, []);

  return (
    <View
      style={styles.badge}
      accessible={true}
      accessibilityLabel={`Performa dev: FPS ${fps ?? 'sedang diukur'}, CPU dan RAM dibaca dari profiler native`}>
      <Text style={styles.text}>
        FPS {fps ?? '...'} · CPU/RAM via Profiler
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: ACareColors.slate50,
    borderColor: ACareColors.slate200,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  text: {
    color: ACareColors.slate600,
    fontSize: 10,
    fontWeight: '700',
  },
});
