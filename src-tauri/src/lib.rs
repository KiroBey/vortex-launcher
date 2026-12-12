mod artwork;
mod battery;
mod compat;
mod emulators;
mod launcher;
mod library;
mod scanner;
mod util;

use tauri::Manager;

/// Çalışılan işletim sistemini döndürür ("macos" | "windows" | "linux").
#[tauri::command]
fn get_platform() -> &'static str {
    if cfg!(target_os = "macos") {
        "macos"
    } else if cfg!(target_os = "windows") {
        "windows"
    } else {
        "linux"
    }
}

/// Kurulu oyunları (Steam, Epic, .app paketleri, oyun klasörleri) tarar.
#[tauri::command]
async fn scan_games() -> Result<Vec<scanner::ScannedGame>, String> {
    tauri::async_runtime::spawn_blocking(scanner::scan_all)
        .await
        .map_err(|e| e.to_string())
}

/// Steam Store API + Epic Games Store GraphQL API üzerinden güncel kapak ve arka plan çeker.
#[tauri::command]
async fn fetch_game_artwork(title: String) -> Result<artwork::ArtworkResult, String> {
    tauri::async_runtime::spawn_blocking(move || artwork::fetch_artwork_blocking(&title))
        .await
        .map_err(|e| e.to_string())
}

/// Steam / Epic / Roblox kurulu mu kontrol eder.
#[tauri::command]
fn detect_clients() -> artwork::ClientStatus {
    artwork::detect_clients()
}

/// macOS: Whisky / CrossOver uyumluluk katmanlarını algılar.
#[tauri::command]
fn detect_compat_layers() -> Vec<compat::CompatLayer> {
    compat::detect()
}

/// Kurulu emülatörleri algılar.
#[tauri::command]
fn detect_emulators() -> Vec<emulators::Emulator> {
    emulators::detect()
}

/// Ultra-hızlı asenkron oyun başlatıcı (tokio::process::Command).
#[tauri::command]
async fn launch_game(app: tauri::AppHandle, request: launcher::LaunchRequest) -> Result<String, String> {
    launcher::launch(app, request).await
}

/// Medya uygulamalarını (YouTube, Netflix, Disney+, Twitch, Spotify vb.) konsol uygulama penceresinde başlatır.
#[tauri::command]
async fn launch_media_app(app: tauri::AppHandle, url: String, app_mode: bool) -> Result<String, String> {
    launcher::launch_media(app, url, app_mode).await
}

#[tauri::command]
fn get_battery() -> battery::BatteryStatus {
    battery::status()
}

#[tauri::command]
fn toggle_fullscreen(window: tauri::WebviewWindow) -> Result<bool, String> {
    let fs = window.is_fullscreen().map_err(|e| e.to_string())?;
    window.set_fullscreen(!fs).map_err(|e| e.to_string())?;
    Ok(!fs)
}

#[tauri::command]
fn quit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Ok(dir) = app.path().app_data_dir() {
                let _ = std::fs::create_dir_all(dir.join("media"));
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_platform,
            scan_games,
            fetch_game_artwork,
            detect_clients,
            detect_compat_layers,
            detect_emulators,
            launch_game,
            launch_media_app,
            get_battery,
            toggle_fullscreen,
            quit_app,
            library::load_library,
            library::save_library,
            library::import_image,
            library::download_game,
        ])
        .run(tauri::generate_context!())
        .expect("Vortex Launcher başlatılırken hata oluştu");
}
