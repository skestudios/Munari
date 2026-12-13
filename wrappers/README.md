# Building the apps (no installs, everything on GitHub)

The app is one file, `app/munari.html`. GitHub's own servers wrap it for each platform.
Open the repo's **Actions** tab, pick a workflow on the left, press **Run workflow**, wait a few minutes, then download the file from **Artifacts** at the bottom of the finished run.

| Workflow | Produces | Notes |
| --- | --- | --- |
| Build Android APK | `app-debug.apk` | Debug-signed. Open it on the phone and allow "install unknown apps". |
| Build desktop apps | Windows `.exe` (installer and portable), Mac `.dmg`, Linux `.AppImage` and `.deb` | Unsigned (see below). |
| Build iOS | simulator `.app` zip | Experimental, simulator only. |
| (website) | Installable web app at `<your site>/app/` | Works on every platform, including iPhone. |

## Installing the unsigned builds
- **Windows:** SmartScreen says "unknown publisher". Choose *More info* then *Run anyway*.
- **Mac:** open the `.dmg`, drag Munari to Applications, then right-click the app and choose *Open* the first time. Apple Silicon and Intel get separate builds from the same run only if you add `--x64 --arm64` to the workflow; by default you get the build for the GitHub runner (Apple Silicon).
- **Linux:** `chmod +x Munari-*.AppImage && ./Munari-*.AppImage`, or install the `.deb`.
- **iPhone (no account needed):** open `<your site>/app/` in Safari, tap Share, then *Add to Home Screen*.

## What needs an account
- **Google Play:** a $25 one-time developer account and a release keystore stored as GitHub secrets. Not needed to share the APK directly.
- **iPhone app and App Store:** an Apple Developer account ($99 a year) plus signing certificates. Until then use the Safari route above.
- **Signed Windows and Mac installers:** certificates from Microsoft or Apple. Optional, they only remove the first-launch warnings.

## How it works
- `desktop/` is an Electron shell (`main.js`, sandboxed, external links open in the browser).
- `mobile/` is a Capacitor config. The workflow generates the native `android/` and `ios/` projects on the fly, so they are not stored in git.
- Set `REPO` and `SITE` in `app/munari.html` before building, because they are baked into the app.
