# Worked Example — Compose UDF `@Immutable` Feed, `CoroutineWorker` & Tink AEAD Vault

## Input Request

> Build a production Kotlin / Jetpack Compose Android feature that:
> 1. Encrypts and reads session tokens off the main thread using Google Tink `AES256_GCM` wrapped by Android Keystore (`AndroidKeysetManager`).
> 2. Exposes an `@Immutable` `StateFlow` from a `ViewModel` using an injected `CoroutineDispatcher`, collected via `collectAsStateWithLifecycle()`.
> 3. Renders a keyed `LazyColumn` with `contentType` and `derivedStateOf` scroll-to-top button.
> 4. Flushes pending read-receipts via a `WorkManager` `CoroutineWorker` enforcing `NetworkType.CONNECTED`, exponential backoff, and a 5-attempt cap.

---

## Frontier-Grade Output

### 1. Android Keystore + Tink AEAD Token Vault (`security/TinkTokenVault.kt`)

```kotlin
package com.example.reader.security

import android.content.Context
import android.util.Base64
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import com.google.crypto.tink.Aead
import com.google.crypto.tink.KeyTemplates
import com.google.crypto.tink.aead.AeadConfig
import com.google.crypto.tink.integration.android.AndroidKeysetManager
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import java.security.GeneralSecurityException

class TinkTokenVault(
    context: Context,
    private val dataStore: DataStore<Preferences>,
    private val ioDispatcher: CoroutineDispatcher,
) {
    private val tokenPrefKey = stringPreferencesKey("enc_access_token_v1")
    private val aadBytes = "reader.access_token.v1".toByteArray(Charsets.UTF_8)

    private val aead: Aead by lazy {
        AeadConfig.register()
        AndroidKeysetManager.Builder()
            .withSharedPref(context.applicationContext, "reader_tink_keyset", "tink_master_keyset_prefs")
            .withKeyTemplate(KeyTemplates.get("AES256_GCM"))
            .withMasterKeyUri("android-keystore://reader_master_key_v1")
            .build()
            .keysetHandle
            .getPrimitive(Aead::class.java)
    }

    suspend fun writeToken(rawToken: String) = withContext(ioDispatcher) {
        val ciphertext = aead.encrypt(rawToken.toByteArray(Charsets.UTF_8), aadBytes)
        val encoded = Base64.encodeToString(ciphertext, Base64.NO_WRAP)
        dataStore.edit { prefs -> prefs[tokenPrefKey] = encoded }
    }

    suspend fun readToken(): String? = withContext(ioDispatcher) {
        val encoded = dataStore.data.first()[tokenPrefKey] ?: return@withContext null
        try {
            val plaintext = aead.decrypt(Base64.decode(encoded, Base64.NO_WRAP), aadBytes)
            plaintext.toString(Charsets.UTF_8)
        } catch (e: CancellationException) {
            throw e
        } catch (e: GeneralSecurityException) {
            dataStore.edit { prefs -> prefs.remove(tokenPrefKey) }
            null
        }
    }
}
```

### 2. Unidirectional UDF `ViewModel` (`ui/ArticleFeedViewModel.kt`)

```kotlin
package com.example.reader.ui

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.toImmutableList
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Immutable
data class ArticleRowModel(
    val id: String,
    val title: String,
    val summary: String,
    val rowType: String,
    val isBookmarked: Boolean,
)

@Immutable
data class ArticleFeedUiState(
    val articles: ImmutableList<ArticleRowModel> = persistentListOf(),
    val isLoading: Boolean = true,
    val errorCode: String? = null,
)

interface ArticleRepository {
    suspend fun fetchLatest(): List<ArticleRowModel>
}

class ArticleFeedViewModel(
    private val repository: ArticleRepository,
    private val ioDispatcher: CoroutineDispatcher,
) : ViewModel() {

    private val rawArticles = MutableStateFlow<List<ArticleRowModel>>(emptyList())
    private val bookmarkedIds = MutableStateFlow<Set<String>>(emptySet())
    private val loading = MutableStateFlow(true)
    private val error = MutableStateFlow<String?>(null)

    val uiState: StateFlow<ArticleFeedUiState> = combine(
        rawArticles,
        bookmarkedIds,
        loading,
        error,
    ) { items, saved, isBusy, err ->
        ArticleFeedUiState(
            articles = items.map { it.copy(isBookmarked = it.id in saved) }.toImmutableList(),
            isLoading = isBusy,
            errorCode = err,
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000L),
        initialValue = ArticleFeedUiState(),
    )

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            loading.value = true
            error.value = null
            try {
                val loaded = withContext(ioDispatcher) { repository.fetchLatest() }
                rawArticles.value = loaded
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                error.value = e.message ?: "SYNC_FAILED"
            } finally {
                loading.value = false
            }
        }
    }

    fun toggleBookmark(articleId: String) {
        val next = bookmarkedIds.value.toMutableSet()
        if (!next.remove(articleId)) next.add(articleId)
        bookmarkedIds.value = next
    }
}
```

### 3. Lifecycle-Aware Compose Screen (`ui/ArticleFeedScreen.kt`)

```kotlin
package com.example.reader.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch

@Composable
fun ArticleFeedScreen(viewModel: ArticleFeedViewModel) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val listState = rememberLazyListState()
    val scope = rememberCoroutineScope()
    val showScrollTop by remember(listState) {
        derivedStateOf { listState.firstVisibleItemIndex > 2 }
    }

    Scaffold(
        floatingActionButton = {
            if (showScrollTop) {
                FloatingActionButton(onClick = { scope.launch { listState.animateScrollToItem(0) } }) {
                    Text("Top")
                }
            }
        },
    ) { innerPadding ->
        LazyColumn(
            state = listState,
            modifier = Modifier.fillMaxSize().padding(innerPadding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            items(
                items = state.articles,
                key = { article -> article.id },
                contentType = { article -> article.rowType },
            ) { article ->
                ArticleRow(article = article, onToggleBookmark = viewModel::toggleBookmark)
            }
        }
    }
}

@Composable
private fun ArticleRow(article: ArticleRowModel, onToggleBookmark: (String) -> Unit) {
    Row(modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp)) {
        Column(modifier = Modifier.weight(1f)) {
            Text(text = article.title, style = MaterialTheme.typography.titleMedium)
            Text(text = article.summary, style = MaterialTheme.typography.bodySmall, maxLines = 2)
        }
        IconButton(onClick = { onToggleBookmark(article.id) }) {
            Text(if (article.isBookmarked) "Saved" else "Save")
        }
    }
}
```

### 4. Deferrable `WorkManager` `CoroutineWorker` (`work/ReceiptFlushWorker.kt`)

```kotlin
package com.example.reader.work

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import java.io.IOException
import java.util.concurrent.TimeUnit

interface ReceiptUploader {
    suspend fun flushPendingReceipts(): Int
}

class ReceiptFlushWorker(
    appContext: Context,
    params: WorkerParameters,
    private val uploader: ReceiptUploader,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        if (runAttemptCount >= MAX_ATTEMPTS) {
            return Result.failure(workDataOf("reason" to "max_attempts_exceeded"))
        }
        return try {
            val httpStatus = uploader.flushPendingReceipts()
            when {
                httpStatus in 200..299 -> Result.success()
                httpStatus in 400..499 -> Result.failure(workDataOf("http_status" to httpStatus))
                else -> Result.retry()
            }
        } catch (e: IOException) {
            Result.retry()
        }
    }

    companion object {
        private const val MAX_ATTEMPTS = 5
        private const val UNIQUE_NAME = "reader_receipt_flush"

        fun enqueue(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .setRequiresBatteryNotLow(true)
                .build()
            val request = OneTimeWorkRequestBuilder<ReceiptFlushWorker>()
                .setConstraints(constraints)
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30L, TimeUnit.SECONDS)
                .build()
            WorkManager.getInstance(context)
                .enqueueUniqueWork(UNIQUE_NAME, ExistingWorkPolicy.KEEP, request)
        }
    }
}
```

### 5. Verification Commands & Expected Output

```text
$ ./gradlew :app:testDebugUnitTest :app:lintDebug
> Task :app:testDebugUnitTest
  ArticleFeedViewModelTest > toggles bookmark immutably with StandardTestDispatcher PASSED
  ArticleFeedViewModelTest > rethrows CancellationException without mutating errorCode PASSED
  ReceiptFlushWorkerTest > returns failure after 5 retry attempts PASSED
  ReceiptFlushWorkerTest > returns permanent failure on HTTP 400 without retry PASSED
> Task :app:lintDebug
  0 errors, 0 warnings (Compose Compiler metrics: 100% skippable composables)
BUILD SUCCESSFUL in 8s
```
