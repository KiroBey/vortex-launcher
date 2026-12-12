//! Ultra-hızlı asenkron (tokio::process::Command) Cross-Platform oyun başlatma motoru.
//!
//! - Oyun tetiklendiği anda arayüz bloke olmadan milisaniyeler içinde başlatılır.
//! - Oyun açılırken Vortex Launcher penceresi otomatik uyku/simge durumuna alınır.
//! - Oyun kapandığında Vortex Launcher anında tam ekrana geri döner ve oynama süresini kaydeder.

use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::time::Instant;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_opener::OpenerExt;
use tokio::process::{Child, Command};

#[derive(Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct LaunchRequest {
    pub id: String,
    pub kind: String,
    pub target: String,
    #[serde(default)]
    pub args: Vec<String>,
    pub emulator: Option<String>,
    /// "auto" | "whisky" | "crossover"
    #[allow(dead_code)]
    pub compat: Option<String>,
    #[allow(dead_code)]
    pub compat_bottle: Option<String>,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct SessionEvent {
    pub id: String,
    /// "started" | "ended"
    pub state: String,
    pub seconds: u64,
}

/// Güvenlik: yalnızca bilinen oyun istemcisi protokollerine izin ver.
const ALLOWED_SCHEMES: &[&str] = &[
    "steam", "com.epicgames.launcher", "roblox", "roblox-player", "https", "http", "heroic",
    "battlenet", "uplay", "ubisoft", "origin", "origin2", "eaapp", "link2ea", "goggalaxy", "itchio",
    "minecraft", "xbox", "ms-xbl", "ms-gamingoverlay", "riotclient", "openemu",
];

/// Windows: yeni açılacak oyunun Vortex penceresinin önünde (foreground) odak almasına izin verir.
#[cfg(target_os = "windows")]
fn allow_foreground(pid: Option<u32>) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{AllowSetForegroundWindow, ASFW_ANY};
    unsafe {
        AllowSetForegroundWindow(pid.unwrap_or(ASFW_ANY));
    }
}

#[cfg(not(target_os = "windows"))]
fn allow_foreground(_pid: Option<u32>) {}

fn sleep_launcher(app: &AppHandle) {
    allow_foreground(None);
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_always_on_top(false);
        let _ = win.set_fullscreen(false);
        let _ = win.minimize();
    }
}

fn wake_launcher(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.set_fullscreen(true);
        let _ = win.set_focus();
    }
}

pub async fn launch(app: AppHandle, req: LaunchRequest) -> Result<String, String> {
    if req.target.trim().is_empty() {
        return Err("Başlatma hedefi boş.".into());
    }
    match req.kind.as_str() {
        "url" => launch_url(&app, &req).await,
        "app" => launch_app(&app, &req).await,
        "exe" => launch_exe(&app, &req).await,
        "rom" => launch_rom(&app, &req).await,
        "file" => open_path(&app, &req.target),
        other => Err(format!("Bilinmeyen başlatma türü: {other}")),
    }
}

/// Windows/macOS'ta boş `roblox-player:` protokolü RobloxPlayerBeta'yı arka planda kilitli bıraktığı için
/// kurulu en güncel `RobloxPlayerBeta.exe` (veya macOS `Roblox.app`) doğrudan argümansız başlatılır.
async fn launch_roblox_native(app: &AppHandle, req: &LaunchRequest) -> Result<String, String> {
    #[cfg(target_os = "windows")]
    {
        let mut search_roots: Vec<PathBuf> = Vec::new();
        if let Ok(local) = std::env::var("LOCALAPPDATA") {
            search_roots.push(PathBuf::from(local).join("Roblox").join("Versions"));
        }
        search_roots.push(PathBuf::from(r"C:\Program Files (x86)\Roblox\Versions"));
        search_roots.push(PathBuf::from(r"C:\Program Files\Roblox\Versions"));

        let mut best: Option<(std::time::SystemTime, PathBuf)> = None;
        for root in search_roots {
            if let Ok(entries) = std::fs::read_dir(&root) {
                for entry in entries.flatten() {
                    let exe = entry.path().join("RobloxPlayerBeta.exe");
                    if exe.exists() {
                        let mtime = std::fs::metadata(&exe)
                            .and_then(|m| m.modified())
                            .unwrap_or(std::time::UNIX_EPOCH);
                        if best.as_ref().map(|(t, _)| mtime > *t).unwrap_or(true) {
                            best = Some((mtime, exe));
                        }
                    }
                }
            }
        }

        if let Some((_, exe)) = best {
            let mut cmd = Command::new(&exe);
            if let Some(dir) = exe.parent() {
                cmd.current_dir(dir);
            }
            let child = cmd
                .spawn()
                .map_err(|e| format!("RobloxPlayerBeta.exe başlatılamadı: {e}"))?;
            track_async(app, req.id.clone(), child);
            return Ok("roblox-exe".into());
        }
    }

    #[cfg(target_os = "macos")]
    {
        let app_path = Path::new("/Applications/Roblox.app");
        if app_path.exists() {
            let child = Command::new("open")
                .arg("-W")
                .arg("-a")
                .arg(app_path)
                .spawn()
                .map_err(|e| format!("Roblox.app başlatılamadı: {e}"))?;
            track_async(app, req.id.clone(), child);
            return Ok("roblox-app".into());
        }
    }

    // Kurulu istemci bulunamazsa kırık boş protokol yerine resmi Roblox ana sayfasını aç.
    sleep_launcher(app);
    app.opener()
        .open_url("https://www.roblox.com/home", None::<&str>)
        .map_err(|e| format!("Roblox açılamadı: {e}"))?;
    Ok("roblox-web".into())
}

async fn launch_url(app: &AppHandle, req: &LaunchRequest) -> Result<String, String> {
    let url = req.target.trim();
    let scheme = url.split(':').next().unwrap_or("").trim().to_lowercase();
    if !ALLOWED_SCHEMES.contains(&scheme.as_str()) {
        return Err(format!("İzin verilmeyen protokol: {scheme}:"));
    }
    // Boş `roblox-player:` / `roblox:` Windows'ta arka planda kilitli süreç bırakır — yerel istemciyi doğrudan aç!
    if matches!(scheme.as_str(), "roblox-player" | "roblox") && !url.contains("launchmode:") {
        return launch_roblox_native(app, req).await;
    }
    // Oyun protokolü tetiklenmeden önce launcher'ı arka plana alıp odağı serbest bırak.
    if req.id != "store-url" && !matches!(scheme.as_str(), "http" | "https") {
        sleep_launcher(app);
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|e| format!("Protokol açılamadı ({scheme}): {e}"))?;
    Ok("url".into())
}

fn open_path(app: &AppHandle, path: &str) -> Result<String, String> {
    if !Path::new(path).exists() {
        return Err(format!("Dosya bulunamadı: {path}"));
    }
    app.opener()
        .open_path(path, None::<&str>)
        .map_err(|e| format!("Dosya açılamadı: {e}"))?;
    Ok("file".into())
}

/// Asenkron süreç takibi: oyun başladığında launcher simge durumuna geçer,
/// oyun kapandığında anında tam ekrana geri döner ve oynama süresini bildirir.
fn track_async(app: &AppHandle, id: String, mut child: Child) {
    let app = app.clone();
    let pid = child.id();
    sleep_launcher(&app);
    if let Some(p) = pid {
        allow_foreground(Some(p));
    }
    let _ = app.emit(
        "game-session",
        SessionEvent { id: id.clone(), state: "started".into(), seconds: 0 },
    );
    tokio::spawn(async move {
        let start = Instant::now();
        let _ = child.wait().await;
        let seconds = start.elapsed().as_secs();
        wake_launcher(&app);
        let _ = app.emit(
            "game-session",
            SessionEvent { id, state: "ended".into(), seconds },
        );
    });
}

// ---------------------------------------------------------------------------
// .app (macOS)
// ---------------------------------------------------------------------------
#[cfg(target_os = "macos")]
async fn launch_app(app: &AppHandle, req: &LaunchRequest) -> Result<String, String> {
    if req.target.contains('/') && !Path::new(&req.target).exists() {
        return Err(format!("Uygulama bulunamadı: {}", req.target));
    }
    let mut cmd = Command::new("open");
    cmd.arg("-W").arg("-a").arg(&req.target);
    if !req.args.is_empty() {
        cmd.arg("--args").args(&req.args);
    }
    let child = cmd.spawn().map_err(|e| format!("Uygulama başlatılamadı: {e}"))?;
    track_async(app, req.id.clone(), child);
    Ok("app".into())
}

#[cfg(not(target_os = "macos"))]
async fn launch_app(app: &AppHandle, req: &LaunchRequest) -> Result<String, String> {
    launch_exe(app, req).await
}

// ---------------------------------------------------------------------------
// .exe
// ---------------------------------------------------------------------------
async fn launch_exe(app: &AppHandle, req: &LaunchRequest) -> Result<String, String> {
    let path = PathBuf::from(&req.target);
    if !path.exists() {
        return Err(format!("Dosya bulunamadı: {}", req.target));
    }

    #[cfg(target_os = "macos")]
    {
        if crate::util::ext_lower(&path) == "exe" {
            return launch_with_compat(app, req).await;
        }
    }

    let mut cmd = Command::new(&path);
    cmd.args(&req.args);
    if let Some(dir) = path.parent() {
        cmd.current_dir(dir);
    }
    #[cfg(target_os = "windows")]
    {
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x0000_0200;
        cmd.creation_flags(CREATE_NEW_PROCESS_GROUP);
    }
    sleep_launcher(app);
    match cmd.spawn() {
        Ok(child) => {
            track_async(app, req.id.clone(), child);
            Ok("exe".into())
        }
        #[cfg(target_os = "windows")]
        Err(e) if e.raw_os_error() == Some(740) => {
            sleep_launcher(app);
            open_path(app, &req.target)
        }
        Err(e) => {
            wake_launcher(app);
            Err(format!("Başlatılamadı: {e}"))
        }
    }
}

/// macOS: Windows .exe oyunlarını Whisky veya CrossOver üzerinden asenkron çalıştırır.
#[cfg(target_os = "macos")]
async fn launch_with_compat(app: &AppHandle, req: &LaunchRequest) -> Result<String, String> {
    let layers = crate::compat::detect();
    if layers.is_empty() {
        return Err("Bu Windows oyununu çalıştırmak için Whisky veya CrossOver kurulu olmalı.".into());
    }
    let pref = req.compat.clone().unwrap_or_else(|| "auto".into());
    let layer = layers.iter().find(|l| l.id == pref).unwrap_or(&layers[0]);
    let bottle = req.compat_bottle.clone().filter(|b| !b.is_empty());
    let app_path = Path::new(&layer.path);

    let mut cmd: Command;
    match (layer.id.as_str(), bottle) {
        ("whisky", Some(b)) if app_path.join("Contents/Resources/WhiskyCmd").exists() => {
            cmd = Command::new(app_path.join("Contents/Resources/WhiskyCmd"));
            cmd.arg("run").arg(b).arg(&req.target).args(&req.args);
        }
        ("crossover", b) if app_path.join("Contents/SharedSupport/CrossOver/bin/wine").exists() => {
            cmd = Command::new(app_path.join("Contents/SharedSupport/CrossOver/bin/wine"));
            if let Some(b) = b.or_else(|| layer.bottles.first().cloned()) {
                cmd.arg("--bottle").arg(b);
            }
            cmd.arg(&req.target).args(&req.args);
        }
        _ => {
            cmd = Command::new("open");
            cmd.arg("-W").arg("-a").arg(&layer.path).arg(&req.target);
        }
    }
    if let Some(dir) = Path::new(&req.target).parent() {
        cmd.current_dir(dir);
    }
    let child = cmd.spawn().map_err(|e| format!("{} ile başlatılamadı: {e}", layer.name))?;
    track_async(app, req.id.clone(), child);
    Ok(layer.id.clone())
}

// ---------------------------------------------------------------------------
// ROM + emülatör
// ---------------------------------------------------------------------------
async fn launch_rom(app: &AppHandle, req: &LaunchRequest) -> Result<String, String> {
    let emu = req
        .emulator
        .clone()
        .filter(|e| !e.trim().is_empty())
        .ok_or("Bu ROM için bir emülatör seçilmemiş. Oyunu düzenleyip emülatör seçin.")?;
    if !Path::new(&req.target).exists() {
        return Err(format!("ROM dosyası bulunamadı: {}", req.target));
    }
    if !Path::new(&emu).exists() {
        return Err(format!("Emülatör bulunamadı: {emu}"));
    }

    let mut cmd: Command;
    #[cfg(target_os = "macos")]
    {
        if emu.to_lowercase().ends_with(".app") {
            cmd = Command::new("open");
            cmd.arg("-W").arg("-a").arg(&emu);
            if req.args.is_empty() {
                cmd.arg(&req.target);
            } else {
                cmd.arg("--args").args(&req.args).arg(&req.target);
            }
        } else {
            cmd = Command::new(&emu);
            cmd.args(&req.args).arg(&req.target);
        }
    }
    #[cfg(not(target_os = "macos"))]
    {
        cmd = Command::new(&emu);
        cmd.args(&req.args).arg(&req.target);
        if let Some(dir) = Path::new(&emu).parent() {
            cmd.current_dir(dir);
        }
    }
    let child = cmd.spawn().map_err(|e| format!("Emülatör başlatılamadı: {e}"))?;
    track_async(app, req.id.clone(), child);
    Ok("rom".into())
}

// ---------------------------------------------------------------------------
// Medya Uygulamaları (YouTube, Netflix, Disney+, Twitch, Spotify vb.)
// ---------------------------------------------------------------------------
pub async fn launch_media(app: AppHandle, url: String, app_mode: bool) -> Result<String, String> {
    let trimmed = url.trim();
    if !(trimmed.starts_with("https://") || trimmed.starts_with("http://")) {
        return Err("Yalnızca güvenli http/https medya adresleri açılabilir.".into());
    }

    sleep_launcher(&app);

    if app_mode {
        #[cfg(target_os = "windows")]
        {
            let mut candidates: Vec<PathBuf> = vec![
                PathBuf::from(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
                PathBuf::from(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
                PathBuf::from(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
                PathBuf::from(r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"),
            ];
            if let Ok(local) = std::env::var("LOCALAPPDATA") {
                candidates.push(PathBuf::from(&local).join(r"Google\Chrome\Application\chrome.exe"));
                candidates.push(PathBuf::from(&local).join(r"BraveSoftware\Brave-Browser\Application\brave.exe"));
            }
            for bin in candidates {
                if bin.exists() {
                    let mut cmd = Command::new(&bin);
                    cmd.arg(format!("--app={trimmed}")).arg("--start-maximized");
                    if let Ok(child) = cmd.spawn() {
                        allow_foreground(child.id());
                        return Ok("app-window".into());
                    }
                }
            }
        }

        #[cfg(target_os = "macos")]
        {
            let candidates = [
                "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
                "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
            ];
            for bin in candidates {
                if Path::new(bin).exists() {
                    let mut cmd = Command::new(bin);
                    cmd.arg(format!("--app={trimmed}"));
                    if cmd.spawn().is_ok() {
                        return Ok("app-window".into());
                    }
                }
            }
        }
    }

    app.opener()
        .open_url(trimmed, None::<&str>)
        .map_err(|e| format!("Medya uygulaması açılamadı: {e}"))?;
    Ok("browser".into())
}
