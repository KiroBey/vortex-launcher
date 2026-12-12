//! Yerel kütüphane veritabanı (JSON), görsel içe aktarma ve ücretsiz oyun indirme.

use serde::Serialize;
use serde_json::Value;
use std::fs;
use std::io::{Read, Write};
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager};

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

fn now_nanos() -> u128 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0)
}

/// library.json içeriğini döndürür; dosya yoksa `null`.
#[tauri::command]
pub fn load_library(app: AppHandle) -> Result<Value, String> {
    let path = data_dir(&app)?.join("library.json");
    if !path.exists() {
        return Ok(Value::Null);
    }
    let src = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    match serde_json::from_str::<Value>(&src) {
        Ok(v) => Ok(v),
        Err(_) => {
            // Bozuk dosyayı yedekle, sıfırdan başla.
            let _ = fs::rename(&path, path.with_extension(format!("broken-{}.json", now_nanos())));
            Ok(Value::Null)
        }
    }
}

/// Kütüphaneyi atomik olarak (geçici dosya + rename) kaydeder.
#[tauri::command]
pub fn save_library(app: AppHandle, data: Value) -> Result<(), String> {
    let dir = data_dir(&app)?;
    let tmp = dir.join("library.json.tmp");
    let json = serde_json::to_string_pretty(&data).map_err(|e| e.to_string())?;
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, dir.join("library.json")).map_err(|e| e.to_string())?;
    Ok(())
}

/// Seçilen kapak / arka plan görselini uygulama klasörüne kopyalar ve yeni yolu döndürür.
#[tauri::command]
pub fn import_image(app: AppHandle, path: String) -> Result<String, String> {
    let src = PathBuf::from(&path);
    let ext = crate::util::ext_lower(&src);
    if !["png", "jpg", "jpeg", "webp", "gif", "bmp", "avif"].contains(&ext.as_str()) {
        return Err("Desteklenmeyen görsel biçimi.".into());
    }
    let media = data_dir(&app)?.join("media");
    fs::create_dir_all(&media).map_err(|e| e.to_string())?;
    let dest = media.join(format!("{}.{}", now_nanos(), ext));
    fs::copy(&src, &dest).map_err(|e| format!("Görsel kopyalanamadı: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct DownloadProgress {
    id: String,
    received: u64,
    total: u64,
}

/// Ücretsiz / açık kaynak bir oyunu HTTPS üzerinden indirir.
/// Dosya: <İndirilenler>/NexusLauncher/<dosya>; ilerleme `download-progress` olayıyla bildirilir.
#[tauri::command]
pub async fn download_game(app: AppHandle, id: String, url: String, file_name: String) -> Result<String, String> {
    if !url.starts_with("https://") {
        return Err("Yalnızca HTTPS indirmelerine izin verilir.".into());
    }
    let safe: String = file_name
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'))
        .collect();
    if safe.is_empty() || safe.starts_with('.') {
        return Err("Geçersiz dosya adı.".into());
    }
    let base = app
        .path()
        .download_dir()
        .or_else(|_| app.path().app_data_dir())
        .map_err(|e| e.to_string())?;
    let dir = base.join("NexusLauncher");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let dest = dir.join(&safe);

    tauri::async_runtime::spawn_blocking(move || -> Result<String, String> {
        let resp = ureq::get(&url)
            .set("User-Agent", "NexusLauncher/0.1")
            .call()
            .map_err(|e| format!("İndirme başarısız: {e}"))?;
        let total: u64 = resp.header("Content-Length").and_then(|v| v.parse().ok()).unwrap_or(0);
        let mut reader = resp.into_reader();
        let part = dest.with_extension("part");
        let mut file = fs::File::create(&part).map_err(|e| e.to_string())?;
        let mut buf = vec![0u8; 64 * 1024];
        let mut received: u64 = 0;
        let mut last_emit: u64 = 0;
        loop {
            let n = reader.read(&mut buf).map_err(|e| e.to_string())?;
            if n == 0 {
                break;
            }
            file.write_all(&buf[..n]).map_err(|e| e.to_string())?;
            received += n as u64;
            if received - last_emit > 512 * 1024 {
                last_emit = received;
                let _ = app.emit("download-progress", DownloadProgress { id: id.clone(), received, total });
            }
        }
        file.flush().map_err(|e| e.to_string())?;
        drop(file);
        fs::rename(&part, &dest).map_err(|e| e.to_string())?;
        let _ = app.emit("download-progress", DownloadProgress { id, received, total: received });
        Ok(dest.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
