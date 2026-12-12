# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 1.0.x   | Yes       |

## Security & Privacy Architecture

- **Zero Telemetry**: Vortex Launcher stores game library data locally on the user's device.
- **Password & PIN Hashing**: User profile credentials use Argon2id.
- **Official Store Flows**: Steam (OpenID 2.0) and Epic Games (OAuth2) sign-in happens directly on the official store pages; Vortex never sees or stores Steam/Epic passwords.
- **Reproducible Builds**: Official Windows (`.exe`, `.msi`, `.zip`) and macOS (`.dmg`) releases are built transparently from this repository via GitHub Actions and published with SHA-256 checksums.

## Code Signing Policy (SignPath Foundation)

Free code signing is intended to be provided by SignPath.io using a certificate by the SignPath Foundation. All release artifacts are built strictly from tagged commits in this public repository with automated CI/CD.

## Reporting a Vulnerability

Please report security issues privately by opening a GitHub Security Advisory on this repository or emailing `security@vortex-launcher.app`.
