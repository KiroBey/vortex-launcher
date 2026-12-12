//! Steam Store Search API & Epic Games Store GraphQL API üzerinden
//! dinamik güncel 2:3 dikey kapak + 16:9 hero arka plan çekme ve istemci algılama servisi.

use serde::Serialize;
use serde_json::{json, Value};
use std::path::PathBuf;

#[derive(Serialize, Clone, Debug, Default)]
#[serde(rename_all = "camelCase")]
pub struct ArtworkResult {
    pub title: Option<String>,
    pub cover: Option<String>,
    pub hero: Option<String>,
    pub logo: Option<String>,
    pub source: Option<String>,
    pub steam_app_id: Option<u64>,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ClientStatus {
    pub steam: bool,
    pub epic: bool,
    pub roblox: bool,
}

/// Sistemde Steam, Epic Games Launcher ve Roblox kurulu mu?
pub fn detect_clients() -> ClientStatus {
    #[cfg(target_os = "windows")]
    {
        let steam = PathBuf::from(r"C:\Program Files (x86)\Steam\steam.exe").exists()
            || PathBuf::from(r"C:\Program Files\Steam\steam.exe").exists()
            || registry_has(r"HKCU\Software\Valve\Steam");
        let epic = PathBuf::from(
            r"C:\Program Files (x86)\Epic Games\Launcher\Portal\Binaries\Win64\EpicGamesLauncher.exe",
        )
        .exists()
            || PathBuf::from(
                r"C:\Program Files\Epic Games\Launcher\Portal\Binaries\Win64\EpicGamesLauncher.exe",
            )
            .exists()
            || PathBuf::from(r"C:\ProgramData\Epic\EpicGamesLauncher").exists();
        let roblox = std::env::var("LOCALAPPDATA")
            .map(|la| PathBuf::from(la).join(r"Roblox\Versions").exists())
            .unwrap_or(false);
        return ClientStatus { steam, epic, roblox };
    }
    #[cfg(target_os = "macos")]
    {
        let home = crate::util::home();
        let has_app = |name: &str| {
            PathBuf::from(format!("/Applications/{name}.app")).exists()
                || home
                    .as_ref()
                    .map(|h| h.join(format!("Applications/{name}.app")).exists())
                    .unwrap_or(false)
        };
        return ClientStatus {
            steam: has_app("Steam"),
            epic: has_app("Epic Games Launcher"),
            roblox: has_app("Roblox"),
        };
    }
    #[allow(unreachable_code)]
    ClientStatus { steam: false, epic: false, roblox: false }
}

#[cfg(target_os = "windows")]
fn registry_has(key: &str) -> bool {
    let mut cmd = std::process::Command::new("reg");
    cmd.args(["query", key]);
    crate::util::hide_console(&mut cmd);
    cmd.output().map(|o| o.status.success()).unwrap_or(false)
}

fn url_encode(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(b as char),
            b' ' => out.push_str("%20"),
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

fn head_ok(url: &str) -> bool {
    ureq::head(url)
        .set("User-Agent", "VortexLauncher/1.0")
        .timeout(std::time::Duration::from_secs(4))
        .call()
        .map(|r| r.status() < 400)
        .unwrap_or(false)
}

fn fetch_from_steam(query: &str) -> Option<ArtworkResult> {
    let url = format!(
        "https://store.steampowered.com/api/storesearch/?term={}&l=english&cc=US",
        url_encode(query)
    );
    let resp = ureq::get(&url)
        .set("User-Agent", "VortexLauncher/1.0")
        .timeout(std::time::Duration::from_secs(6))
        .call()
        .ok()?;
    let json: Value = resp.into_json().ok()?;
    let item = json.get("items")?.as_array()?.first()?;
    let appid = item.get("id")?.as_u64()?;
    let name = item.get("name").and_then(|v| v.as_str()).map(|s| s.to_string());

    let base = format!("https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{appid}");
    let cover_2x = format!("{base}/library_600x900_2x.jpg");
    let cover_1x = format!("{base}/library_600x900.jpg");
    let fallback_tiny = item.get("tiny_image").and_then(|v| v.as_str()).map(|s| s.to_string());
    let cover = if head_ok(&cover_2x) {
        Some(cover_2x)
    } else if head_ok(&cover_1x) {
        Some(cover_1x)
    } else {
        fallback_tiny
    };

    let hero_url = format!("{base}/library_hero.jpg");
    let header_url = format!("{base}/header.jpg");
    let hero = if head_ok(&hero_url) {
        Some(hero_url)
    } else {
        Some(header_url)
    };

    Some(ArtworkResult {
        title: name,
        cover,
        hero,
        logo: Some(format!("{base}/logo.png")),
        source: Some("steam".into()),
        steam_app_id: Some(appid),
    })
}

fn fetch_from_epic(query: &str) -> Option<ArtworkResult> {
    let body = json!({
        "query": "query searchStoreQuery($keywords: String, $country: String!, $locale: String) { Catalog { searchStore(keywords: $keywords, country: $country, locale: $locale, count: 5) { elements { title keyImages { type url } } } } }",
        "variables": { "keywords": query, "country": "US", "locale": "en-US" }
    });
    let resp = ureq::post("https://graphql.epicgames.com/graphql")
        .set("User-Agent", "VortexLauncher/1.0")
        .set("Content-Type", "application/json")
        .timeout(std::time::Duration::from_secs(6))
        .send_json(body)
        .ok()?;
    let json: Value = resp.into_json().ok()?;
    let elements = json
        .pointer("/data/Catalog/searchStore/elements")?
        .as_array()?;
    let el = elements.first()?;
    let title = el.get("title").and_then(|v| v.as_str()).map(|s| s.to_string());
    let imgs = el.get("keyImages")?.as_array()?;

    let find_img = |types: &[&str]| -> Option<String> {
        for t in types {
            if let Some(u) = imgs
                .iter()
                .find(|im| im.get("type").and_then(|v| v.as_str()) == Some(*t))
                .and_then(|im| im.get("url").and_then(|v| v.as_str()))
            {
                return Some(u.to_string());
            }
        }
        None
    };

    let cover = find_img(&["OfferImageTall", "DieselStoreFrontTall", "Thumbnail"]);
    let hero = find_img(&["DieselStoreFrontWide", "OfferImageWide", "FeaturedMedia"]);
    if cover.is_none() && hero.is_none() {
        return None;
    }

    Some(ArtworkResult {
        title,
        cover,
        hero,
        logo: find_img(&["ProductLogo"]),
        source: Some("epic".into()),
        steam_app_id: None,
    })
}

/// Önce Epic'e özel oyunlar için Epic GraphQL'i, diğer tüm oyunlar için Steam Store API'yi (yedek olarak Epic'i) sorgular.
pub fn fetch_artwork_blocking(query: &str) -> ArtworkResult {
    let q = query.trim();
    if q.is_empty() {
        return ArtworkResult::default();
    }
    let lower = q.to_lowercase();
    let prefer_epic = ["fortnite", "rocket league", "fall guys", "alan wake 2", "valorant"]
        .iter()
        .any(|k| lower.contains(k));

    if prefer_epic {
        if let Some(res) = fetch_from_epic(q) {
            return res;
        }
        if let Some(res) = fetch_from_steam(q) {
            return res;
        }
    } else {
        if let Some(res) = fetch_from_steam(q) {
            return res;
        }
        if let Some(res) = fetch_from_epic(q) {
            return res;
        }
    }
    ArtworkResult::default()
}
