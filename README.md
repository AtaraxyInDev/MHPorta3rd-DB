<div align="center">

# MHP3rd Database

**Base de datos navegable de *Monster Hunter Portable 3rd* en español e inglés.**
Armas · Armaduras · Joyas · Talismanes · Habilidades

[![Static](https://img.shields.io/badge/type-static%20offline-d9a441)](app/index.html)
[![Lang](https://img.shields.io/badge/lang-ES%20%2F%20EN-8a6d2f)](#idiomas)
[![Android](https://img.shields.io/badge/Android-Capacitor-3ddc84)](#android)
[![Web](https://img.shields.io/badge/web-live%20demo-d9a441)](https://ataraxyindev.github.io/MHPorta3rd-DB/)

🇪🇸 Español · [🇬🇧 English](README.en.md)

**[▶ Abrir la demo en vivo](https://ataraxyindev.github.io/MHPorta3rd-DB/)**

</div>

App 100 % estática y **offline**: abre `app/index.html` en cualquier navegador, sin servidor ni
conexión (los datos van embebidos en `app/data.js`). También disponible como **APK Android**.

## Qué incluye

- **Armas** (987) — árboles de mejora, afilado, recetas, munición y precios.
- **Armaduras** (1 106) — por familia y tipo de cazador, matriz de habilidades y totales del set.
- **Joyas** (164) y **Talismanes** (129 600) — filtros por habilidad, tabla y puntos.
- **Habilidades** (99) — descripción y ventana de detalle estilo in-game.
- Filtros, interruptor **ES/EN**, panel de detalle animado y modo móvil con swipe.

## Créditos — repos de donde se sacó la información

- **[Kurogami2134/MHP3rd-Game-FIle-List](https://github.com/Kurogami2134/MHP3rd-Game-FIle-List)** — mapa de archivos y listas de contenido.
- **[mhp3db](https://mhp3db.github.io/)** — datos de armas y talismanes.
- **Athena's ASS (MHP3rd)** — datos cargados e IDs canónicos de habilidades.
- **[gatheringhallstudios/MHGenDatabase](https://github.com/gatheringhallstudios/MHGenDatabase)** y **[Kolyn090/mhfu-db](https://github.com/Kolyn090/mhfu-db)** — referencia de presentación y UX.

## Android

APK firmado (uber-apk-signer, zipalign, v1+v2+v3) en `signed/MHP3rd-DB-release.apk`.

Para regenerar: `npm install` → `npx cap sync` → `cd android && gradlew assembleRelease`, y firmar
con `uber-apk-signer`. Requiere JDK 17 y SDK de Android.

## Desarrollo

> **~99 %** del proyecto fue vibecodeado con **Qwen 4 35B A3B (IQ4_XS)** sobre el backend
> **Strata**. El **~1 %** restante — los **iconos SVG de elementos** (fuego, agua, hielo, rayo,
> dragón…) — fueron realizados con **ChatGPT (web)**.

---

© 2026 [AtaraxyInDev](https://github.com/AtaraxyInDev)