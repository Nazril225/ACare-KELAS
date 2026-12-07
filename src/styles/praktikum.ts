/**
 * EXTERNAL STYLING — Modul 1.
 *
 * Style dipisahkan dari komponen agar file layar tetap fokus pada logika/JSX.
 * Dipakai oleh `src/app/(acare)/praktikum/modul1.tsx` dan halaman praktikum
 * lain yang membutuhkan gaya dasar yang sama.
 */

import { StyleSheet } from 'react-native';

import { ACareColors } from '@/constants/theme';

export const praktikumStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ACareColors.slate50,
  },
  content: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 14,
    gap: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  sectionNote: {
    fontSize: 12,
    color: ACareColors.slate500,
    lineHeight: 17,
  },
  bodyText: {
    fontSize: 13,
    color: ACareColors.slate700,
    lineHeight: 19,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: ACareColors.slate500,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    borderWidth: 1,
    borderColor: ACareColors.slate300,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: ACareColors.slate900,
    backgroundColor: ACareColors.slate50,
  },
  primaryButton: {
    backgroundColor: ACareColors.primary,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: ACareColors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryButton: {
    backgroundColor: ACareColors.primaryLight,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ACareColors.accent,
  },
  secondaryButtonText: {
    color: ACareColors.primaryDark,
    fontSize: 12,
    fontWeight: '800',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  divider: {
    height: 1,
    backgroundColor: ACareColors.slate100,
    marginVertical: 2,
  },
  pill: {
    backgroundColor: ACareColors.slate100,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '700',
    color: ACareColors.slate600,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: ACareColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: 130,
    borderRadius: 12,
    backgroundColor: ACareColors.slate100,
  },
  horizontalList: {
    gap: 8,
    paddingRight: 8,
  },
  miniCard: {
    width: 150,
    backgroundColor: ACareColors.slate50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 10,
    gap: 4,
  },
  miniTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  miniPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: ACareColors.primaryDark,
  },
  footerNote: {
    fontSize: 11,
    color: ACareColors.slate400,
    lineHeight: 16,
    textAlign: 'center',
    paddingBottom: 8,
  },
});
