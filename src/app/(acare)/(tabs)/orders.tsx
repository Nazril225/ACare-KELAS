/**
 * Orders Screen — Halaman daftar pesanan pelanggan ACare.
 *
 * Menampilkan:
 *  - Header dengan nama pelanggan dan total pesanan
 *  - Hanya pesanan aktif (selesai/dibatalkan ada di tab Riwayat)
 *  - Daftar pesanan customer menggunakan ActiveOrderCard
 *  - Empty state informatif jika belum ada pesanan, lengkap dengan tombol "Pesan Layanan"
 *
 * Mengambil data langsung dari ACareContext (Stage 1) via useACare().
 */

import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ActiveOrderCard } from '@/components/acare/active-order-card';
import { RequestState } from '@/components/acare/request-state';
import { ACareColors } from '@/constants/theme';
import { useACare } from '@/context/acare-context';

const BOTTOM_NAV_HEIGHT = 80;

export default function OrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser, orders, syncError, isRefreshing, lastSyncAt, refresh } = useACare();

  // Filter pesanan milik currentUser
  const myOrders = useMemo(() => {
    return orders.filter((o) => o.customerId === currentUser.id);
  }, [orders, currentUser.id]);

  // Pesanan aktif (status bukan Selesai dan bukan Dibatalkan)
  const activeOrders = useMemo(() => {
    return myOrders.filter(
      (o) => o.status !== 'Selesai' && o.status !== 'Dibatalkan'
    );
  }, [myOrders]);

  // Tab Pesanan hanya menampilkan pesanan yang masih berjalan.
  // Pesanan selesai/dibatalkan tersedia di tab Riwayat.
  const displayedOrders = activeOrders;

  function handleOrderPress(order: typeof displayedOrders[number]) {
    router.push({
      pathname: '/(acare)/order-detail',
      params: { orderId: order.id },
    });
  }

  function handleCreateBooking() {
    router.push('/(acare)/booking');
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + BOTTOM_NAV_HEIGHT + 24,
        },
      ]}
      showsVerticalScrollIndicator={false}>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Daftar Pesanan</Text>
          <Text style={styles.headerSubtitle}>
            {currentUser.name} • {activeOrders.length} Pesanan Aktif
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addOrderBtn}
          activeOpacity={0.8}
          onPress={handleCreateBooking}
          accessibilityRole="button"
          accessibilityLabel="Buat Pesanan Baru">
          <Text style={styles.addOrderBtnText}>+ Pesan</Text>
        </TouchableOpacity>
      </View>

      <RequestState
        loading={isRefreshing && !syncError}
        errorMessage={syncError?.message}
        errorCode={syncError?.code}
        staleMessage={
          syncError && lastSyncAt
            ? `Data terakhir: ${new Date(lastSyncAt).toLocaleString('id-ID')}`
            : undefined
        }
        onRetry={() => void refresh()}
      />

      {/* ── Daftar Pesanan / Empty State ────────────────────────────────────── */}
      {displayedOrders.length === 0 && !syncError ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>Tidak ada pesanan aktif.</Text>
          <Text style={styles.emptySubtitle}>
            Pesanan yang sedang diproses atau dikerjakan akan muncul di sini.
          </Text>

          <TouchableOpacity
            style={styles.emptyActionBtn}
            activeOpacity={0.8}
            onPress={handleCreateBooking}
            accessibilityRole="button"
            accessibilityLabel="Pesan Layanan dari daftar pesanan">
            <Text style={styles.emptyActionBtnText}>Pesan Layanan Sekarang</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.ordersList}>
          {displayedOrders.map((order) => (
            <ActiveOrderCard
              key={order.id}
              order={order}
              onPress={handleOrderPress}
            />
          ))}
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ACareColors.slate50,
  },
  content: {
    paddingHorizontal: 16,
  },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: ACareColors.slate900,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: ACareColors.slate500,
    marginTop: 2,
  },
  addOrderBtn: {
    backgroundColor: ACareColors.primary,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    shadowColor: ACareColors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  addOrderBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: ACareColors.white,
  },

  // ── Orders List ─────────────────────────────────────────────────────────────
  ordersList: {
    gap: 0,
  },

  // ── Empty State ─────────────────────────────────────────────────────────────
  emptyState: {
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    borderStyle: 'dashed',
    marginTop: 10,
    gap: 8,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: ACareColors.slate800,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: ACareColors.slate500,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  emptyActionBtn: {
    backgroundColor: ACareColors.primary,
    borderRadius: 24,
    paddingVertical: 11,
    paddingHorizontal: 24,
    marginTop: 12,
    shadowColor: ACareColors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyActionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: ACareColors.white,
  },
});
