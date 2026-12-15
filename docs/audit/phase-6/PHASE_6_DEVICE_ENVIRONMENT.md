# Phase 6 Device Environment

Executed checks on this Windows machine:

| Check | Result |
|---|---|
| `java -version` | OpenJDK 17.0.21 (JRE) |
| `javac` | NOT INSTALLED (no JDK) |
| Android SDK (`ANDROID_HOME` / `%LOCALAPPDATA%\Android\Sdk`) | NOT INSTALLED |
| `adb` | NOT INSTALLED |
| `emulator` | NOT INSTALLED |
| Connected physical device | NONE |
| Expo CLI / EAS CLI | Available; EAS authenticated as `truediet` |
| Existing artifacts | Preview APK and production AAB built earlier (see `PHASE_6_SCREEN_INVENTORY.md`); not verified against the current commit |

iOS: impossible on Windows without macOS/EAS device infrastructure.

Required to unblock device QA: an Android device with USB debugging, or an emulator (JDK + Android SDK + system image), or EAS internal-distribution installation on a phone.
