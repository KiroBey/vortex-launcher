//! Ortak yardımcılar: kararlı id üretimi, VDF ayrıştırıcı, konsol gizleme.

use std::path::{Path, PathBuf};
use std::process::Command;

#[allow(dead_code)]
pub fn home() -> Option<PathBuf> {
    dirs::home_dir()
}

/// FNV-1a: derlemeler arasında kararlı, bağımlılıksız hash.
pub fn fnv(s: &str) -> u64 {
    let mut h: u64 = 0xcbf29ce484222325;
    for b in s.to_lowercase().bytes() {
        h ^= b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    h
}

pub fn stable_id(prefix: &str, key: &str) -> String {
    format!("{}-{:x}", prefix, fnv(key))
}

/// Windows'ta yardımcı komutlar çalışırken siyah konsol penceresi açılmasın.
#[cfg(target_os = "windows")]
pub fn hide_console(cmd: &mut Command) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    cmd.creation_flags(CREATE_NO_WINDOW);
}

#[cfg(not(target_os = "windows"))]
pub fn hide_console(_cmd: &mut Command) {}

pub fn file_stem(p: &Path) -> String {
    p.file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_default()
}

pub fn ext_lower(p: &Path) -> String {
    p.extension()
        .map(|s| s.to_string_lossy().to_lowercase())
        .unwrap_or_default()
}

// ---------------------------------------------------------------------------
// Valve KeyValues (VDF / ACF) – Steam manifestleri için minimal ayrıştırıcı.
// ---------------------------------------------------------------------------

enum Tok {
    Str(String),
    Open,
    Close,
}

fn tokenize(src: &str) -> Vec<Tok> {
    let mut out = Vec::new();
    let mut chars = src.chars().peekable();
    while let Some(c) = chars.next() {
        match c {
            '"' => {
                let mut s = String::new();
                while let Some(ch) = chars.next() {
                    match ch {
                        '\\' => {
                            if let Some(n) = chars.next() {
                                match n {
                                    'n' => s.push('\n'),
                                    't' => s.push('\t'),
                                    other => s.push(other),
                                }
                            }
                        }
                        '"' => break,
                        _ => s.push(ch),
                    }
                }
                out.push(Tok::Str(s));
            }
            '{' => out.push(Tok::Open),
            '}' => out.push(Tok::Close),
            '/' if chars.peek() == Some(&'/') => {
                for ch in chars.by_ref() {
                    if ch == '\n' {
                        break;
                    }
                }
            }
            _ => {}
        }
    }
    out
}

/// Tüm anahtar/değer çiftlerini (iç içe bölümler düzleştirilmiş olarak) döndürür.
pub fn vdf_pairs(src: &str) -> Vec<(String, String)> {
    let toks = tokenize(src);
    let mut out = Vec::new();
    let mut i = 0;
    while i < toks.len() {
        match &toks[i] {
            Tok::Str(k) => match toks.get(i + 1) {
                Some(Tok::Str(v)) => {
                    out.push((k.clone(), v.clone()));
                    i += 2;
                }
                Some(Tok::Open) => i += 2,
                _ => i += 1,
            },
            _ => i += 1,
        }
    }
    out
}

pub fn vdf_get<'a>(pairs: &'a [(String, String)], key: &str) -> Option<&'a str> {
    pairs
        .iter()
        .find(|(k, _)| k.eq_ignore_ascii_case(key))
        .map(|(_, v)| v.as_str())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_libraryfolders() {
        let src = r#""libraryfolders" { "0" { "path" "C:\\Program Files (x86)\\Steam" "apps" { "730" "123" } } "1" { "path" "D:\\SteamLibrary" } }"#;
        let pairs = vdf_pairs(src);
        let paths: Vec<_> = pairs.iter().filter(|(k, _)| k == "path").map(|(_, v)| v.clone()).collect();
        assert_eq!(paths, vec!["C:\\Program Files (x86)\\Steam", "D:\\SteamLibrary"]);
    }
}
