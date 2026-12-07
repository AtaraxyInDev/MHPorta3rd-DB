<div align="center">

# MHP3rd Database

**A browsable database of *Monster Hunter Portable 3rd* in English and Spanish.**
Weapons · Armor · Jewels · Charms · Skills

[![Static](https://img.shields.io/badge/type-static%20offline-d9a441)](app/index.html)
[![Lang](https://img.shields.io/badge/lang-ES%20%2F%20EN-8a6d2f)](#languages)
[![Android](https://img.shields.io/badge/Android-Capacitor-3ddc84)](#android)
[![Web](https://img.shields.io/badge/web-live%20demo-d9a441)](https://ataraxyindev.github.io/MHPorta3rd-DB/)

[🇪🇸 Español](README.md) · 🇬🇧 English

**[▶ Open the live demo](https://ataraxyindev.github.io/MHPorta3rd-DB/)**

</div>

100 % static and **offline**: open `app/index.html` in any browser, no server or connection needed
(the data is embedded in `app/data.js`). Also available as an **Android APK**.

## What's included

- **Weapons** (987) — upgrade trees, sharpness, recipes, ammo and prices.
- **Armor** (1,106) — by family and hunter type, skill matrix and set totals.
- **Jewels** (164) and **Charms** (129,600) — filters by skill, table and points.
- **Skills** (99) — description and in-game style detail window.
- Filters, **ES/EN** switcher, animated detail panel and mobile mode with swipe.

## Credits — repositories the data came from

- **[Kurogami2134/MHP3rd-Game-FIle-List](https://github.com/Kurogami2134/MHP3rd-Game-FIle-List)** — file map and content lists.
- **[mhp3db](https://mhp3db.github.io/)** — weapon and charm data.
- **Athena's ASS (MHP3rd)** — loaded data and canonical skill IDs.
- **[gatheringhallstudios/MHGenDatabase](https://github.com/gatheringhallstudios/MHGenDatabase)** and **[Kolyn090/mhfu-db](https://github.com/Kolyn090/mhfu-db)** — presentation/UX reference.

## Android

Signed APK (uber-apk-signer, zipalign, v1+v2+v3) at `signed/MHP3rd-DB-release.apk`.

To regenerate: `npm install` → `npx cap sync` → `cd android && gradlew assembleRelease`, then sign
with `uber-apk-signer`. Requires JDK 17 and the Android SDK.

## Development

> **~99 %** of the project was vibecoded with **Qwen 4 35B A3B (IQ4_XS)** on the **Strata** backend.
> The remaining **~1 %** — the **element SVG icons** (fire, water, ice, thunder, dragon…) — were made
> with **ChatGPT (web)**.

---

© 2026 [AtaraxyInDev](https://github.com/AtaraxyInDev)