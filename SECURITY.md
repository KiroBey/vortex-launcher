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

## Code signing policy

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

### Team roles and members
- **Authors / Committers & Reviewers**: [@KiroBey](https://github.com/KiroBey) (all changes are committed from MFA-protected GitHub accounts and reviewed prior to release).
- **Approvers**: [@KiroBey](https://github.com/KiroBey) (every release signing request requires manual approval).

### Privacy policy
This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it. See also the full [Privacy Policy](https://vortex-launcher-seven.vercel.app/privacy.html).

## Reporting a Vulnerability

Please report security issues privately by opening a GitHub Security Advisory on this repository or emailing `security@vortex-launcher.app`.
