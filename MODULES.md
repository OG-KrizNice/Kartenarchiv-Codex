# Modulübersicht
| Modul | Verantwortung | Öffentliche Schnittstelle (Plan) |
|---|---|---|
| app | Navigation, Orchestrierung | bootstrap, routes |
| map | Kartenadapter, Quellen, Zeichnen, Cluster | renderFeatures, editGeometry, fitGeometry |
| projects | Projektlebenszyklus | list, create, update, archive, remove |
| objects | Geometrien, Sperren, Tags, Favoriten | list, save, unlock, remove |
| categories | Hierarchie, Icons, Vererbung | list, save, resolveStyle, remove |
| search | Lokale Suche, Online-Ortssuche | searchLocal, searchPlaces |
| images | Verarbeitung, EXIF, Galerie | importImage, getImage, removeImage |
| versions | Historie | listVersions, restoreVersion |
| trash | Löschung, Wiederherstellung, Ablauf | list, restore, purgeExpired |
| backup | Sicherungsumfang, Zeitplan | createBackup, checkDue |
| import-export | ZIP-Codec, Konflikte, Validierung | inspect, import, export |
| settings | Persistente Einstellungen | get, set |
| offline | PWA, Netzstatus | getStatus, subscribe |
| storage | Quota, Persistenz | estimate, requestPersistence |
| core | Verträge, Datenbank, Validierung | repositories, transaction |
| shared/themes | Designsystem | UI-Komponenten, Tokens |
Schnittstellennamen sind Vorschläge, keine implementierten APIs. App koordiniert Objektänderung mit Historie, Löschung mit Papierkorb, Import mit Repositories. Suche liest über Verträge, Karte erhält DTOs. Keine fremden internen Imports.

## Öffentliche Implementierung in Phase 1

| Bereich | Einstieg und Vertrag |
|---|---|
| App | `src/app/main.tsx` startet die App. `App.tsx` orchestriert Karte, Einstellungen und Offline-Status. |
| Karte | `src/modules/map/index.tsx` exportiert die Ansicht mit View-Props und Bewegungscallback. |
| Projekte | `src/modules/projects/index.ts` stellt die Repository-API bereit. |
| Einstellungen | `src/modules/settings/index.ts` bietet `get` und `set`. |
| Offline | `src/modules/offline/index.ts` bietet `useOnline` und `registerOffline`. |
| Datenbank | `src/core/database/index.ts` besitzt das versionierte Dexie-Schema. |

Die README des jeweiligen Moduls beschreibt die Grenzen für spätere Änderungen.

Im Windows-Entwicklungsstand ergänzen `search/index.ts`, `points/index.ts` und `images/index.ts` die öffentlichen Schnittstellen. Das Kartenmodul erhält Punktkoordinaten als Anzeige-Daten und meldet neue Positionen an die App. Der Positrino-Dark-Adapter lädt MapLibre erst beim Wechsel auf diese Quelle.

Projektbezogene Archive leben jeweils in einer eigenen IndexedDB. Globale Einstellungen und das Projektregister bleiben zentral. Die Projekt-API bietet Kategorien mit Farbe und Icon, Punktdaten, Bildspeicherung und die projektbezogene Home-Position.

Das Modul backup serialisiert Projektinhalte und Medien in ein versioniertes ZIP. Der Import prüft Kategorie- und Bildzuordnungen und schreibt die Daten zunächst in eine neue Projektdatenbank. Erst nach erfolgreichem Schreiben erscheint das Projekt im Register. Home und globale Einstellungen sind von diesem Transfer ausgenommen.

Eigene Farbpaletten werden in themes/custom.ts validiert. Projektpunkt-Bewegungen werden im Leaflet-Adapter erfasst und über die Projektpunkt-API gespeichert. Kartenquellen bleiben zentral konfiguriert und werden im Einstellungsdialog gewählt.
