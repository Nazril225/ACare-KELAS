/**
 * Modul 3 — Direktori Teknisi dari API eksternal DummyJSON.
 *
 * Alur data:
 *   https://dummyjson.com/users  →  fetch()  →  payload JSON
 *   →  Interface `DummyJsonUsersResponse`/`DummyJsonUser`
 *   →  objek `DirectoryTechnician`  →  FlatList
 *
 * Halaman ini terpisah dari data teknisi ACare dan hanya memakai HTTPS.
 * Dua tombol memuat data membuktikan custom async function (async/await) dan
 * rantai `.then()`.
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PraktikumHeader } from '@/components/praktikum/praktikum-header';
import { ACareColors } from '@/constants/theme';
import {
  DIRECTORY_PAGE_SIZE,
  DUMMYJSON_BASE_URL,
  fetchTechnicians,
  fetchTechniciansWithThen,
  getDirectoryErrorMessage,
} from '@/services/dummyjson-technician-service';
import { praktikumStyles as ext } from '@/styles/praktikum';
import { DirectoryTechnician } from '@/types/technician-directory';

type LoadMode = 'await' | 'then';

export default function PraktikumTeknisiScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState<string>('');
  const [activeQuery, setActiveQuery] = useState<string>('');
  const [items, setItems] = useState<DirectoryTechnician[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadedWith, setLoadedWith] = useState<LoadMode>('await');

  /** Custom async function dengan async/await. */
  const loadWithAwait = useCallback(async (search: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await fetchTechnicians(search);
      console.log(`[DirektoriTeknisi] async/await → ${result.length} user`);
      setItems(result);
      setActiveQuery(search);
      setLoadedWith('await');
    } catch (error) {
      console.log('[DirektoriTeknisi] async/await error:', error);
      setErrorMessage(getDirectoryErrorMessage(error));
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /** Varian rantai `.then()` / `.catch()` / `.finally()`. */
  const loadWithThen = useCallback((search: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    fetchTechniciansWithThen(search)
      .then((result) => {
        console.log(`[DirektoriTeknisi] .then() → ${result.length} user`);
        setItems(result);
        setActiveQuery(search);
        setLoadedWith('then');
      })
      .catch((error: unknown) => {
        console.log('[DirektoriTeknisi] .then() error:', error);
        setErrorMessage(getDirectoryErrorMessage(error));
        setItems([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    // Efek ini hanya berjalan sekali. Gunakan `.then()` di dalam callback agar
    // setState tidak dipanggil secara sinkron di badan effect.
    let cancelled = false;
    fetchTechnicians('')
      .then((result) => {
        if (cancelled) return;
        setItems(result);
        setActiveQuery('');
        setLoadedWith('await');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setErrorMessage(getDirectoryErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleRefresh() {
    setIsRefreshing(true);
    setErrorMessage(null);
    fetchTechnicians(activeQuery)
      .then((result) => {
        setItems(result);
      })
      .catch((error: unknown) => {
        setErrorMessage(getDirectoryErrorMessage(error));
      })
      .finally(() => {
        setIsRefreshing(false);
      });
  }

  function handleOpenDetail(item: DirectoryTechnician) {
    router.push({
      pathname: '/(acare)/praktikum/teknisi/[id]',
      params: { id: item.id },
    });
  }

  const header = (
    <View style={localStyles.headerBlock}>
      <PraktikumHeader
        title="Direktori Teknisi"
        subtitle="Modul 3 — DummyJSON Users (HTTPS)"
      />

      <View style={localStyles.noticeCard}>
        <View style={localStyles.noticeTitleRow}>
          <Ionicons name="cloud-download-outline" size={18} color={ACareColors.primary} />
          <Text style={ext.cardTitle}>Sumber Data Eksternal</Text>
        </View>
        <Text style={ext.sectionNote}>
          {DUMMYJSON_BASE_URL}/users — maksimal {DIRECTORY_PAGE_SIZE} user per
          permintaan. Data ini adalah data demo DummyJSON, BUKAN teknisi ACare
          sungguhan.
        </Text>
        <View style={localStyles.badgeRow}>
          <View style={localStyles.badge}>
            <Text style={ext.pillText}>HTTPS</Text>
          </View>
          <View style={localStyles.badge}>
            <Text style={ext.pillText}>Interface</Text>
          </View>
          <View style={localStyles.badge}>
            <Text style={ext.pillText}>Async</Text>
          </View>
          <View style={localStyles.badge}>
            <Text style={ext.pillText}>.then()</Text>
          </View>
        </View>
      </View>

      <View style={ext.card}>
        <Text style={ext.cardTitle}>Pencarian</Text>
        <TextInput
          style={ext.input}
          value={query}
          onChangeText={setQuery}
          placeholder="Cari nama (contoh: Emily)"
          placeholderTextColor={ACareColors.slate400}
          autoCapitalize="words"
          returnKeyType="search"
          onSubmitEditing={() => void loadWithAwait(query)}
          accessibilityLabel="Kata kunci pencarian teknisi demo"
        />
        <View style={ext.row}>
          <TouchableOpacity
            style={ext.primaryButton}
            onPress={() => void loadWithAwait(query)}
            accessibilityRole="button"
            accessibilityLabel="Cari dengan async await">
            <Text style={ext.primaryButtonText}>Cari (async/await)</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={() => loadWithThen(query)}
            accessibilityRole="button"
            accessibilityLabel="Cari dengan method then">
            <Text style={ext.secondaryButtonText}>Cari (.then)</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={ext.secondaryButton}
          onPress={() => {
            setQuery('');
            void loadWithAwait('');
          }}
          accessibilityRole="button"
          accessibilityLabel="Muat ulang semua data">
          <Text style={ext.secondaryButtonText}>Reset & Muat Semua</Text>
        </TouchableOpacity>
        <Text style={ext.sectionNote}>
          Pemuatan terakhir: {loadedWith === 'await' ? 'async/await' : '.then()'} •
          filter: {activeQuery ? `"${activeQuery}"` : 'semua nama'}
        </Text>
      </View>

      {errorMessage ? (
        <View style={localStyles.errorCard}>
          <Text style={localStyles.errorTitle}>Gagal memuat data</Text>
          <Text style={localStyles.errorText}>{errorMessage}</Text>
          <View style={ext.row}>
            <TouchableOpacity
              style={ext.secondaryButton}
              onPress={() => void loadWithAwait(activeQuery)}
              accessibilityRole="button"
              accessibilityLabel="Coba lagi dengan async await">
              <Text style={ext.secondaryButtonText}>Coba Lagi</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={ext.secondaryButton}
              onPress={() => loadWithThen(activeQuery)}
              accessibilityRole="button"
              accessibilityLabel="Coba lagi dengan then">
              <Text style={ext.secondaryButtonText}>Coba via .then</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {items.length > 0 ? (
        <Text style={ext.label}>
          Menampilkan {items.length} user DummyJSON
        </Text>
      ) : null}
    </View>
  );

  return (
    <FlatList
      style={ext.screen}
      data={items}
      keyExtractor={(item) => `dummyjson-${item.id}`}
      contentContainerStyle={[
        ext.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
      ]}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={header}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={ACareColors.primary}
          colors={[ACareColors.primary]}
        />
      }
      ListEmptyComponent={
        isLoading ? (
          <View style={localStyles.emptyCard}>
            <ActivityIndicator size="large" color={ACareColors.primary} />
            <Text style={ext.bodyText}>Mengambil data dari DummyJSON…</Text>
            <Text style={ext.sectionNote}>
              Pastikan perangkat terhubung ke internet.
            </Text>
          </View>
        ) : errorMessage ? undefined : (
          <View style={localStyles.emptyCard}>
            <Ionicons name="search-outline" size={28} color={ACareColors.slate400} />
            <Text style={ext.bodyText}>Tidak ada user yang cocok.</Text>
            <Text style={ext.sectionNote}>
              Coba kata kunci lain atau tekan “Reset & Muat Semua”.
            </Text>
          </View>
        )
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          style={localStyles.technicianCard}
          activeOpacity={0.8}
          onPress={() => handleOpenDetail(item)}
          accessibilityRole="button"
          accessibilityLabel={`Lihat detail ${item.name}`}>
          {item.image ? (
            <Image
              source={{ uri: item.image }}
              style={localStyles.avatar}
              accessibilityLabel={`Foto ${item.name}`}
            />
          ) : (
            <View style={[localStyles.avatar, localStyles.avatarFallback]}>
              <Ionicons name="person" size={22} color={ACareColors.primary} />
            </View>
          )}

          <View style={localStyles.technicianTextBlock}>
            <Text style={localStyles.technicianName}>{item.name}</Text>
            <Text style={ext.sectionNote} numberOfLines={1}>
              {item.jobTitle} • {item.company}
            </Text>
            <Text style={ext.sectionNote} numberOfLines={1}>
              {item.city}, {item.country}
            </Text>
            <Text style={localStyles.technicianEmail} numberOfLines={1}>
              {item.email}
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={18} color={ACareColors.slate400} />
        </TouchableOpacity>
      )}
      ListFooterComponent={
        <View style={localStyles.footerNoteBlock}>
          <Text style={ext.footerNote}>
            Halaman Modul 3 — terisolasi dari alur utama ACare. Tarik ke bawah
            untuk refresh, atau tap kartu untuk membuka detail.
          </Text>
        </View>
      }
    />
  );
}

const localStyles = StyleSheet.create({
  headerBlock: {
    gap: 12,
    marginBottom: 8,
  },
  noticeCard: {
    backgroundColor: ACareColors.primaryLight,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.accent,
    padding: 14,
    gap: 6,
  },
  noticeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  badge: {
    backgroundColor: ACareColors.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 12,
    gap: 6,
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
  emptyCard: {
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  technicianCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: ACareColors.slate100,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  technicianTextBlock: {
    flex: 1,
    gap: 2,
  },
  technicianName: {
    fontSize: 14,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  technicianEmail: {
    fontSize: 11,
    color: ACareColors.primaryDark,
    fontWeight: '700',
  },
  footerNoteBlock: {
    paddingTop: 6,
  },
});
