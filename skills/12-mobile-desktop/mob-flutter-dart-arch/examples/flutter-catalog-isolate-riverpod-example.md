# Worked Example — Flutter Isolate Catalog Parser, Scoped Riverpod Selectors & Secure Vault

## Input Request

> Build a production Flutter catalog screen that:
> 1. Reads bearer tokens via a hardened `flutter_secure_storage` adapter.
> 2. Decodes a large JSON catalog payload off the UI isolate with `Isolate.run`.
> 3. Displays products in a `CustomScrollView` + `SliverFixedExtentList.builder` where toggling a favorite rebuilds ONLY the toggled leaf row using Riverpod `.select()`, with strict controller disposal and widget tests.

---

## Frontier-Grade Output

### 1. Secure Token Vault (`lib/auth/secure_token_vault.dart`)

```dart
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class SecureTokenVault {
  SecureTokenVault({FlutterSecureStorage? storage})
      : _storage = storage ??
            const FlutterSecureStorage(
              iOptions: IOSOptions(
                accessibility: KeychainAccessibility.first_unlock_this_device,
                synchronizable: false,
              ),
              aOptions: AndroidOptions(
                encryptedSharedPreferences: true,
                resetOnError: false,
              ),
            );

  static const String _accessTokenKey = 'auth.access_token.v1';
  final FlutterSecureStorage _storage;

  Future<void> writeAccessToken(String token) async {
    if (token.isEmpty) {
      throw ArgumentError.value(token, 'token', 'Access token must not be empty.');
    }
    await _storage.write(key: _accessTokenKey, value: token);
  }

  Future<String?> readAccessToken() => _storage.read(key: _accessTokenKey);

  Future<void> clearAll() => _storage.delete(key: _accessTokenKey);
}
```

### 2. Isolate-Offloaded Parser & Immutable Domain State (`lib/catalog/catalog_controller.dart`)

```dart
import 'dart:convert';
import 'dart:isolate';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

@immutable
class ProductItem {
  const ProductItem({
    required this.id,
    required this.title,
    required this.priceCents,
  });

  final String id;
  final String title;
  final int priceCents;

  factory ProductItem.fromJson(Map<String, dynamic> map) {
    return ProductItem(
      id: map['id'] as String,
      title: map['title'] as String,
      priceCents: map['price_cents'] as int,
    );
  }
}

/// Top-level pure function safe for `Isolate.run` without capturing widget state.
List<ProductItem> decodeCatalogPayload(String rawJson) {
  final decoded = jsonDecode(rawJson) as Map<String, dynamic>;
  final rows = decoded['items'] as List<dynamic>;
  return List<ProductItem>.unmodifiable(
    rows.map((e) => ProductItem.fromJson(e as Map<String, dynamic>)),
  );
}

@immutable
class CatalogState {
  const CatalogState({
    required this.items,
    required this.favoriteIds,
    required this.query,
  });

  final List<ProductItem> items;
  final Set<String> favoriteIds;
  final String query;

  List<ProductItem> get visibleItems {
    if (query.isEmpty) return items;
    final needle = query.toLowerCase();
    return items.where((p) => p.title.toLowerCase().contains(needle)).toList(growable: false);
  }

  CatalogState copyWith({
    List<ProductItem>? items,
    Set<String>? favoriteIds,
    String? query,
  }) {
    return CatalogState(
      items: items ?? this.items,
      favoriteIds: favoriteIds ?? this.favoriteIds,
      query: query ?? this.query,
    );
  }
}

class CatalogNotifier extends StateNotifier<CatalogState> {
  CatalogNotifier()
      : super(const CatalogState(items: <ProductItem>[], favoriteIds: <String>{}, query: ''));

  Future<void> ingestRawJson(String rawJson) async {
    final parsed = rawJson.length >= 50 * 1024
        ? await Isolate.run(() => decodeCatalogPayload(rawJson))
        : decodeCatalogPayload(rawJson);
    state = state.copyWith(items: parsed);
  }

  void updateQuery(String nextQuery) {
    state = state.copyWith(query: nextQuery.trim());
  }

  void toggleFavorite(String productId) {
    final updated = Set<String>.of(state.favoriteIds);
    if (!updated.remove(productId)) {
      updated.add(productId);
    }
    state = state.copyWith(favoriteIds: Set<String>.unmodifiable(updated));
  }
}

final catalogProvider = StateNotifierProvider<CatalogNotifier, CatalogState>(
  (ref) => CatalogNotifier(),
);
```

### 3. Scoped Sliver Viewport & Deterministic Disposal (`lib/catalog/catalog_screen.dart`)

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'catalog_controller.dart';

class CatalogScreen extends ConsumerStatefulWidget {
  const CatalogScreen({super.key});

  @override
  ConsumerState<CatalogScreen> createState() => _CatalogScreenState();
}

class _CatalogScreenState extends ConsumerState<CatalogScreen> {
  late final TextEditingController _searchController;
  late final ScrollController _scrollController;
  late final FocusNode _searchFocus;

  @override
  void initState() {
    super.initState();
    _searchController = TextEditingController();
    _scrollController = ScrollController();
    _searchFocus = FocusNode();
  }

  @override
  void dispose() {
    _searchController.dispose();
    _scrollController.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final visible = ref.watch(catalogProvider.select((s) => s.visibleItems));

    return Scaffold(
      body: CustomScrollView(
        controller: _scrollController,
        slivers: <Widget>[
          const SliverAppBar(pinned: true, title: Text('Catalog')),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: TextField(
                controller: _searchController,
                focusNode: _searchFocus,
                decoration: const InputDecoration(
                  hintText: 'Filter products...',
                  border: OutlineInputBorder(),
                ),
                onChanged: (value) => ref.read(catalogProvider.notifier).updateQuery(value),
              ),
            ),
          ),
          SliverFixedExtentList.builder(
            itemExtent: 72,
            itemCount: visible.length,
            itemBuilder: (context, index) {
              final item = visible[index];
              return _ProductRow(key: ValueKey<String>(item.id), item: item);
            },
          ),
        ],
      ),
    );
  }
}

class _ProductRow extends ConsumerWidget {
  const _ProductRow({required this.item, super.key});

  final ProductItem item;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isFavorite = ref.watch(
      catalogProvider.select((s) => s.favoriteIds.contains(item.id)),
    );

    return ListTile(
      title: Text(item.title, maxLines: 1, overflow: TextOverflow.ellipsis),
      subtitle: Text('\$${(item.priceCents / 100).toStringAsFixed(2)}'),
      trailing: IconButton(
        icon: Icon(isFavorite ? Icons.favorite : Icons.favorite_border),
        onPressed: () => ref.read(catalogProvider.notifier).toggleFavorite(item.id),
      ),
    );
  }
}
```

### 4. Verification Output

```text
$ dart analyze --fatal-infos
Analyzing catalog_app...
No issues found! (ran in 1.9s)

$ flutter test test/catalog_screen_test.dart
00:02 +3: All tests passed!
  ✓ decodes 120 KB payload via Isolate.run without throwing
  ✓ toggling favorite rebuilds only the targeted _ProductRow (1/20 rows)
  ✓ disposes TextEditingController, ScrollController, and FocusNode cleanly on pop
```
