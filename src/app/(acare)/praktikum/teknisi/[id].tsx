/**
 * Detail teknisi demo — dynamic route `teknisi/[id]`.
 *
 * Mengambil satu user DummyJSON berdasarkan parameter URL, lalu menampilkan
 * hasil pemetaan Interface. ID divalidasi di service sebelum request dikirim.
 */

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PraktikumHeader } from '@/components/praktikum/praktikum-header';
import { ACareColors } from '@/constants/theme';
import {
  DUMMYJSON_BASE_URL,
  fetchTechnicianById,
  getDirectoryErrorMessage,
} from '@/services/dummyjson-technician-service';
import { praktikumStyles as ext } from '@/styles/praktikum';
import { DirectoryTechnician } from '@/types/technician-directory';

export default function PraktikumTeknisiDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string | string[] }>();

  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [technician, setTechnician] = useState<DirectoryTechnician | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(id));
  const [errorMessage, setErrorMessage] = useState<string | null>(
    id ? null : 'Parameter ID tidak ditemukan pada URL.'
  );
  const [reloadKey, setReloadKey] = useState<number>(0);

  const loadDetail = useCallback(() => {
    if (!id) {
      setErrorMessage('Parameter ID tidak ditemukan pada URL.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    setReloadKey((key) => key + 1);
  }, [id]);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    fetchTechnicianById(id)
      .then((result) => {
        if (cancelled) return;
        setTechnician(result);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setErrorMessage(getDirectoryErrorMessage(error));
        setTechnician(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  return (
    <ScrollView
      style={ext.screen}
      contentContainerStyle={[
        ext.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
      ]}
      showsVerticalScrollIndicator={false}>
      <PraktikumHeader
        title="Detail Teknisi Demo"
        subtitle={`Dynamic route • id ${id ?? '(tidak ada)'}`}
      />

      {isLoading ? (
        <View style={localStyles.stateCard}>
          <ActivityIndicator size="large" color={ACareColors.primary} />
          <Text style={ext.bodyText}>Mengambil detail dari DummyJSON…</Text>
        </View>
      ) : errorMessage ? (
        <View style={localStyles.errorCard}>
          <Text style={localStyles.errorTitle}>Gagal memuat detail</Text>
          <Text style={localStyles.errorText}>{errorMessage}</Text>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={() => void loadDetail()}
            accessibilityRole="button"
            accessibilityLabel="Coba lagi memuat detail">
            <Text style={ext.secondaryButtonText}>Coba Lagi</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke daftar">
            <Text style={ext.secondaryButtonText}>Kembali ke Daftar</Text>
          </TouchableOpacity>
        </View>
      ) : technician ? (
        <>
          <View style={localStyles.profileCard}>
            {technician.image ? (
              <Image
                source={{ uri: technician.image }}
                style={localStyles.avatar}
                accessibilityLabel={`Foto ${technician.name}`}
              />
            ) : (
              <View style={[localStyles.avatar, localStyles.avatarFallback]}>
                <Ionicons name="person" size={30} color={ACareColors.primary} />
              </View>
            )}
            <Text style={localStyles.name}>{technician.name}</Text>
            <Text style={ext.sectionNote}>
              {technician.jobTitle} • {technician.company}
            </Text>
            <View style={localStyles.sourcePill}>
              <Ionicons name="server-outline" size={12} color={ACareColors.primaryDark} />
              <Text style={ext.pillText}>{technician.source}</Text>
            </View>
          </View>

          <View style={ext.card}>
            <Text style={ext.cardTitle}>Data Hasil Pemetaan Interface</Text>
            <DetailRow label="ID" value={technician.id} />
            <DetailRow label="Email" value={technician.email} />
            <DetailRow label="Telepon" value={technician.phone} />
            <DetailRow label="Kota" value={technician.city} />
            <DetailRow label="Negara" value={technician.country} />
            <DetailRow label="Perusahaan" value={technician.company} />
            <DetailRow label="Jabatan" value={technician.jobTitle} />
          </View>

          <View style={ext.card}>
            <Text style={ext.cardTitle}>Sumber Request</Text>
            <Text style={localStyles.mono}>
              {DUMMYJSON_BASE_URL}/users/{technician.id}
            </Text>
            <Text style={ext.sectionNote}>
              Data demo ini bukan teknisi ACare. ID pada URL divalidasi agar
              hanya angka yang dikirim ke API.
            </Text>
          </View>

          <TouchableOpacity
            style={ext.primaryButton}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke direktori">
            <Text style={ext.primaryButtonText}>Kembali ke Direktori</Text>
          </TouchableOpacity>
        </>
      ) : (
        <View style={localStyles.stateCard}>
          <Text style={ext.bodyText}>Data teknisi tidak tersedia.</Text>
        </View>
      )}
    </ScrollView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={localStyles.detailRow}>
      <Text style={localStyles.detailLabel}>{label}</Text>
      <Text style={localStyles.detailValue}>{value}</Text>
    </View>
  );
}

const localStyles = StyleSheet.create({
  stateCard: {
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 14,
    gap: 8,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#991B1B',
  },
  errorText: {
    fontSize: 12,
    lineHeight: 17,
    color: '#991B1B',
  },
  profileCard: {
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 18,
    alignItems: 'center',
    gap: 6,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: ACareColors.slate100,
    marginBottom: 4,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 18,
    fontWeight: '900',
    color: ACareColors.slate900,
    textAlign: 'center',
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: ACareColors.primaryLight,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    marginTop: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: ACareColors.slate100,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: ACareColors.slate500,
  },
  detailValue: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: ACareColors.slate900,
    textAlign: 'right',
  },
  mono: {
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 17,
    color: ACareColors.slate700,
    backgroundColor: ACareColors.slate100,
    borderRadius: 8,
    padding: 10,
  },
});
