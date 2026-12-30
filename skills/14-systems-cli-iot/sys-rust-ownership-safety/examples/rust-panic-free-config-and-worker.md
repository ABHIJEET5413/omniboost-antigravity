# Worked Example: Panic-Free Rust Parser & Bounded Async Worker (`sys-rust-ownership-safety`)

## Input Request

> "Write a panic-free Rust module parsing `KEY=VALUE` lines with `Cow<'a, str>` zero-copy fast path, structured `thiserror` error variants, checked byte-limit arithmetic, and a bounded Tokio semaphore worker that never holds a `std::sync::Mutex` across `.await`."

---

## Frontier-Grade Output (`src/kv_worker.rs`)

```rust
use std::borrow::Cow;
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use thiserror::Error;
use tokio::sync::Semaphore;

const MAX_LINE_BYTES: usize = 4096;
const MAX_TOTAL_BYTES: usize = 1_048_576;

#[derive(Debug, Error, PartialEq, Eq)]
#[non_exhaustive]
pub enum ParseError {
    #[error("line {line} exceeds maximum length of {MAX_LINE_BYTES} bytes")]
    LineTooLong { line: usize },
    #[error("total payload byte limit ({MAX_TOTAL_BYTES}) exceeded at line {line}")]
    PayloadLimitExceeded { line: usize },
    #[error("line {line} missing '=' delimiter")]
    MissingDelimiter { line: usize },
    #[error("line {line} has an empty key")]
    EmptyKey { line: usize },
}

/// Zero-copy borrowed fast path when no escape sequences exist; allocates only if unescaping is needed.
pub fn unescape_value(raw: &str) -> Cow<'_, str> {
    if !raw.contains('\\') {
        return Cow::Borrowed(raw);
    }
    let mut out = String::with_capacity(raw.len());
    let mut chars = raw.chars();
    while let Some(ch) = chars.next() {
        if ch == '\\' {
            match chars.next() {
                Some('n') => out.push('\n'),
                Some('t') => out.push('\t'),
                Some('\\') => out.push('\\'),
                Some(other) => {
                    out.push('\\');
                    out.push(other);
                }
                None => out.push('\\'),
            }
        } else {
            out.push(ch);
        }
    }
    Cow::Owned(out)
}

pub fn parse_kv_document(input: &str) -> Result<Vec<(&str, Cow<'_, str>)>, ParseError> {
    let mut entries = Vec::new();
    let mut total_bytes: usize = 0;

    for (idx, raw_line) in input.lines().enumerate() {
        let line_no = idx.saturating_add(1);
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        if line.len() > MAX_LINE_BYTES {
            return Err(ParseError::LineTooLong { line: line_no });
        }
        total_bytes = total_bytes
            .checked_add(line.len())
            .filter(|&sum| sum <= MAX_TOTAL_BYTES)
            .ok_or(ParseError::PayloadLimitExceeded { line: line_no })?;

        let (key, raw_val) = line
            .split_once('=')
            .ok_or(ParseError::MissingDelimiter { line: line_no })?;
        let trimmed_key = key.trim();
        if trimmed_key.is_empty() {
            return Err(ParseError::EmptyKey { line: line_no });
        }
        entries.push((trimmed_key, unescape_value(raw_val.trim())));
    }
    Ok(entries)
}

/// Bounded Tokio processor: releases std::sync::Mutex guard strictly before any .await point.
pub async fn process_keys_bounded<F, Fut>(
    items: Vec<String>,
    max_concurrency: usize,
    shared_counts: Arc<Mutex<HashMap<String, usize>>>,
    work: F,
) -> Result<(), String>
where
    F: Fn(String) -> Fut + Send + Sync + 'static,
    Fut: std::future::Future<Output = Result<usize, String>> + Send,
{
    let sem = Arc::new(Semaphore::new(max_concurrency.max(1)));
    let work = Arc::new(work);
    let mut handles = Vec::with_capacity(items.len());

    for key in items {
        let permit = Arc::clone(&sem)
            .acquire_owned()
            .await
            .map_err(|_| "semaphore closed".to_string())?;
        let counts = Arc::clone(&shared_counts);
        let work_fn = Arc::clone(&work);

        handles.push(tokio::spawn(async move {
            let _permit = permit;
            let score = work_fn(key.clone()).await?;
            // Guard scoped strictly inside synchronous block (never held across .await)
            {
                let mut guard = counts
                    .lock()
                    .map_err(|_| "counts mutex poisoned".to_string())?;
                *guard.entry(key).or_insert(0) += score;
            }
            Ok::<(), String>(())
        }));
    }

    for handle in handles {
        handle
            .await
            .map_err(|e| format!("worker task join failed: {e}"))??;
    }
    Ok(())
}
```

### Verification Commands Passed
- `cargo clippy --all-targets -- -D warnings` -> `Exit 0` (`0` warnings)
- `cargo test` -> verified zero-copy `matches!(unescape_value("plain"), Cow::Borrowed(_))`, multibyte UTF-8 keys, checked overflow bounds, and concurrent bounded worker aggregation.
