# Entscheidungen und offene Prüfungen
- Neuentwicklung, lokal, Deutsch, Dark Mode, modulare Architektur: Nutzerentscheidung.
- Keine Offline-Kartendownloads: PDF ersetzt Mega-Prompt.
- Geoman, Dexie, fflate, modularer Monolith: technische Auswahl, Kompatibilität/Lizenzen noch prüfen.
- Icons-Store, Backup-Manifest, Sichtbarkeits-/Farbpriorität, unveränderliche Bild-Blobs: vorgeschlagene Ergänzungen.
- Backup: Dateisystemzugriff wenn unterstützt, sonst Erinnerung; kein Versprechen bei geschlossener App.
- Android: lokale HTTPS-Bereitstellung und stabiler Origin offen; echte Geräteprüfung erforderlich. Windows localhost geplant.
- Keine zusätzliche App-Verschlüsselung/Anmeldung in V1; Betriebssystem/Browserprofil als Zugriffsschutz. Externe Karten-/Suchdienste sehen notwendige Anfragen.
- Node/npm/Git nur in Arbeitsumgebung geprüft, nicht auf Nutzer-PC. Kein Build, keine Tests, keine Commits in Phase 0.

## Phase 1

- Schema 1 enthält nur Projekte und Einstellungen. Projekte haben zusätzlich eine Revision zur Konflikterkennung bei paralleler Bearbeitung.
- Projektlöschung ist nach expliziter Bestätigung endgültig. Der spätere Papierkorb gehört zur App-Orchestrierung, damit beim Löschen von Projekten abhängige Daten gemeinsam behandelt werden können.
- Loopback-Origin unter Windows ist http://127.0.0.1:4173/. Android benötigt eine separate lokale HTTPS-Bereitstellung. Prüfstatus und Anbieterdokumentation stehen in docs/PHASE-1.md.

## Anpassung für Windows

- Zielplattform Windows. EXE-Paketierung folgt nach Prüfung der Karten- und Projektfunktionen.
- Positrino Dark aus der bereitgestellten Stilvorlage wird als Standard für neue Kartenansichten lokal mitgeliefert. VersaTiles liefert die externen Kartenressourcen und die Ortssuche. Die Suche verwendet bewusst den Geocoder desselben Anbieters. Sie benötigt eine explizite Anfrage.
- Schema 2 ergänzt Kategorien, Punkte und Punktbilder. Bestehende Projekte und Einstellungen bleiben in ihren vorhandenen Stores.

Für die Kartenanzeige gilt die Sichtbarkeit des Projekts zuerst. Ein individuell ausgeblendeter Punkt bleibt auch nach dem Wiedereinblenden seines Projekts ausgeblendet. Die Projektauswahl bestimmt die Bearbeitung und das Ziel für neue Kategorien und Punkte.

## Getrennte Projektarchive ab 0.2.4

Das zentrale Register enthält Projekte und globale Einstellungen. Projektdaten liegen je Projekt in einer eigenen versionierten IndexedDB. Beim ersten Öffnen werden vorhandene Punkte, Kategorien und Bilder unter Beibehaltung der IDs übernommen und nach erfolgreichem Schreiben aus den alten Tabellen entfernt. Bei Fehler bleibt der alte Bestand bis zum nächsten Versuch erhalten.

## Editor-Schliessen

Punkt- und Kategorieeditoren speichern beim Schliessen ueber X oder Escape. Ungueltige Eingaben verhindern das Schliessen und bleiben editierbar.
Flächen verwenden dieselbe Projektablage wie GPS-Punkte und ergänzen eine Eckpunktliste. Exporte mit Flächen verwenden Projektformat 3, damit ältere Anwendungen Flächen nicht versehentlich als Punkte importieren.
Linien verwenden dieselbe Projektablage wie Flächen. Projekt- und Kategorieexporte mit Linien nutzen Format 4. Die Updateprüfung verwendet fest OG-KrizNice/Kartenarchiv-Codex.
Projektarchive migrieren die Home-Position nur, wenn im Ziel noch kein eigenes Home gespeichert ist. Kategorieimporte übernehmen kein Home.

## Standardpaletten ab 1.0.4

Hell, Dunkel und System teilen die vorhandene Blurple-Studio-Definition. Der Darstellungsmodus bleibt separat von der optionalen Studio-Schnellzugriffsleiste. Gespeicherte Design-Werte werden weiterhin gelesen.

## Canva-Farbpaletten

Die integrierte Sammlung speichert Originalnamen und Farbfelder aus der [Canva-Palettenübersicht](https://www.canva.com/de_de/lernen/schoene-farbpaletten-und-farbkombinationen/). Die App leitet helle und dunkle Oberflächen mit kontrastgeprüften Text- und Akzentfarben ab. Die Standardpalette und eigene Designs verwenden weiterhin ihre vorhandenen Definitionen.
