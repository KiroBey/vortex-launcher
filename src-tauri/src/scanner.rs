//! Kurulu oyun tarayıcısı.
//!  - Steam  (macOS + Windows): libraryfolders.vdf + appmanifest_*.acf
//!  - Epic   (macOS + Windows): Manifests/*.item
//!  - macOS : /Applications ve ~/Applications içindeki oyun .app paketleri
//!  - Windows: Roblox + standart oyun klasörleri (C:\Games, D:\Games ...)

use crate::util::{self, stable_id, vdf_get, vdf_pairs};
use serde::Serialize;
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ScannedGame {
    pub id: String,
    pub title: String,
    /// "url" | "app" | "exe"
    pub kind: String,
    pub target: String,
    /// "steam" | "epic" | "app" | "folder"
    pub source: String,
    pub cover: Option<String>,
    pub hero: Option<String>,
    pub logo: Option<String>,
    pub install_path: Option<String>,
}

pub fn scan_all() -> Vec<ScannedGame> {
    let mut all = Vec::new();
    all.extend(steam::scan());
    all.extend(epic::scan());
    #[cfg(target_os = "macos")]
    all.extend(mac_apps::scan());
    #[cfg(target_os = "windows")]
    all.extend(win_folders::scan());

    let mut seen = HashSet::new();
    all.retain(|g| seen.insert(g.id.clone()));
    all.sort_by(|a, b| a.title.to_lowercase().cmp(&b.title.to_lowercase()));
    all
}

// ---------------------------------------------------------------------------
// STEAM
// ---------------------------------------------------------------------------
mod steam {
    use super::*;

    /// Oyun olmayan Steam araçları (redistributable, runtime vs.)
    const IGNORED_APPIDS: &[&str] = &[
        "228980", "1070560", "1391110", "1628350", "1493710", "1826330", "2180100", "250820",
        "1007", "1161040", "1113280", "1245040", "1420170", "961940", "858280",
    ];
    const IGNORED_NAME_PARTS: &[&str] = &[
        "redistributable", "steamworks", "proton", "steam linux runtime", "steamvr",
        "dedicated server", "sdk",
    ];

    pub fn roots() -> Vec<PathBuf> {
        let mut r: Vec<PathBuf> = Vec::new();
        #[cfg(target_os = "macos")]
        if let Some(h) = util::home() {
            r.push(h.join("Library/Application Support/Steam"));
        }
        #[cfg(target_os = "windows")]
        {
            if let Some(p) = registry_steam_path() {
                r.push(p);
            }
            r.push(PathBuf::from(r"C:\Program Files (x86)\Steam"));
            r.push(PathBuf::from(r"C:\Program Files\Steam"));
        }
        #[cfg(target_os = "linux")]
        if let Some(h) = util::home() {
            r.push(h.join(".steam/steam"));
            r.push(h.join(".local/share/Steam"));
        }
        let mut seen = HashSet::new();
        r.into_iter()
            .filter(|p| p.exists())
            .filter(|p| seen.insert(p.to_string_lossy().to_lowercase()))
            .collect()
    }

    #[cfg(target_os = "windows")]
    fn registry_steam_path() -> Option<PathBuf> {
        let mut cmd = std::process::Command::new("reg");
        cmd.args(["query", r"HKCU\Software\Valve\Steam", "/v", "SteamPath"]);
        util::hide_console(&mut cmd);
        let out = cmd.output().ok()?;
        let text = String::from_utf8_lossy(&out.stdout);
        for line in text.lines() {
            if let Some(idx) = line.find("REG_SZ") {
                let p = line[idx + 6..].trim();
                if !p.is_empty() {
                    return Some(PathBuf::from(p.replace('/', "\\")));
                }
            }
        }
        None
    }

    fn library_folders(root: &Path) -> Vec<PathBuf> {
        let mut libs = vec![root.to_path_buf()];
        for vdf in [
            root.join("steamapps").join("libraryfolders.vdf"),
            root.join("config").join("libraryfolders.vdf"),
        ] {
            if let Ok(src) = fs::read_to_string(&vdf) {
                for (k, v) in vdf_pairs(&src) {
                    if k.eq_ignore_ascii_case("path") {
                        libs.push(PathBuf::from(v));
                    }
                }
            }
        }
        let mut seen = HashSet::new();
        libs.into_iter()
            .filter(|p| seen.insert(p.to_string_lossy().to_lowercase()))
            .collect()
    }

    pub fn art(appid: &str) -> (Option<String>, Option<String>, Option<String>) {
        let base = format!("https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{appid}");
        (
            Some(format!("{base}/library_600x900_2x.jpg")),
            Some(format!("{base}/library_hero.jpg")),
            Some(format!("{base}/logo.png")),
        )
    }

    pub fn scan() -> Vec<ScannedGame> {
        let mut out = Vec::new();
        for root in roots() {
            for lib in library_folders(&root) {
                let steamapps = lib.join("steamapps");
                let Ok(rd) = fs::read_dir(&steamapps) else { continue };
                for entry in rd.flatten() {
                    let path = entry.path();
                    let name = path.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
                    if !(name.starts_with("appmanifest_") && name.ends_with(".acf")) {
                        continue;
                    }
                    let Ok(src) = fs::read_to_string(&path) else { continue };
                    let pairs = vdf_pairs(&src);
                    let (Some(appid), Some(title)) = (vdf_get(&pairs, "appid"), vdf_get(&pairs, "name")) else {
                        continue;
                    };
                    let lower = title.to_lowercase();
                    if IGNORED_APPIDS.contains(&appid) || IGNORED_NAME_PARTS.iter().any(|p| lower.contains(p)) {
                        continue;
                    }
                    let install = vdf_get(&pairs, "installdir")
                        .map(|d| steamapps.join("common").join(d).to_string_lossy().to_string());
                    let (cover, hero, logo) = art(appid);
                    out.push(ScannedGame {
                        id: format!("steam-{appid}"),
                        title: title.to_string(),
                        kind: "url".into(),
                        target: format!("steam://rungameid/{appid}"),
                        source: "steam".into(),
                        cover,
                        hero,
                        logo,
                        install_path: install,
                    });
                }
            }
        }
        out
    }
}

// ---------------------------------------------------------------------------
// EPIC GAMES
// ---------------------------------------------------------------------------
mod epic {
    use super::*;

    fn manifest_dirs() -> Vec<PathBuf> {
        let mut v = Vec::new();
        #[cfg(target_os = "windows")]
        {
            let pd = std::env::var("ProgramData").unwrap_or_else(|_| r"C:\ProgramData".into());
            v.push(PathBuf::from(pd).join(r"Epic\EpicGamesLauncher\Data\Manifests"));
        }
        #[cfg(target_os = "macos")]
        if let Some(h) = util::home() {
            v.push(h.join("Library/Application Support/Epic/EpicGamesLauncher/Data/Manifests"));
        }
        v
    }

    pub fn scan() -> Vec<ScannedGame> {
        let mut out = Vec::new();
        for dir in manifest_dirs() {
            let Ok(rd) = fs::read_dir(&dir) else { continue };
            for entry in rd.flatten() {
                let path = entry.path();
                if util::ext_lower(&path) != "item" {
                    continue;
                }
                let Ok(src) = fs::read_to_string(&path) else { continue };
                let Ok(json) = serde_json::from_str::<serde_json::Value>(&src) else { continue };
                let s = |k: &str| json.get(k).and_then(|v| v.as_str()).unwrap_or("").to_string();
                if json.get("bIsIncompleteInstall").and_then(|v| v.as_bool()).unwrap_or(false) {
                    continue;
                }
                if let Some(cats) = json.get("AppCategories").and_then(|v| v.as_array()) {
                    if !cats.iter().any(|c| c.as_str() == Some("games")) {
                        continue;
                    }
                }
                let (title, app, ns, item) = (s("DisplayName"), s("AppName"), s("CatalogNamespace"), s("CatalogItemId"));
                if title.is_empty() || app.is_empty() {
                    continue;
                }
                let target = if !ns.is_empty() && !item.is_empty() {
                    format!("com.epicgames.launcher://apps/{ns}%3A{item}%3A{app}?action=launch&silent=true")
                } else {
                    format!("com.epicgames.launcher://apps/{app}?action=launch&silent=true")
                };
                let install = s("InstallLocation");
                out.push(ScannedGame {
                    id: format!("epic-{}", app.to_lowercase()),
                    title,
                    kind: "url".into(),
                    target,
                    source: "epic".into(),
                    cover: None,
                    hero: None,
                    logo: None,
                    install_path: if install.is_empty() { None } else { Some(install) },
                });
            }
        }
        out
    }
}

// ---------------------------------------------------------------------------
// macOS .app PAKETLERİ
// ---------------------------------------------------------------------------
#[cfg(target_os = "macos")]
mod mac_apps {
    use super::*;

    /// Kategori bilgisi olmasa da oyun/launcher olarak kabul edilen uygulamalar.
    const KNOWN: &[&str] = &[
        "roblox", "roblox player", "steam", "minecraft", "minecraft launcher", "epic games launcher",
        "battle.net", "league of legends", "riot client", "heroic", "prism launcher", "gog galaxy",
        "ea app", "ubisoft connect", "geforcenow", "geforce now", "chess", "world of warcraft",
        "hearthstone", "lutris", "itch",
    ];
    /// Emülatör ve uyumluluk katmanları kendi sekmelerinde gösterilir.
    const EXCLUDED: &[&str] = &[
        "whisky", "crossover", "retroarch", "openemu", "dolphin", "ppsspp", "pcsx2", "duckstation",
        "mgba", "ryujinx", "rpcs3", "melonds", "xemu", "game center",
    ];

    fn category(app: &Path) -> Option<String> {
        let plist = app.join("Contents").join("Info.plist");
        let v = plist::Value::from_file(plist).ok()?;
        v.as_dictionary()?
            .get("LSApplicationCategoryType")?
            .as_string()
            .map(|s| s.to_lowercase())
    }

    pub fn scan() -> Vec<ScannedGame> {
        let mut dirs = vec![PathBuf::from("/Applications"), PathBuf::from("/Applications/Games")];
        if let Some(h) = util::home() {
            dirs.push(h.join("Applications"));
            dirs.push(h.join("Applications/Games"));
        }
        let mut out = Vec::new();
        for dir in dirs {
            let Ok(rd) = fs::read_dir(&dir) else { continue };
            for entry in rd.flatten() {
                let path = entry.path();
                if util::ext_lower(&path) != "app" {
                    continue;
                }
                let name = util::file_stem(&path);
                let lower = name.to_lowercase();
                if EXCLUDED.iter().any(|e| lower.contains(e)) {
                    continue;
                }
                let is_game = KNOWN.contains(&lower.as_str())
                    || category(&path).map(|c| c.contains("games")).unwrap_or(false);
                if !is_game {
                    continue;
                }
                let target = path.to_string_lossy().to_string();
                out.push(ScannedGame {
                    id: stable_id("app", &target),
                    title: name,
                    kind: "app".into(),
                    target: target.clone(),
                    source: "app".into(),
                    cover: None,
                    hero: None,
                    logo: None,
                    install_path: Some(target),
                });
            }
        }
        out
    }
}

// ---------------------------------------------------------------------------
// WINDOWS STANDART OYUN KLASÖRLERİ
// ---------------------------------------------------------------------------
#[cfg(target_os = "windows")]
mod win_folders {
    use super::*;

    const EXCLUDED_EXE: &[&str] = &[
        "unins", "setup", "install", "crash", "redist", "vcredist", "vc_redist", "dxsetup",
        "dotnet", "update", "helper", "report", "easyanticheat", "be_service", "battleye",
        "cefprocess", "webhelper", "ue4prereq", "prereq", "config", "launcherpatcher",
    ];

    fn normalize(s: &str) -> String {
        s.chars().filter(|c| c.is_alphanumeric()).collect::<String>().to_lowercase()
    }

    fn best_exe(dir: &Path) -> Option<PathBuf> {
        let folder = normalize(&util::file_stem(dir));
        let subdirs = ["", "Content", "Live", "bin", "bin64", "x64", r"bin\x64", r"Binaries\Win64", "Game"];
        let mut best: Option<(PathBuf, u64, bool)> = None;
        for sub in subdirs {
            let d = if sub.is_empty() { dir.to_path_buf() } else { dir.join(sub) };
            let Ok(rd) = fs::read_dir(&d) else { continue };
            for e in rd.flatten() {
                let p = e.path();
                if util::ext_lower(&p) != "exe" {
                    continue;
                }
                let stem = util::file_stem(&p).to_lowercase();
                if EXCLUDED_EXE.iter().any(|x| stem.contains(x)) {
                    continue;
                }
                let size = e.metadata().map(|m| m.len()).unwrap_or(0);
                let n = normalize(&stem);
                let matches = !n.is_empty() && (folder.contains(&n) || n.contains(&folder));
                let better = match &best {
                    None => true,
                    Some((_, bs, bm)) => (matches && !bm) || (matches == *bm && size > *bs),
                };
                if better {
                    best = Some((p, size, matches));
                }
            }
        }
        best.map(|(p, _, _)| p)
    }

    fn push_exe(out: &mut Vec<ScannedGame>, title: String, exe: PathBuf, install: &Path) {
        let target = exe.to_string_lossy().to_string();
        out.push(ScannedGame {
            id: stable_id("exe", &target),
            title,
            kind: "exe".into(),
            target,
            source: "folder".into(),
            cover: None,
            hero: None,
            logo: None,
            install_path: Some(install.to_string_lossy().to_string()),
        });
    }

    pub fn scan() -> Vec<ScannedGame> {
        let mut out = Vec::new();

        // Roblox (oyuncu istemcisi LOCALAPPDATA altında sürüm klasörlerinde yaşar)
        if let Ok(la) = std::env::var("LOCALAPPDATA") {
            let versions = PathBuf::from(la).join(r"Roblox\Versions");
            if let Ok(rd) = fs::read_dir(&versions) {
                for e in rd.flatten() {
                    let exe = e.path().join("RobloxPlayerBeta.exe");
                    if exe.exists() {
                        push_exe(&mut out, "Roblox".into(), exe, &versions);
                        break;
                    }
                }
            }
        }

        // Genel oyun klasörleri
        let mut roots: Vec<PathBuf> = Vec::new();
        for d in ['C', 'D', 'E', 'F', 'G'] {
            for sub in [
                "Games",
                "Oyunlar",
                "GOG Games",
                "Riot Games",
                "XboxGames",
                r"Program Files\Riot Games",
                r"Program Files (x86)\GOG Galaxy\Games",
            ] {
                roots.push(PathBuf::from(format!(r"{d}:\{sub}")));
            }
        }
        for root in roots {
            let Ok(rd) = fs::read_dir(&root) else { continue };
            for e in rd.flatten() {
                let dir = e.path();
                if !dir.is_dir() {
                    continue;
                }
                if let Some(exe) = best_exe(&dir) {
                    push_exe(&mut out, util::file_stem(&dir), exe, &dir);
                }
            }
        }
        out
    }
}
