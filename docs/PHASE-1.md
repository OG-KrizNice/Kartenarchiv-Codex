# Phase 1 · Technischer Prüfstand 0.1.0

Stand 30.11.2026. Phase 0 ist freigegeben. Phase 1 bleibt bis zur technischen Prüfung offen.

| Bereich | Implementierung und Prüfstatus |
|---|---|
| App und Karte | Deutsche Dark-Mode-Oberfläche, Projektleiste am Desktop, mobile Navigation, Leaflet mit OSM und OpenTopoMap, Attribution sowie lokal gespeicherte Position, Zoomstufe und Quelle. Live-Kacheln und Browserbedienung offen. |
| Projekte | Anlegen, Bearbeiten, Archivieren, Reaktivieren und bestätigtes endgültiges Löschen. Dexie-Schema 1. Revision und Schreibtransaktion schützen vor veralteten Bearbeitungen. Sichtbarkeit ist ein gespeichertes Projektmerkmal für spätere Kartenobjekte. |
| Offline | Manifest mit PNG-Icons, Workbox-Precache für lokale App-Dateien, Offline- und Kartenfehlerhinweise, Update nach Bestätigung. Offline-Neustart im Browser offen. |
| Windows und Android | Windows-Skripte und statischer Loopback-Server vorhanden. Android-Bereitstellung erfordert einen vertrauenswürdigen lokalen HTTPS-Origin. Geräteinstallation offen. |

| Prüfung | Ergebnis |
|---|---|
| `npm test` | 3 Unit-Tests bestanden. |
| `npm install --fetch-retries=0 --no-audit --no-fund` | Blockiert mit `ENOTFOUND registry.npmjs.org`. Lockfile fehlt. |
| `npm run test:integration` | Abbruch beim Import von `fake-indexeddb`. Keine Integrationstests ausgeführt. |
| `npm run build` | Abbruch beim Typecheck, da `tsc` nicht installiert ist. Kein Produktionsbuild erzeugt. |
| `npm run lint` | ESLint nicht installiert. |
| `npm run test:browser` | Playwright nicht installiert. Browser- und Geräteabnahme offen. |

## Kartenbedingungen

- OpenStreetMap Standard verwendet den offiziellen HTTPS-Endpunkt, sichtbare Attribution, einen Referrer und den normalen Browsercache. Es gibt keine Prefetch-Funktion oder Kachelregeln im Service Worker. [OSMF Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/)
- OpenTopoMap verwendet den dokumentierten HTTPS-Rasterendpunkt und weist auf OpenStreetMap, SRTM und die Kartendarstellung unter CC BY-SA hin. Die native Zoomgrenze liegt vorläufig bei 15, mit Vergrößerung vorhandener Kacheln bis 19. Live-Verfügbarkeit und Zoomgrenze sind noch zu testen. [OpenTopoMap Verwendung](https://services.opentopomap.org/about)
- Die Hauptabhängigkeiten verwenden laut Upstream React MIT, Leaflet BSD-2-Clause, Dexie Apache-2.0, Vite MIT, vite-plugin-pwa MIT und Workbox MIT. Die Auflösung der festgelegten Versionen, ihre gemeinsame Funktionsprüfung und die transitiven Lizenzen bleiben bis zur Installation offen.

Für die Freigabe fehlen Lockfile, erfolgreicher Produktionsbuild, Lint, Typecheck, Integration und Browserprüfung. Phase 2 setzt eine ausdrückliche Freigabe nach Prüfung voraus.

