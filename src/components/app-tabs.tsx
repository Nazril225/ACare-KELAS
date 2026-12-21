import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { Colors, ACareColors } from '@/constants/theme';

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={ACareColors.primaryLight}
      tintColor={ACareColors.primary}
      labelVisibilityMode="labeled"
      labelStyle={{
        default: { fontSize: 10 },
        selected: { color: ACareColors.primary, fontSize: 10 },
      }}>

      {/* ── Tab 1: Home ──────────────────────────────────── */}
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="house"
          md="home"
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      {/* ── Tab 2: Pesanan ───────────────────────────────── */}
      <NativeTabs.Trigger name="orders">
        <NativeTabs.Trigger.Label>Pesanan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="list.bullet.rectangle.portrait"
          md="receipt_long"
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      {/* ── Tab 3: Riwayat ───────────────────────────────── */}
      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Label>Riwayat</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="clock.arrow.circlepath"
          md="history"
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      {/* ── Tab 4: Akun (Profil + Pengaturan digabung) ─── */}
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Akun</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="person"
          md="person"
          renderingMode="template"
        />
      </NativeTabs.Trigger>

    </NativeTabs>
  );
}
