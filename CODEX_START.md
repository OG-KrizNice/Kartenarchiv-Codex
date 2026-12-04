# Auftrag an Codex – Mein Kartenarchiv

Phase 0 ist durch den Auftraggeber vollständig freigegeben. Phase 1 wurde beauftragt, aber es liegt kein verifizierter Anwendungscode vor. Beginne mit der Prüfung der tatsächlichen Arbeitsumgebung und implementiere Phase 1. Keine erneute allgemeine Anforderungsabfrage.

Lies zuerst AGENTS.md, PROJECT_SPEC.md, DECISIONS.md, ROADMAP.md, ARCHITECTURE.md, MODULES.md, DATA_MODEL.md, DESIGN_SYSTEM.md und ACCEPTANCE.md. Die Originalanforderungen liegen unter requirements/. Bei Konflikten gelten die letzten Nutzerentscheidungen, dann der ergänzende PDF-Plan, dann der Mega-Prompt; die freigegebene Phase-0-Spezifikation konkretisiert diese. Offline-Kartendownloads sind in V1 ausgeschlossen.

Nutzerentscheidungen: Neuentwicklung, Name Mein Kartenarchiv, lokale Bereitstellung, Design durch Entwickler, konsequente Modularität zur Reduktion späterer Wartungs-, Kontext- und Tokenkosten. Windows und Android, deutsche Dark-Mode-PWA, keine Konten, Cloud, Tracking oder eigenes Anwendungsbackend. Lokale Archivdaten offline; Karten und Ortssuche online.

## Phase 1
- React, TypeScript, Vite, Leaflet, Dexie, PWA/Workbox; kompatible Versionen und Lizenzen prüfen, Lockfile anlegen.
- App-Shell, responsives zentrales Designsystem, Kartenquellen OpenStreetMap und OpenTopoMap mit Attribution, Navigation und persistierter Position/Zoom/Kartenstil. Anbieterbedingungen prüfen; kein Offline-Kachel-Prefetch.
- Projektverwaltung mit Anlegen, Bearbeiten, Archivieren und bestätigtem Löschen; lokale Datenhaltung, versionierte Datenbank. Löschkonzept mit späterem Papierkorb kompatibel halten und vorläufiges Verhalten dokumentieren.
- Manifest, Service Worker, Offline-App-Shell und lokale Projektdaten, verständliche Offline-Hinweise. Keine unnötigen externen UI-Ressourcen.
- Windows-Installations-/Startskripte, Anleitung für lokale Bereitstellung, sichere Android-PWA-Bereitstellung prüfen; keine unbestätigten Geräteergebnisse behaupten.
- Unit-/Integrationstests, Build, Lint, Typecheck und soweit möglich Browsertests ausführen. Fehler beheben, Ergebnisse und Grenzen dokumentieren. Git initialisieren, sofern nicht vorhanden; Phasencommit nach Prüfung, sofern möglich.
- Dokumentation, Modulübersicht und Changelog aktualisieren. Projektstand 0.1.0 bereitstellen. Keine späteren Phasen vorweg implementieren.

Nach Phase 1: tatsächlichen Funktionsumfang, Testbefehle und Ergebnisse, offene Punkte, Startanleitung und Abnahmebericht liefern. Weitere Phasen gemäß ROADMAP.md schrittweise nach Freigabe fortführen. Keine kostenpflichtigen Dienste ohne Zustimmung. Keine Nutzerdaten überschreiben. Nur notwendige Dateien lesen und ändern.
