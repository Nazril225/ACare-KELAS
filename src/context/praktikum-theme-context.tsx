/**
 * Context demo Modul 2 — `createContext` + `useContext`.
 *
 * Context ini sengaja dibuat kecil dan hanya dipakai oleh halaman-halaman
 * `/praktikum`, sehingga tidak mengganggu `ACareProvider` yang menangani
 * autentikasi dan data ACare.
 */

import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

export type PraktikumAccent = 'sky' | 'teal' | 'amber';

interface PraktikumThemeValue {
  /** Nama aksen yang sedang aktif. */
  accent: PraktikumAccent;
  /** Warna siap pakai untuk style dinamis. */
  accentColor: string;
  /** Mengganti aksen secara langsung. */
  setAccent: (accent: PraktikumAccent) => void;
  /** Mengganti aksen ke pilihan berikutnya (dipakai tombol demo). */
  cycleAccent: () => void;
}

const ACCENT_COLORS: Record<PraktikumAccent, string> = {
  sky: '#0284C7',
  teal: '#0F766E',
  amber: '#B45309',
};

const ACCENT_ORDER: PraktikumAccent[] = ['sky', 'teal', 'amber'];

const PraktikumThemeContext = createContext<PraktikumThemeValue | null>(null);

export function PraktikumThemeProvider({ children }: { children: ReactNode }) {
  const [accent, setAccent] = useState<PraktikumAccent>('sky');

  const value = useMemo<PraktikumThemeValue>(
    () => ({
      accent,
      accentColor: ACCENT_COLORS[accent],
      setAccent,
      cycleAccent: () => {
        setAccent((current) => {
          const currentIndex = ACCENT_ORDER.indexOf(current);
          return ACCENT_ORDER[(currentIndex + 1) % ACCENT_ORDER.length];
        });
      },
    }),
    [accent]
  );

  return (
    <PraktikumThemeContext.Provider value={value}>
      {children}
    </PraktikumThemeContext.Provider>
  );
}

/** Hook pembungkus `useContext` agar pemakaian context lebih aman. */
export function usePraktikumTheme(): PraktikumThemeValue {
  const value = useContext(PraktikumThemeContext);
  if (!value) {
    throw new Error('usePraktikumTheme harus dipakai di dalam PraktikumThemeProvider.');
  }
  return value;
}

export { ACCENT_COLORS, ACCENT_ORDER, PraktikumThemeContext };
