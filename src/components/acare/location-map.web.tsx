/**
 * Fallback web untuk komponen peta. react-native-maps tidak tersedia di web,
 * jadi cukup tampilkan koordinat hasil GPS.
 */

import { StyleSheet, Text, View } from 'react-native';

import { ACareColors } from '@/constants/theme';

interface LocationMapProps {
  latitude: number;
  longitude: number;
}

export default function LocationMap({ latitude, longitude }: LocationMapProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.note}>Peta ditampilkan di aplikasi mobile.</Text>
      <Text style={styles.coordinate}>
        {latitude.toFixed(4)}, {longitude.toFixed(4)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 100,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  note: {
    fontSize: 12,
    color: ACareColors.slate500,
  },
  coordinate: {
    fontSize: 14,
    fontWeight: '700',
    color: ACareColors.primary,
  },
});
