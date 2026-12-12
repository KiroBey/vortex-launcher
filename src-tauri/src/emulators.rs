//! Bilinen emülatörleri işletim sistemine göre algılar.

use serde::Serialize;
use std::path::PathBuf;

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Emulator {
    pub id: String,
    pub name: String,
    pub path: String,
    pub systems: Vec<String>,
}

struct Known {
    id: &'static str,
    name: &'static str,
    systems: &'static [&'static str],
    #[allow(dead_code)]
    mac_app: &'static str,
    #[allow(dead_code)]
    win_paths: &'static [&'static str],
}

const KNOWN: &[Known] = &[
    Known { id: "retroarch", name: "RetroArch", systems: &["NES", "SNES", "GBA", "Genesis", "PS1", "N64", "Arcade"],
        mac_app: "RetroArch", win_paths: &[r"C:\RetroArch-Win64\retroarch.exe", r"%APPDATA%\RetroArch\retroarch.exe", r"%PROGRAMFILES%\RetroArch\retroarch.exe", r"%PROGRAMFILES(X86)%\Steam\steamapps\common\RetroArch\retroarch.exe"] },
    Known { id: "openemu", name: "OpenEmu", systems: &["NES", "SNES", "GBA", "Genesis", "PS1", "N64"],
        mac_app: "OpenEmu", win_paths: &[] },
    Known { id: "dolphin", name: "Dolphin", systems: &["GameCube", "Wii"],
        mac_app: "Dolphin", win_paths: &[r"%PROGRAMFILES%\Dolphin\Dolphin.exe", r"%LOCALAPPDATA%\Dolphin\Dolphin.exe", r"C:\Dolphin-x64\Dolphin.exe"] },
    Known { id: "pcsx2", name: "PCSX2", systems: &["PS2"],
        mac_app: "PCSX2", win_paths: &[r"%PROGRAMFILES%\PCSX2\pcsx2-qt.exe", r"%PROGRAMFILES%\PCSX2\pcsx2.exe"] },
    Known { id: "duckstation", name: "DuckStation", systems: &["PS1"],
        mac_app: "DuckStation", win_paths: &[r"%LOCALAPPDATA%\Programs\DuckStation\duckstation-qt-x64-ReleaseLTCG.exe", r"%PROGRAMFILES%\DuckStation\duckstation-qt-x64-ReleaseLTCG.exe"] },
    Known { id: "ppsspp", name: "PPSSPP", systems: &["PSP"],
        mac_app: "PPSSPP", win_paths: &[r"%PROGRAMFILES%\PPSSPP\PPSSPPWindows64.exe"] },
    Known { id: "rpcs3", name: "RPCS3", systems: &["PS3"],
        mac_app: "RPCS3", win_paths: &[r"C:\RPCS3\rpcs3.exe", r"%PROGRAMFILES%\RPCS3\rpcs3.exe"] },
    Known { id: "ryujinx", name: "Ryujinx", systems: &["Switch"],
        mac_app: "Ryujinx", win_paths: &[r"%APPDATA%\Ryujinx\Ryujinx.exe", r"%LOCALAPPDATA%\Ryujinx\Ryujinx.exe"] },
    Known { id: "mgba", name: "mGBA", systems: &["GB", "GBC", "GBA"],
        mac_app: "mGBA", win_paths: &[r"%PROGRAMFILES%\mGBA\mGBA.exe"] },
    Known { id: "melonds", name: "melonDS", systems: &["NDS"],
        mac_app: "melonDS", win_paths: &[r"%PROGRAMFILES%\melonDS\melonDS.exe"] },
    Known { id: "cemu", name: "Cemu", systems: &["Wii U"],
        mac_app: "Cemu", win_paths: &[r"%PROGRAMFILES%\Cemu\Cemu.exe", r"C:\Cemu\Cemu.exe"] },
    Known { id: "xemu", name: "xemu", systems: &["Xbox"],
        mac_app: "xemu", win_paths: &[r"%PROGRAMFILES%\xemu\xemu.exe"] },
];

#[allow(dead_code)]
fn expand_env(p: &str) -> PathBuf {
    let mut s = p.to_string();
    for var in ["APPDATA", "LOCALAPPDATA", "PROGRAMFILES(X86)", "PROGRAMFILES", "USERPROFILE"] {
        let token = format!("%{var}%");
        if s.contains(&token) {
            if let Ok(v) = std::env::var(var) {
                s = s.replace(&token, &v);
            }
        }
    }
    PathBuf::from(s)
}

fn locate(k: &Known) -> Option<PathBuf> {
    #[cfg(target_os = "macos")]
    {
        let mut c = vec![PathBuf::from(format!("/Applications/{}.app", k.mac_app))];
        if let Some(h) = crate::util::home() {
            c.push(h.join(format!("Applications/{}.app", k.mac_app)));
        }
        return c.into_iter().find(|p| p.exists());
    }
    #[cfg(target_os = "windows")]
    {
        return k.win_paths.iter().map(|p| expand_env(p)).find(|p| p.exists());
    }
    #[allow(unreachable_code)]
    {
        let _ = k;
        None
    }
}

pub fn detect() -> Vec<Emulator> {
    KNOWN
        .iter()
        .filter_map(|k| {
            locate(k).map(|p| Emulator {
                id: k.id.into(),
                name: k.name.into(),
                path: p.to_string_lossy().to_string(),
                systems: k.systems.iter().map(|s| s.to_string()).collect(),
            })
        })
        .collect()
}
