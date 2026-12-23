#!/usr/bin/env bash
# Builds the signed APK and Play Store AAB. Needs JDK 17, ANDROID_HOME (platform 35) and Gradle 8.11+.
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/build-web-bundle.mjs
KS=android/keystore
if [ ! -f "$KS/release.jks" ]; then
  mkdir -p "$KS"; PW=$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9')
  keytool -genkeypair -keystore "$KS/release.jks" -storetype PKCS12 -alias marketempire -keyalg RSA -keysize 4096 \
    -validity 10000 -storepass "$PW" -keypass "$PW" -dname "CN=Market Empire"
  printf 'password=%s\n' "$PW" > "$KS/keystore.properties"
fi
(cd android && "${GRADLE:-gradle}" --no-daemon assembleRelease bundleRelease)
mkdir -p public/downloads
cp android/app/build/outputs/apk/release/app-release.apk public/downloads/MarketEmpire.apk
cp android/app/build/outputs/bundle/release/app-release.aab android/MarketEmpire.aab
