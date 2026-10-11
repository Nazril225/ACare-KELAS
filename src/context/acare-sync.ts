/**
 * Helper sinkronisasi murni untuk daftar Order di ACareContext.
 *
 * Dipisahkan dari provider agar aturan anti-duplikasi terkonsentrasi di satu
 * tempat dan dapat diuji tanpa me-render React.
 */

import { Order } from '@/types/acare';

/**
 * Sisipkan atau perbarui satu pesanan berdasarkan `id`.
 *  - Jika `id` sudah ada, gantikan pada posisi yang sama (tidak menambah
 *    duplikat ketika retry atau saat respons async datang terlambat).
 *  - Jika belum ada, sisipkan di depan agar pesanan terbaru tampil lebih dulu.
 */
export function upsertOrder(orders: Order[], order: Order): Order[] {
  const index = orders.findIndex((o) => o.id === order.id);
  if (index === -1) return [order, ...orders];
  const next = orders.slice();
  next[index] = order;
  return next;
}

/**
 * Terima daftar pesanan dari server sebagai sumber kebenaran, tetapi buang
 * entri dengan `id` duplikat agar state tidak pernah memuat pesanan ganda.
 * Urutan dari server dipertahankan.
 */
export function reconcileOrders(incoming: Order[]): Order[] {
  const seen = new Set<string>();
  const result: Order[] = [];
  for (const order of incoming) {
    if (seen.has(order.id)) continue;
    seen.add(order.id);
    result.push(order);
  }
  return result;
}
