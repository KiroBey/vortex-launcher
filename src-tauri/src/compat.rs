//! macOS uyumluluk katmanları (Whisky / CrossOver) algılama.

use serde::Serialize;

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct CompatLayer {
    /// "whisky" | "crossover"
    pub id: String,
    pub name: String,
    pub path: String,
    pub bottles: Vec<String>,
}

#[cfg(target_os = "macos")]
pub fn detect() -> Vec<CompatLayer> {
    use crate::util;
    use std::fs;
    use std::path::PathBuf;

    fn find_app(name: &str) -> Option<PathBuf> {
        let mut c = vec![PathBuf::from(format!("/Applications/{name}.app"))];
        if let Some(h) = util::home() {
            c.push(h.join(format!("Applications/{name}.app")));
        }
        c.into_iter().find(|p| p.exists())
    }

    fn list_dirs(dir: PathBuf, plist_name: bool) -> Vec<String> {
        let Ok(rd) = fs::read_dir(dir) else { return vec![] };
        let mut v: Vec<String> = rd
            .flatten()
            .filter(|e| e.path().is_dir())
            .map(|e| {
                let folder = e.file_name().to_string_lossy().to_string();
                if plist_name {
                    // Whisky: Bottles/<uuid>/Metadata.plist içinde "info" → "name"
                    if let Ok(val) = plist::Value::from_file(e.path().join("Metadata.plist")) {
                        if let Some(d) = val.as_dictionary() {
                            let name = d
                                .get("info")
                                .and_then(|i| i.as_dictionary())
                                .and_then(|i| i.get("name"))
                                .or_else(|| d.get("name"))
                                .and_then(|n| n.as_string());
                            if let Some(n) = name {
                                return n.to_string();
                            }
                        }
                    }
                }
                folder
            })
            .collect();
        v.sort();
        v
    }

    let mut out = Vec::new();
    if let Some(p) = find_app("Whisky") {
        let bottles = util::home()
            .map(|h| list_dirs(h.join("Library/Containers/com.isaacmarovitz.Whisky/Bottles"), true))
            .unwrap_or_default();
        out.push(CompatLayer {
            id: "whisky".into(),
            name: "Whisky".into(),
            path: p.to_string_lossy().to_string(),
            bottles,
        });
    }
    if let Some(p) = find_app("CrossOver") {
        let bottles = util::home()
            .map(|h| list_dirs(h.join("Library/Application Support/CrossOver/Bottles"), false))
            .unwrap_or_default();
        out.push(CompatLayer {
            id: "crossover".into(),
            name: "CrossOver".into(),
            path: p.to_string_lossy().to_string(),
            bottles,
        });
    }
    out
}

#[cfg(not(target_os = "macos"))]
pub fn detect() -> Vec<CompatLayer> {
    Vec::new()
}
