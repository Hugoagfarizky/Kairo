use notify::{Event, RecommendedWatcher, RecursiveMode, Watcher};
use serde::Serialize;
use serde_json::{json, Value};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

const DATA_FILENAME: &str = "data.json";

struct SyncState {
    last_self_write_ms: Arc<AtomicU64>,
    _watcher: Mutex<Option<RecommendedWatcher>>,
}

#[derive(Serialize)]
struct SaveResult {
    ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ExportResult {
    canceled: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    file_path: Option<String>,
}

#[derive(Serialize)]
struct ImportResult {
    canceled: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    data: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

fn now_millis() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn resolve_app_dir(app_name: &str) -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        if let Some(appdata) = std::env::var_os("APPDATA") {
            return PathBuf::from(appdata).join(app_name);
        }
        if let Some(profile) = std::env::var_os("USERPROFILE") {
            return PathBuf::from(profile)
                .join("AppData")
                .join("Roaming")
                .join(app_name);
        }
    }

    #[cfg(target_os = "macos")]
    {
        if let Some(home) = std::env::var_os("HOME") {
            return PathBuf::from(home)
                .join("Library")
                .join("Application Support")
                .join(app_name);
        }
    }

    #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
    {
        if let Some(xdg) = std::env::var_os("XDG_CONFIG_HOME") {
            return PathBuf::from(xdg).join(app_name);
        }
        if let Some(home) = std::env::var_os("HOME") {
            return PathBuf::from(home).join(".config").join(app_name);
        }
    }

    PathBuf::from(".").join(app_name)
}

fn resolve_data_file_path() -> PathBuf {
    if let Some(custom) = std::env::var_os("KAIRO_DATA_PATH") {
        return PathBuf::from(custom);
    }
    resolve_app_dir("Kairo").join(DATA_FILENAME)
}

fn migrate_legacy_data_if_needed(target: &Path) {
    if target.exists() {
        return;
    }
    let legacy = resolve_app_dir("RepoChecklist").join(DATA_FILENAME);
    if !legacy.exists() {
        return;
    }
    if let Some(parent) = target.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let _ = fs::copy(&legacy, target);
}

fn default_app_data() -> Value {
    json!({
        "version": 1,
        "items": [],
        "settings": {
            "theme": "light",
            "displayName": "Developer"
        }
    })
}

fn read_data_from_path(path: &Path) -> Value {
    match fs::read_to_string(path) {
        Ok(raw) => serde_json::from_str::<Value>(&raw)
            .ok()
            .filter(|v| v.get("items").and_then(|i| i.as_array()).is_some())
            .unwrap_or_else(default_app_data),
        Err(_) => default_app_data(),
    }
}

fn write_data_atomic(path: &Path, data: &Value) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let serialized = serde_json::to_string_pretty(data).map_err(|e| e.to_string())?;
    let tmp_path = path.with_extension(format!("{}.tmp", now_millis()));
    fs::write(&tmp_path, serialized).map_err(|e| e.to_string())?;
    fs::rename(&tmp_path, path).map_err(|e| {
        let _ = fs::remove_file(&tmp_path);
        e.to_string()
    })
}

fn is_valid_http_url(raw: &str) -> bool {
    let lower = raw.trim().to_ascii_lowercase();
    lower.starts_with("https://") || lower.starts_with("http://")
}

#[tauri::command]
fn load_data() -> Value {
    let path = resolve_data_file_path();
    migrate_legacy_data_if_needed(&path);
    read_data_from_path(&path)
}

#[tauri::command]
fn save_data(data: Value, state: State<'_, SyncState>) -> SaveResult {
    let path = resolve_data_file_path();
    state.last_self_write_ms.store(now_millis(), Ordering::SeqCst);
    let res = write_data_atomic(&path, &data);
    state.last_self_write_ms.store(now_millis(), Ordering::SeqCst);
    match res {
        Ok(()) => SaveResult {
            ok: true,
            error: None,
        },
        Err(err) => SaveResult {
            ok: false,
            error: Some(err),
        },
    }
}

#[tauri::command]
fn get_data_path() -> String {
    resolve_data_file_path().to_string_lossy().into_owned()
}

#[tauri::command]
fn open_external(app: AppHandle, url: String) -> SaveResult {
    let trimmed = url.trim();
    if !is_valid_http_url(trimmed) {
        return SaveResult {
            ok: false,
            error: Some("URL harus diawali http:// atau https://".into()),
        };
    }
    match app.opener().open_url(trimmed, None::<&str>) {
        Ok(()) => SaveResult {
            ok: true,
            error: None,
        },
        Err(err) => SaveResult {
            ok: false,
            error: Some(err.to_string()),
        },
    }
}

#[tauri::command]
async fn export_backup(app: AppHandle, data: Value) -> ExportResult {
    let result = tauri::async_runtime::spawn_blocking(move || {
        let picked = app
            .dialog()
            .file()
            .set_title("Export Backup Kairo")
            .set_file_name("kairo-backup.json")
            .add_filter("JSON Backup", &["json"])
            .blocking_save_file();

        let Some(file_path) = picked else {
            return ExportResult {
                canceled: true,
                file_path: None,
            };
        };

        match file_path.into_path() {
            Ok(path_buf) => {
                if let Ok(serialized) = serde_json::to_string_pretty(&data) {
                    if fs::write(&path_buf, serialized).is_ok() {
                        return ExportResult {
                            canceled: false,
                            file_path: Some(path_buf.to_string_lossy().into_owned()),
                        };
                    }
                }
                ExportResult {
                    canceled: true,
                    file_path: None,
                }
            }
            Err(_) => ExportResult {
                canceled: true,
                file_path: None,
            },
        }
    })
    .await;

    result.unwrap_or(ExportResult {
        canceled: true,
        file_path: None,
    })
}

#[tauri::command]
async fn import_backup(app: AppHandle) -> ImportResult {
    let result = tauri::async_runtime::spawn_blocking(move || {
        let picked = app
            .dialog()
            .file()
            .set_title("Import Backup Kairo")
            .add_filter("JSON Backup", &["json"])
            .blocking_pick_file();

        let Some(file_path) = picked else {
            return ImportResult {
                canceled: true,
                data: None,
                error: None,
            };
        };

        match file_path.into_path() {
            Ok(path_buf) => match fs::read_to_string(&path_buf) {
                Ok(raw) => match serde_json::from_str::<Value>(&raw) {
                    Ok(parsed) => ImportResult {
                        canceled: false,
                        data: Some(parsed),
                        error: None,
                    },
                    Err(err) => ImportResult {
                        canceled: false,
                        data: None,
                        error: Some(format!("JSON tidak valid: {err}")),
                    },
                },
                Err(err) => ImportResult {
                    canceled: false,
                    data: None,
                    error: Some(err.to_string()),
                },
            },
            Err(err) => ImportResult {
                canceled: false,
                data: None,
                error: Some(err.to_string()),
            },
        }
    })
    .await;

    result.unwrap_or(ImportResult {
        canceled: true,
        data: None,
        error: None,
    })
}

fn start_external_watcher(
    app: AppHandle,
    last_self_write_ms: Arc<AtomicU64>,
) -> Option<RecommendedWatcher> {
    let data_path = resolve_data_file_path();
    let dir = data_path.parent()?.to_path_buf();
    let _ = fs::create_dir_all(&dir);

    let last_emit_ms = Arc::new(AtomicU64::new(0));
    let watched_data_path = data_path.clone();

    let mut watcher = notify::recommended_watcher(move |res: notify::Result<Event>| {
        let Ok(event) = res else { return };
        let affects_data = event.paths.is_empty()
            || event.paths.iter().any(|p| {
                p.file_name()
                    .and_then(|n| n.to_str())
                    .map(|n| n.eq_ignore_ascii_case(DATA_FILENAME))
                    .unwrap_or(false)
            });
        if !affects_data {
            return;
        }

        let now = now_millis();
        let last_self = last_self_write_ms.load(Ordering::SeqCst);
        if now.saturating_sub(last_self) < 550 {
            return;
        }

        let prev_emit = last_emit_ms.swap(now, Ordering::SeqCst);
        if now.saturating_sub(prev_emit) < 180 {
            return;
        }

        let app_clone = app.clone();
        let path_clone = watched_data_path.clone();
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(140));
            let fresh = read_data_from_path(&path_clone);
            let _ = app_clone.emit("kairo:data-changed", fresh);
        });
    })
    .ok()?;

    watcher.watch(&dir, RecursiveMode::NonRecursive).ok()?;
    Some(watcher)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let data_path = resolve_data_file_path();
    migrate_legacy_data_if_needed(&data_path);

    let last_self_write_ms = Arc::new(AtomicU64::new(0));
    let sync_state = SyncState {
        last_self_write_ms: Arc::clone(&last_self_write_ms),
        _watcher: Mutex::new(None),
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .manage(sync_state)
        .setup(move |app| {
            let watcher = start_external_watcher(
                app.handle().clone(),
                Arc::clone(&last_self_write_ms),
            );
            if let Ok(mut guard) = app.state::<SyncState>()._watcher.lock() {
                *guard = watcher;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_data,
            save_data,
            get_data_path,
            open_external,
            export_backup,
            import_backup
        ])
        .run(tauri::generate_context!())
        .expect("error while running Kairo desktop application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_http_urls_only() {
        assert!(is_valid_http_url("https://github.com/Hugoagfarizky/Kairo"));
        assert!(is_valid_http_url("http://localhost:5173"));
        assert!(!is_valid_http_url("file:///C:/Windows/win.ini"));
        assert!(!is_valid_http_url("javascript:alert(1)"));
    }

    #[test]
    fn writes_and_reads_json_atomically() {
        let dir = std::env::temp_dir().join(format!("kairo-rust-test-{}", now_millis()));
        let file = dir.join("data.json");

        let payload = json!({
            "version": 1,
            "items": [{ "id": "1", "name": "Endless Dungeon" }],
            "settings": { "theme": "dark", "displayName": "Hugo" }
        });

        write_data_atomic(&file, &payload).expect("atomic write should succeed");
        let loaded = read_data_from_path(&file);
        assert_eq!(loaded["items"][0]["name"], "Endless Dungeon");
        assert_eq!(loaded["settings"]["theme"], "dark");

        let _ = fs::remove_dir_all(&dir);
    }
}
