param(
  [string]$ExePath = ""
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$latestWebsiteExe = Get-ChildItem "C:\Users\irbik\.gemini\antigravity\scratch\vortex-website\public\downloads\Vortex*setup.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName
$latestBundleExe = Get-ChildItem (Join-Path $repoRoot "src-tauri\target\release\bundle\nsis\Vortex*setup.exe") -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName
$candidates = @(
  $ExePath,
  $latestWebsiteExe,
  $latestBundleExe
) | Where-Object { $_ -and (Test-Path $_) }

if (-not $candidates) {
  Write-Error "Vortex Launcher .exe kurulum dosyasi bulunamadi. Once 'npm run app:build' calistirin."
  exit 1
}

$target = (Resolve-Path ($candidates | Select-Object -First 1)).Path
$fi = Get-Item $target
$sha256 = (Get-FileHash -Path $target -Algorithm SHA256).Hash.ToUpper()
$sizeMb = [math]::Round($fi.Length / 1MB, 2)

Write-Host ""
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "  VORTEX LAUNCHER - MICROSOFT SECURITY INTELLIGENCE SUBMISSION" -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "  Dosya   : $($fi.Name)" -ForegroundColor White
Write-Host "  Konum   : $target" -ForegroundColor Gray
Write-Host "  Boyut   : $sizeMb MB ($($fi.Length) bytes)" -ForegroundColor Gray
Write-Host "  SHA-256 : $sha256" -ForegroundColor Green
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host ""

$description = @"
Software Developer Submission - False Positive / SmartScreen Reputation Review

Product Name: Vortex Launcher
Version: 1.0.2
License: MIT Open Source (https://github.com/KiroBey/vortex-launcher)
Homepage: https://vortex-launcher-seven.vercel.app
Publisher / Developer: Vortex Launcher Open-Source Project (KiroBey)
Technology Stack: Tauri v2 (Rust + WebView2 + React + TypeScript), NSIS x64 Installer
File Name: $($fi.Name)
File Size: $($fi.Length) bytes ($sizeMb MB)
SHA-256: $sha256

Description:
Vortex Launcher is a legitimate, clean, MIT open-source desktop game & media launcher (similar to Steam Big Picture / Playnite) built with Tauri v2 and Rust. Full source code and reproducible GitHub Actions build workflows are publicly inspectable at https://github.com/KiroBey/vortex-launcher. It scans locally installed Steam and Epic Games titles, supports Xbox/PlayStation gamepads via standard Web APIs, launches games using official OS/store protocols (steam://, com.epicgames.launcher://), and opens streaming apps (YouTube, Netflix, Disney+, Twitch, Spotify) via the system browser. It contains zero malware, adware, obfuscation, or unauthorized background behavior. Please review and classify this release as clean for Windows Defender / SmartScreen.
"@

try {
  Set-Clipboard -Value $description
  Write-Host "[OK] Gelistirici aciklamasi ve SHA-256 ozeti panoya (Clipboard) kopyalandi." -ForegroundColor Green
} catch {
  Write-Warning "Panoya kopyalanamadi: $_"
}

Write-Host "[OK] Microsoft Security Intelligence gonderim sayfasi tarayicida aciliyor..." -ForegroundColor Cyan
Start-Process "https://www.microsoft.com/en-us/wdsi/filesubmission"

Write-Host "[OK] Windows Gezgini'nde .exe dosyasi secili olarak aciliyor..." -ForegroundColor Cyan
Start-Process "explorer.exe" -ArgumentList "/select,`"$target`""
