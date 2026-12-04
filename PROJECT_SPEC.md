# Projektspezifikation
## Geltung
Nutzerwünsche > ergänzender PDF-Plan > Mega-Prompt. Neues Projekt, Name Mein Kartenarchiv, lokale Bereitstellung, Deutsch, ausschließlich Dark Mode, Windows Chrome/Edge und Android Chrome. Modularität zur Reduktion von Wartungs- und KI-Kontextaufwand. Private Einzelnutzung, kein Backend, Konto, Tracking, Cloud-Zwang oder Synchronisierung. Keine Offline-Kartendownloads in V1.
## Anforderungen
- PWA: responsiv, Maus/Tastatur/Touch, App-Shell offline nach Erstinstallation; lokale Listen, Details, Projekte, Objekte und Bilder offline nutzbar. Karte und Ortssuche online; verständliche Hinweise.
- Karte: Leaflet, OSM Standard und OpenTopoMap, konfigurierbare Quellen mit URL, Attribution, Zoomgrenzen; Mausrad, Touch, +/-; letzte Position und Zoom speichern. Keine Kachel-Prefetches oder eigenen Kachel-Caches. Normales HTTP-Caching respektieren. Anbieterbedingungen vor Freigabe prüfen.
- Ortssuche: Nominatim, explizite Suche ohne Autocomplete, höchstens eine Anfrage pro Sekunde, identifizierender Referrer, Treffer zur Karte navigieren; Anbieterbedingungen prüfen.
- Projekte: UUID, Name, Beschreibung, Notizen, Farbe, Zeitstempel, Sichtbarkeit, Archivstatus; anlegen, bearbeiten, archivieren, löschen; Auswirkungen und Bestätigung vor Löschung.
- Kategorien: beliebige Hierarchietiefe ohne Zyklen, Name, Beschreibung, Farbe, eigenes Icon, Sichtbarkeit, explizite Vererbungs-Overrides, Mehrfachzuordnung. Löschung mit Auswirkungsanzeige; enthaltene Objekte nur nach expliziter Bestätigung löschen.
- Objekte: Punkt, Linie, Polygon; Name, Beschreibung, Kategorien, Tags, Bilder, Favorit, sichtbar, gesperrt, Zeitstempel, Historie. Zeichnen, verschieben, Eckpunkte ändern/löschen; Dezimalkoordinaten eingeben, DMS anzeigen; gesperrte Objekte nur nach bewusster Entsperrung und Bestätigung ändern/löschen. Cluster-Schwelle einstellbar.
- Suche: Namen, Beschreibungen, Kategorien, Tags, Projekte; Favoritenfilter, aktuelles oder alle Projekte; Treffer öffnen Objekt, offline auch Detailansicht.
- Bilder: JPEG/PNG/WebP, mehrere je Objekt, Galerie, konfigurierbares Größenlimit, maximal 1920x1080 bzw. 1080x1920 ohne Hochskalierung, Originalformat soweit möglich. EXIF lesen, bei GPS neuen Punkt anbieten; Metadatenwahl transparent, GPS standardmäßig entfernen. Keine Originaldatei zusätzlich speichern ohne neue Freigabe.
- Historie: jede gespeicherte Objektänderung mit Nummer, Zeitpunkt, Zusammenfassung, Snapshot; Wiederherstellung als neue Version.
- Papierkorb: projektübergreifend, 30 Tage, Prüfung beim Start, Wiederherstellung, endgültiges Löschen mit Bestätigung; referenzierte Bilder erhalten.
- Backup: ZIP mit manifest.json, daten.json, bilder/, icons/; vollständig, projektweise, nur Daten; manuell und täglich/wöchentlich/monatlich soweit Browser erlaubt, sonst Erinnerung beim Start. Validierung, UUID-Abgleich, bestehende überspringen, Projektkonflikt Name/ID: Zusammenführen / Als neu / Abbrechen; Importbericht; kein stilles Überschreiben.
- Speicher: IndexedDB, estimate/persist, Warnungen bei Quota und Löschung von Browserdaten, Migration mit vorher angebotenem Backup.
- Abschluss: Installations- und Bedienungsanleitung, Online-/Offline-Grenzen, Tests und offene Punkte dokumentieren.
