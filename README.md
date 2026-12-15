<div align="center">

<img src="docs/assets/logo.svg" alt="Munari logo" width="88" height="92">

# Munari

**Open gallery of copy-ready UI components.**<br>
Swipe, preview live, copy the code. Every component is free (CC0).

[![CI](https://github.com/skestudios/Munari/actions/workflows/ci.yml/badge.svg)](https://github.com/skestudios/Munari/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/skestudios/Munari?include_prereleases)](https://github.com/skestudios/Munari/releases)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Components: CC0](https://img.shields.io/badge/components-CC0-lightgrey.svg)](#license)

[Website](https://munari.skestudio.in) · [Download](#download) · [How it works](#how-it-works) · [Docs](#documentation) · [Contribute](#contributing) · [FAQ](#faq)

<br>

<img src="docs/screenshots/browse.png" alt="Munari Browse: swipe through UI components, each with a live preview and an intensity gauge" width="240">&nbsp;&nbsp;<img src="docs/screenshots/explorer.png" alt="Munari Explorer: search and filter large, interactive component cards" width="240">&nbsp;&nbsp;<img src="docs/screenshots/component.png" alt="Munari component page: live component, actions, code tabs and similar components" width="240">

</div>

## Overview

Munari is a community library of small UI components: buttons, toggles, cards, loaders, inputs and more. Each one runs live, so you can try it before you take it. Copy the code or download a zip, and use it anywhere. There is nothing to credit and no licence to read.

- **Try, then copy.** Live, interactive previews. Code in tabs (HTML, CSS, JS, or one tab per source file).
- **Your language.** HTML/CSS plus React, Vue, Svelte, Angular, Tailwind, Web Components, Swift, Kotlin, Flutter, Android XML, Python and Unity C#.
- **Safe.** Every submission is sanitised, reviewed by a person and shown in a sandbox with no network access.
- **Fast on any phone.** Only what is on screen is rendered, and the app adapts to the device.
- **Everywhere.** Website, installable web app, and apps for Android, Windows, macOS and Linux.
- **Open.** The whole collection is published as plain data under CC0.

## Download

Tap your device. The file downloads straight away; no account is needed.

<div align="center">

[![Android](https://img.shields.io/badge/Android-.apk-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-Android.apk)
[![Windows](https://img.shields.io/badge/Windows-.exe-0078D4?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-Windows-Setup.exe)
[![macOS Apple Silicon](https://img.shields.io/badge/macOS_Apple_Silicon-.dmg-000000?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-macOS-arm64.dmg)
[![macOS Intel](https://img.shields.io/badge/macOS_Intel-.dmg-555555?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-macOS-x64.dmg)
[![Linux AppImage](https://img.shields.io/badge/Linux-.AppImage-FCC624?style=for-the-badge&logo=linux&logoColor=black)](https://github.com/skestudios/Munari/releases/latest/download/Munari-Linux.AppImage)
[![Debian and Ubuntu](https://img.shields.io/badge/Debian%2FUbuntu-.deb-A81D33?style=for-the-badge&logo=debian&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-Linux.deb)

</div>

**iPhone and iPad:** open the [website](https://munari.skestudio.in) in Safari, then Share → Add to Home Screen. **Any browser:** open `/app/` on the site and choose *Install*. A portable Windows build is on the [Releases page](https://github.com/skestudios/Munari/releases).

<details>
<summary>First-run warnings (builds are not code-signed yet)</summary>

- **Android:** allow installs from your browser or Files app when asked.
- **Windows:** SmartScreen says "unknown publisher". Choose *More info*, then *Run anyway*.
- **macOS:** right-click the app and choose *Open* the first time. Not sure which Mac you have? Apple menu → About This Mac.
- **Linux:** `chmod +x Munari-Linux.AppImage && ./Munari-Linux.AppImage`, or install the `.deb`.

</details>

## Using a component

1. Tap **Open** on any card. The component is live, so try it.
2. Pick a code tab and tap **Copy**, or tap **Download** for a zip (`index.html`, `style.css`, and `script.js` when there is one; other languages get `source/`, a plain `preview/` and a short `README.txt`).
3. Paste it into your project. Components are [CC0](#license): no attribution needed.

## How it works

```mermaid
flowchart LR
    A[Sign in with GitHub] --> B[Submit a component]
    B --> C{Sanitiser}
    C -->|accepted| D{Moderator}
    C -->|rejected, with reason| X[Back to the author]
    D -->|approved| E[Published]
    D -->|rejected| X
    E --> F[Website and apps]
    E --> G[API]
    E --> H[Weekly export to data/]
```

Untrusted code never runs in the app itself. It is shown in a sandboxed iframe under a policy with no network and no storage, and non-web source files are only ever displayed as text. Components with JavaScript are flagged for the reviewer, who runs the script in a sandbox only on request.

**Built for weak phones.** The Explorer and Browse keep only the components near the screen in the page (with 1,500 loaded, a handful of cards and at most three running previews). Previews start after you stop scrolling. Community data loads in chunks. The app picks a Low, Medium or High mode from the device's RAM, CPU, data saver and reduced-motion setting; you can override it in Settings → Appearance.

## Documentation

| | |
| --- | --- |
| [Self-hosting](docs/SELF-HOSTING.md) | Deploy your own copy on Cloudflare Workers and D1, and moderate it. |
| [API and open data](docs/API.md) | Endpoints, authentication, and the JSONL export in `data/`. |
| [Architecture](docs/ARCHITECTURE.md) | How the code is organised and the rules it follows. |
| [Native apps](wrappers/README.md) | Building the Android, iOS, Windows, macOS and Linux apps. |
| [Security](SECURITY.md) | The threat model and how to report a vulnerability privately. |
| [Changelog](CHANGELOG.md) | What changed in each version. |

## Roadmap

- [x] Languages and frameworks, search, code tabs, zip download, similar components
- [x] Sign in with GitHub, verified usernames, synced likes and saves
- [x] Apps for Android, Windows, macOS and Linux
- [ ] Tags and collections
- [ ] Signed desktop and mobile builds

## Contributing

- **Share a component:** open the site, sign in with GitHub, tap **Add**.
- **Improve the project:** read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md), then open an issue or a pull request. `npm test` and `npm run build` must pass.
- **Flag a bad component:** use the **Report** button on it.

## FAQ

<details>
<summary><b>Is it free? Can I use components commercially?</b></summary>

Yes to both. The apps and website are free, the code is MIT, and every component is CC0 (public domain): no fee, no permission, no attribution.

</details>

<details>
<summary><b>Do I need an account?</b></summary>

Not to browse, copy or download. You sign in with GitHub only to publish, or to sync likes and saves between devices.

</details>

<details>
<summary><b>How do you keep submissions safe?</b></summary>

An allow-list sanitiser, a human review before anything is public, and a sandboxed iframe with no network when it is displayed. See [How it works](#how-it-works).

</details>

<details>
<summary><b>Is this the same as <code>petekp/munari</code>?</b></summary>

No. That is an unrelated React and WebGPU library with the same name. This repository is the open UI component gallery described here.

</details>

## License

**Code:** [MIT](LICENSE). **Components** (including everything in `data/`): [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), dedicated to the public domain by their authors when they publish.

<div align="center"><sub>Made by <a href="https://github.com/skestudios">skestudios</a>. If Munari saves you time, a ⭐ helps others find it.</sub></div>
