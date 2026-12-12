//! Pil durumu (WKWebView `navigator.getBattery` desteklemediği için Rust tarafında).

use serde::Serialize;

#[derive(Serialize, Clone, Debug, Default)]
#[serde(rename_all = "camelCase")]
pub struct BatteryStatus {
    pub present: bool,
    /// 0.0 - 1.0
    pub level: f32,
    pub charging: bool,
}

#[cfg(target_os = "macos")]
pub fn status() -> BatteryStatus {
    // Örnek çıktı:
    // Now drawing from 'Battery Power'
    //  -InternalBattery-0 (id=1234)	87%; discharging; 4:12 remaining present: true
    let Ok(out) = std::process::Command::new("pmset").args(["-g", "batt"]).output() else {
        return BatteryStatus::default();
    };
    let text = String::from_utf8_lossy(&out.stdout).to_string();
    let Some(pct_idx) = text.find('%') else { return BatteryStatus::default() };
    let digits: String = text[..pct_idx]
        .chars()
        .rev()
        .take_while(|c| c.is_ascii_digit())
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .collect();
    let level = digits.parse::<f32>().unwrap_or(100.0) / 100.0;
    BatteryStatus { present: true, level, charging: text.contains("AC Power") }
}

#[cfg(target_os = "windows")]
pub fn status() -> BatteryStatus {
    use windows_sys::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
    unsafe {
        let mut s: SYSTEM_POWER_STATUS = std::mem::zeroed();
        if GetSystemPowerStatus(&mut s) == 0 {
            return BatteryStatus::default();
        }
        // BatteryFlag 128 = sistemde pil yok, 255 = bilinmiyor
        let present = s.BatteryFlag & 128 == 0 && s.BatteryFlag != 255 && s.BatteryLifePercent != 255;
        BatteryStatus {
            present,
            level: (s.BatteryLifePercent.min(100) as f32) / 100.0,
            charging: s.ACLineStatus == 1,
        }
    }
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
pub fn status() -> BatteryStatus {
    BatteryStatus::default()
}
