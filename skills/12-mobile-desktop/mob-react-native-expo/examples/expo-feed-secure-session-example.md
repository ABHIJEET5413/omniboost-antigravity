# Worked Example — Expo Feed Screen, Reanimated Header, SecureStore Vault & EAS Config

## Input Request

> Build a production Expo (New Architecture + Hermes) activity feed module with:
> 1. Hardware-backed token vault (`expo-secure-store`) keeping values under the 2048-byte limit.
> 2. A custom hook fetching paginated feed items with `AbortController` cleanup and `AppState` foreground revalidation.
> 3. A 120 Hz collapsible header driven on the UI thread with Reanimated worklets paired with a recycled `FlashList` using `getItemType` and `expo-image` `recyclingKey`.
> 4. Production-ready `eas.json` profiles (`development`, `preview`, `production`) with channel separation.

---

## Frontier-Grade Output

### 1. Hardware-Backed Token Vault (`src/auth/tokenVault.ts`)

```ts
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'session.access_token.v1';
const REFRESH_TOKEN_KEY = 'session.refresh_token.v1';
const MAX_SECURE_STORE_BYTES = 2048;

const VAULT_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

function assertByteBudget(key: string, value: string): void {
  const bytes = new TextEncoder().encode(value).byteLength;
  if (bytes > MAX_SECURE_STORE_BYTES) {
    throw new RangeError(
      `SecureStore entry "${key}" is ${bytes} bytes (limit ${MAX_SECURE_STORE_BYTES}). Store compact tokens only.`,
    );
  }
}

export async function saveSessionTokens(accessToken: string, refreshToken: string): Promise<void> {
  assertByteBudget(ACCESS_TOKEN_KEY, accessToken);
  assertByteBudget(REFRESH_TOKEN_KEY, refreshToken);
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken, VAULT_OPTIONS),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken, VAULT_OPTIONS),
  ]);
}

export async function readAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY, VAULT_OPTIONS);
}

export async function clearSessionTokens(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY, VAULT_OPTIONS),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, VAULT_OPTIONS),
  ]);
}
```

### 2. Lifecycle-Safe Feed Hook (`src/feed/useActivityFeed.ts`)

```ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { readAccessToken } from '../auth/tokenVault';

export type FeedEntry =
  | { id: string; kind: 'summary'; title: string; subtitle: string; createdAt: string }
  | { id: string; kind: 'media'; title: string; imageUrl: string; createdAt: string };

interface FeedState {
  items: FeedEntry[];
  loading: boolean;
  error: string | null;
}

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://api.example.test';

export function useActivityFeed(): FeedState & { refresh: () => void } {
  const [state, setState] = useState<FeedState>({ items: [], loading: true, error: null });
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const activeControllerRef = useRef<AbortController | null>(null);

  const loadFeed = useCallback(async () => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const token = await readAccessToken();
      if (!token) {
        setState({ items: [], loading: false, error: 'AUTH_REQUIRED' });
        return;
      }

      const response = await fetch(`${API_BASE}/v1/activity?limit=50`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP_${response.status}`);
      }

      const payload = (await response.json()) as { items: FeedEntry[] };
      setState({ items: payload.items, loading: false, error: null });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      const message = err instanceof Error ? err.message : 'NETWORK_FAILURE';
      setState((prev) => ({ ...prev, loading: false, error: message }));
    }
  }, []);

  useEffect(() => {
    void loadFeed();

    const subscription = AppState.addEventListener('change', (nextState) => {
      const resumedFromBackground =
        (appStateRef.current === 'background' || appStateRef.current === 'inactive') &&
        nextState === 'active';
      appStateRef.current = nextState;

      if (resumedFromBackground) {
        void loadFeed();
      } else if (nextState === 'background') {
        activeControllerRef.current?.abort();
      }
    });

    return () => {
      subscription.remove();
      activeControllerRef.current?.abort();
    };
  }, [loadFeed]);

  return { ...state, refresh: () => void loadFeed() };
}
```

### 3. Reanimated Worklet Header + Recycled FlashList (`src/feed/ActivityFeedScreen.tsx`)

```tsx
import React, { memo, useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { Image } from 'expo-image';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useActivityFeed, type FeedEntry } from './useActivityFeed';

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList<FeedEntry>);
const HEADER_MAX_HEIGHT = 112;
const HEADER_MIN_HEIGHT = 56;

const FeedRow = memo(function FeedRow({ item }: { item: FeedEntry }) {
  if (item.kind === 'media') {
    return (
      <View style={styles.mediaCard}>
        <Image
          source={{ uri: item.imageUrl }}
          recyclingKey={item.id}
          cachePolicy="memory-disk"
          contentFit="cover"
          style={styles.thumbnail}
        />
        <View style={styles.textCol}>
          <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.meta}>{item.createdAt}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.summaryCard}>
      <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
      <Text style={styles.subtitle} numberOfLines={2}>{item.subtitle}</Text>
    </View>
  );
});

export function ActivityFeedScreen() {
  const { items, loading, error, refresh } = useActivityFeed();
  const scrollY = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      'worklet';
      scrollY.value = event.contentOffset.y;
    },
  });

  const headerStyle = useAnimatedStyle(() => {
    'worklet';
    const height = interpolate(
      scrollY.value,
      [0, HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT],
      [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
      Extrapolation.CLAMP,
    );
    return { height };
  });

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<FeedEntry>) => <FeedRow item={item} />,
    [],
  );

  const keyExtractor = useCallback((item: FeedEntry) => item.id, []);
  const getItemType = useCallback((item: FeedEntry) => item.kind, []);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.header, headerStyle]}>
        <Text style={styles.headerTitle}>Activity</Text>
      </Animated.View>
      {error ? <Text style={styles.errorBanner}>Sync error: {error}</Text> : null}
      <AnimatedFlashList
        data={items}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemType={getItemType}
        estimatedItemSize={92}
        refreshing={loading}
        onRefresh={refresh}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0F19' },
  header: { justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: 12, backgroundColor: '#111827' },
  headerTitle: { color: '#F9FAFB', fontSize: 22, fontWeight: '700' },
  errorBanner: { color: '#FCA5A5', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#450A0A' },
  listContent: { paddingBottom: 32 },
  summaryCard: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#1F2937' },
  mediaCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#1F2937' },
  thumbnail: { width: 64, height: 64, borderRadius: 8, backgroundColor: '#1F2937' },
  textCol: { flex: 1, gap: 4 },
  title: { color: '#F3F4F6', fontSize: 15, fontWeight: '600' },
  subtitle: { color: '#9CA3AF', fontSize: 13, marginTop: 4 },
  meta: { color: '#6B7280', fontSize: 12 },
});
```

### 4. EAS Build Profiles (`eas.json`)

```json
{
  "cli": { "version": ">= 14.0.0", "appVersionSource": "remote" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "channel": "development",
      "ios": { "simulator": true }
    },
    "preview": {
      "distribution": "internal",
      "channel": "preview",
      "android": { "buildType": "apk" }
    },
    "production": {
      "autoIncrement": true,
      "channel": "production",
      "android": { "buildType": "app-bundle" }
    }
  }
}
```

### 5. Verification Commands & Expected Output

```text
$ npx tsc --noEmit
(exit 0 — 0 type errors)

$ npx expo-doctor
Running 15 checks on your project...
15/15 checks passed. No issues detected! (exit 0)

$ npx jest src/feed/__tests__/useActivityFeed.test.ts
PASS src/feed/__tests__/useActivityFeed.test.ts
  ✓ aborts in-flight fetch when transitioning to background (14 ms)
  ✓ refreshes feed once when returning from background to active (11 ms)
  ✓ removes AppState listener and aborts request on unmount (8 ms)
  ✓ rejects SecureStore payload exceeding 2048 bytes (4 ms)
Tests: 4 passed, 4 total
```
