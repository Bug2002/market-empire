# Market Empire

**From a ₹38,000 rented room in Ahmedabad to a ₹100 Crore+ billionaire lifestyle.**

Market Empire is an offline-ready life, career, and financial market simulation game built with Next.js, TypeScript, and a lightweight Android WebView shell with built-in GitHub auto-updates.

[![Download Latest APK](https://img.shields.io/badge/Download-Android%20APK-10b981?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Bug2002/market-empire/releases/latest)
[![Latest Release](https://img.shields.io/github/v/release/Bug2002/market-empire?style=for-the-badge&color=0ea5e9)](https://github.com/Bug2002/market-empire/releases)
[![Android 8.0+](https://img.shields.io/badge/Android-8.0%2B-334155?style=for-the-badge)](https://github.com/Bug2002/market-empire/releases/latest)

---

## Screenshots

| Start Screen | Home & Progression | Level Up & Unlocks |
| :---: | :---: | :---: |
| ![Start Screen](docs/screenshots/start.png) | ![Home Screen](docs/screenshots/home.png) | ![Level Up](docs/screenshots/levelup.png) |

| In-Game Smartphone | Shakti Bank & Statement |
| :---: | :---: |
| ![Phone Overlay](docs/screenshots/phone.png) | ![Shakti Bank](docs/screenshots/banking.png) |

---

## What You Can Do

- **Start Small & Level Up** — Begin with a ₹4,500/month rented room in Ghatlodia, Ahmedabad, ₹38,000 savings, and a Data Entry job. Complete missions to unlock new cities, features, and stages up to **₹100 Crore**.
- **Trade Markets (Simulated)** — Buy and sell NSE, US, and HKEX stocks, Forex pairs, and Crypto with intraday candles, limit/stop/take-profit orders, short selling (unlocked with Finance skill), earnings, dividends, brokerage charges, and Indian tax rules.
- **BullMitra Trading Signals** — Subscribe to Basic, Pro, or Elite signal plans, use auto-trading with a dedicated wallet, or invest in a long-term diversified basket.
- **Dedicated Phone OS Apps**:
  - **Shakti Bank** — Virtual Debit/UPI Card, Cash/Bank transfers, **Filtered Statement & Cashflow Summary**, Fixed Deposits, Personal Loans, **Credit Card (1.5% cashback)**, **SIP & Mutual Funds**, **Health & Car Insurance**, **CIBIL Score Breakdown**, and **Recurring Bills / Subscription Manager**.
  - **Tax & CA** — Hire `CA Mehta & Associates`, file **Annual ITR** (with legal deductions & **80G Charity** tax break), **Business GST**, and settle **Income Tax Notices**.
  - **Arena** — **Live Flash Choice Events**, **IPO Bidding Lottery**, **2-Day Quick Options (Calls & Puts)**, **Street Auction Wars**, **Send Money to Maa**, **Rival Billionaire Leaderboard**, **Rajeshbhai Mentor Challenges**, **Trophies Shelf**, and downloadable **Billionaire Flex Card (PNG)**.
- **Real-World Atmosphere** — Seasonal weather (*Summer Heat*, *Monsoon*, *Winter*, *Spring*), yearly ~5% inflation index, monthly itemized **Salary Slip** emails, **Diwali Bonus / Union Budget Day / Year-End Gala**, Day/Dusk/Night ambient tint, and synthesized **UPI chimes & haptic feedback** (with mute toggle).
- **Backup & Auto-Updates** — JSON Save Export/Import backup, manual **Check for updates** button, and automatic in-place updates via GitHub Releases.
- **GitHub-Hosted Images** — Bundled hero photos + automatic fallback to GitHub raw URLs (`public/photos/`, `public/portraits/`, `public/images/`) so new art loads in-app without rebuilding the APK.
- **Build an Empire** — Train AI models and deploy autonomous trading agents in the **AI Lab**, negotiate and back **Startups**, run **Crypto Mining & Staking**, and incorporate/manage **Companies** with employees up to IPO.
- **Life, Career & Social** — Work shifts, freelance, study courses, shop for fashion & electronics, buy/rent/upgrade real estate, collect vehicles, travel worldwide, attend events, and build relationships through the in-game smartphone.
- **Dark Web Mini-Game** — Optional high-risk puzzle story line with tools, heat, lawyers, and stolen-file trading.

---

## Install on Android

1. Download the latest **`MarketEmpire.apk`** from [**Releases**](https://github.com/Bug2002/market-empire/releases/latest).
2. Open the APK on your phone (Android 8.0+). If prompted, allow installs from your browser/file manager.
3. Play offline! All progress is saved locally on your device.

### Automatic In-App Updates

The Android app checks GitHub Releases on launch when online (and stays silent when offline). Whenever a new release is published here:
- You'll see an **"Update available"** prompt inside the app.
- Tap **Update now** to download and install the new APK **in-place**—your saved game data stays intact without uninstalling.

> **Disclaimer:** Market Empire is a fictional simulation game. All companies, banks, prices, news, messages, and profits use simulated game money and are **not** real financial advice.

---

## Development

### Web App (Next.js + PostgreSQL)

```bash
npm install
npm run typecheck
npm run lint
npm run dev
```

### Android APK Build

Requires JDK 17, Android SDK (`ANDROID_HOME` with platform 35), and Gradle 8.11+:

```bash
node scripts/build-web-bundle.mjs
cd android && gradle --no-daemon assembleRelease
```

The signed APK is output to `android/app/build/outputs/apk/release/app-release.apk`.

### Releasing an Auto-Update

1. Bump `versionCode` and `versionName` in `android/app/build.gradle`.
2. Rebuild with the same signing keystore (`android/keystore/release.jks`).
3. Publish a new GitHub Release with the APK attached:
   ```bash
   gh release create v1.9.2 public/downloads/MarketEmpire.apk --title "Market Empire v1.9.2" --notes "Release notes..."
   ```

> **Security note:** `android/keystore/` is excluded via `.gitignore` and never committed to GitHub. Always keep a private backup of your release keystore.
