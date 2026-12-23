# Market Empire for Android

- `public/downloads/MarketEmpire.apk` - signed APK to install on a phone (Android 8.0+, Android System WebView/Chrome 111+).
- `android/MarketEmpire.aab` - signed bundle for Google Play.

The app contains the whole game, runs offline, requests no permissions and saves on the device.
Its save is separate from the web version.

## Rebuild
Needs JDK 17, `ANDROID_HOME` with platform 35 / build-tools 35, and Gradle 8.11+:

    npm install && scripts/build-android.sh

Raise `versionCode` in `android/app/build.gradle` for every update.

## Signing key
`android/keystore/` holds the private key and its password. Back it up and keep it private:
Android only accepts updates signed with the same key.
