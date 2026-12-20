/**
 * Peta lokasi pengguna (Week 10 - Task 02).
 * Memakai react-native-maps: MapView + Marker + region/camera di sekitar koordinat.
 */

import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { ACareColors } from '@/constants/theme';

interface LocationMapProps {
  latitude: number;
  longitude: number;
}

const MAP_DELTA = 0.01;

export default function LocationMap({ latitude, longitude }: LocationMapProps) {
  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        region={{
          latitude,
          longitude,
          latitudeDelta: MAP_DELTA,
          longitudeDelta: MAP_DELTA,
        }}>
        <Marker coordinate={{ latitude, longitude }} title="Lokasi Saya" />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: ACareColors.slate200,
  },
  map: {
    width: '100%',
    height: '100%',
  },
});
