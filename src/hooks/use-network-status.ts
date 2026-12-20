/**
 * Status koneksi perangkat — Sprint 05 / Week 6.
 *
 * Memakai `expo-network` (pengganti NetInfo di Expo SDK): status awal dibaca
 * dengan `getNetworkStateAsync`, lalu perubahan didengar lewat
 * `addNetworkStateListener`. Listener dilepas saat komponen unmount agar tidak
 * ada kebocoran. Ini deteksi NYATA, berbeda dengan simulasi di menu akun.
 */

import * as Network from 'expo-network';
import { useEffect, useState } from 'react';

export interface NetworkStatus {
  /** Status awal sudah selesai dibaca (hindari klaim offline sebelum tahu). */
  ready: boolean;
  isConnected: boolean;
  /** `null` bila perangkat belum melaporkan keterjangkauan internet. */
  isInternetReachable: boolean | null;
  /** Mis. `WIFI`, `CELLULAR`, `NONE`; `null` bila tidak diketahui. */
  type: string | null;
}

export function useNetworkStatus(): NetworkStatus {
  const [state, setState] = useState<Network.NetworkState>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    void Network.getNetworkStateAsync()
      .then((current) => {
        if (mounted) {
          setState(current);
          setReady(true);
        }
      })
      .catch(() => {
        if (mounted) setReady(true);
      });

    const subscription = Network.addNetworkStateListener((next) => {
      if (mounted) setState(next);
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return {
    ready,
    isConnected: state.isConnected === true,
    isInternetReachable: state.isInternetReachable ?? null,
    type: state.type ?? null,
  };
}
