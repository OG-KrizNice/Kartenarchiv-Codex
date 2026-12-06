# Changelog

## 1.0.5 · 2026-12-06

45 Canva-Farbpaletten ersetzen die integrierten Sonderdesigns. Jede Palette ist in Hell und Dunkel verfügbar. System folgt weiterhin der Geräteauswahl für das Standarddesign.

## 1.0.4 · 2026-12-05

Hell und Dunkel verwenden die gelieferten Blurple-Studio-Farbpaletten und Verläufe. System folgt der aktuellen Geräteeinstellung und ist die Voreinstellung für neue Installationen. Gespeicherte Design-Auswahlen sowie eigene Designs bleiben erhalten.

## 0.1.0 · Phase 1 · 2026-11-30
Responsives Kartenarchiv mit Leaflet, lokaler Projektverwaltung und PWA-Konfiguration implementiert. Drei Unit-Tests bestanden. Abhängigkeiten, Produktionsbuild und Browserprüfung sind noch offen.

## 1.0.0 – Phase 0 – 2026-11-30
Anforderungen konsolidiert, Architektur, Modulgrenzen, Datenmodell, Design, Regeln und Abnahme geplant. Vollständig freigegeben. Kein Anwendungscode.

## 0.2.0 · Windows-Entwicklungsstand

Positrino Dark, Zoom 8–16, Ortssuche mit Kartensprung, Projektkategorien und Punktaufnahme mit lokaler Full-HD-Bildverarbeitung ergänzt. EXE-Paketierung und Browserabnahme stehen aus.

## 0.2.1 · Windows-Update

Die Oberfläche zeigt die Buildversion. Der lokale Server prüft die gebaute Version gegen das Projekt und bricht bei alten Builddateien mit einem konkreten Hinweis ab. Die Windows-Skripte verwenden npm.cmd.

Windows-Installer korrigiert. Ein älteres Lockfile wird beim Installieren aktualisiert, einschließlich der neuen MapLibre-Pakete.

TypeScript-Buildfix für MapLibre: Quellenhinweis dem Leaflet-Attribution-Control zugeordnet.

## 0.2.2 · Sichtbarkeit

Aktive Projekte und einzelne Punkte lassen sich dauerhaft ein- und ausblenden. Die Karte zeigt Punkte aller eingeblendeten aktiven Projekte. Kategorien und neue Punkte gehören zum ausgewählten Projekt.

## 0.2.3 · Projektübersicht

Projektverwaltung und Kartenarchiv sind getrennte Ansichten. Die Karte wird erst nach Auswahl eines aktiven Projekts geladen.

## 0.2.4 · Getrennte Projektarchive

Punkte, Kategorien, Bilder und Home werden in einer eigenen IndexedDB pro Projekt gespeichert. Kategorien lassen sich bearbeiten und mit einem Bild als Karten-Icon versehen. Punkte sind nach Kategorie gruppiert und können auf der Karte angesprungen werden.

## 0.3.0 · Einstellungen und Kartenbearbeitung

Einstellungen und Suchquellenhinweis unten links. Sechs Sprachen für Navigation und Kernfunktionen, drei Designs, kompakte Kategoriezeilen, Kartenpunkt-Bearbeitung per Doppelklick und Gruppierung pro Kategorie. Der ZIP-Transfer legt eine neue Projektkopie an und überträgt Kategorien, Icons, Punkte und Fotos. Home bleibt im ursprünglichen Projekt.

## 0.3.1 · Kartenbedienung und eigenes Design

Der Gruppierungsradius reicht bis 420 px. Gruppen behalten die Kategoriefarbe und zeigen bei Bedarf das Kategorie-Icon hinter der Anzahl. Einzelne Marker lassen sich nach kurzem Gedrückthalten verschieben. Kartenquelle, Version und Suchquellenhinweis sind in den Einstellungen. Für eigene Farben gibt es eine herunterladbare und importierbare JSON-Vorlage.

## 0.3.2 · Kategorien und Oberflächengröße

„Ohne Kategorie“ wird bei Bedarf gespeichert und auch für vorhandene Punkte ohne Zuordnung angelegt. Kategorien können nach dem Umordnen enthaltener Punkte manuell gelöscht werden. Neue Kategorien werden über das Plus in der Kopfzeile angelegt. Die Oberfläche lässt sich auf 50, 75, 90 oder 100 Prozent einstellen.

## 0.3.3 · Kartenleiste und Kategorie-Export

Die Karte hat eine obere Trennlinie an der Werkzeugleiste. Der App-Titel steht über der Karte und die Projektnavigation in der linken Seitenleiste. Der Schnellschalter für Projektsichtbarkeit entfällt in der Projektübersicht. Kleine Kategorie-Checkboxen und ein Kategorie-ZIP mit Punkten, Icon und Fotos sind ergänzt. Designvorlagen enthalten Erläuterungen zu den Farbwerten.

## 0.3.4 · Sammel-Export und ergänzender Import

Kategorie-Checkboxen steuern alle Marker der jeweiligen Kategorie. Einzelne Punkte lassen sich mit Strg und linker Maustaste verschieben. Ein ZIP kann eine Kategorie, ein Projekt oder alle Projekte enthalten. Beim Import bleiben vorhandene IDs und Daten erhalten. Fehlende Einträge werden ergänzt. Home-Positionen bleiben vom Transfer ausgenommen.

## 0.3.5 · Designs und Kategorien

Drei eigene, von GTA 6, Minecraft und Diablo inspirierte Designs. Kategorien lassen sich im Menü umsortieren. Beim Löschen einer belegten Kategorie wird ein Ziel für ihre GPS-Punkte gewählt. Kategorie-ZIPs können im geöffneten Zielprojekt direkt importiert werden, ohne Projektkopien anzulegen.

## 0.3.6 · GPS-Punkte und Fotos

Punktnamen springen zur Karte. „Details“ klappt den Punkt separat auf. Die Fotovorschau zeigt bis zu acht Bilder beim Überfahren des Namens oder des Kartenmarkers. Einzelne Punkte und ihre Fotos lassen sich nach Bestätigung endgültig löschen. Der Kategorie-Import befindet sich in den Einstellungen.

## 0.3.7 · Kompakter Punktdetails-Button

Punktdetails öffnen über einen 30-Pixel-Dreipunkte-Button. Er ist in Breite und Höhe ein Drittel kleiner als der 45-Pixel-Kategoriebutton.

## 0.3.8-beta.1 · Passwortgeschützte Exporte

Projekt-, Kategorie- und Gesamtexporte können lokal verschlüsselt werden. Geschützte Archive tragen die Endung .mka. Der Import erkennt das Format und verlangt das Passwort vor dem Einlesen. Herkömmliche ZIP-Archive bleiben möglich.

## 0.3.9-beta.1 · Kategorien, Import und Updates

Die Einstellungen haben ein Schließen-X und eine gemeinsame Archivauswahl. Unterkategorien, Kategorie-Dialog, Doppelklick-Bearbeitung in der Punktliste und ein sichtbarer Fußbereich sind ergänzt. Die Einstellungen können öffentliche GitHub-Releases prüfen und ein passendes ZIP zum Download anbieten.

## 0.3.9-beta.2 - Editorfenster und Kartenleiste

Der Projektuebersicht-Button bleibt beim Scrollen der Seitenleiste sichtbar. Kategorie- und Punkteditor speichern beim Schliessen ueber X oder Escape. Der Karten-Titel ist entfernt; "Neuer Punkt" steht links und die Home-Aktionen stehen rechts.

## 0.3.9-beta.4

Lokale GPS-Punktsuche mit Kartensprung, Sortierung pro Kategorie und automatische Sortierung der Kategorien. Sortieroptionen werden getrennt von Archivdaten gespeichert.
Flächen mit Werkzeugleiste auf der Karte, Größenanzeige, gemeinsamen Archivfeldern und verschiebbaren Eckpunkten ergänzt.
Linien mit Längenanzeige und verschiebbaren Eckpunkten ergänzt. Suche, Kartenwerkzeuge und Fußleiste kompakter angeordnet. Sortierung erweitert und GitHub-Updatequelle fest hinterlegt.
Einstellungsüberschrift und Schließen-Schaltfläche bleiben sichtbar. Die Exportauswahl gruppiert Projekte und Kategorien alphabetisch.
Punkt-, Flächen-, Linien- und Kategorieeditoren behalten ihren Titel und das Schließen-X beim Scrollen.
Zoomtasten nebeneinander und in Designfarben. Kartenzoom 8 bis 18, Start und Standard-Home bei 52.039 / 10.140 auf Stufe 8. Kompakte Sortierauswahl.
Auf Auswahl zoomen berücksichtigt sichtbare Einträge und Unterkategorien. Projektarchive sichern die Home-Position und bewahren bestehende Zielwerte beim Import.

## 0.3.9-beta.6

Kategorienamen zoomen direkt auf sichtbare Einträge. Unterkategorien sind stärker abgesetzt. Minus steht über Plus.

## 0.3.9-beta.7

Neues Kartenarchiv-Symbol, Header-Verläufe in allen Designs, Set Home und go Home sowie grüne bzw. rote Statusleuchte neben der Zoomstufe.

## 1.0.0 - Erste stabile Windows-Version

Mein Kartenarchiv verlässt den Beta-Status. Die stabile Windows-Version bündelt die in den vorherigen Entwicklungsständen ergänzten Funktionen: getrennte Projektarchive, Kategorien und Unterkategorien, GPS-Punkte mit Tags und Bildern, Flächen und Linien, Karten- und Ortssuche, Designs, Import und Export sowie optionale Verschlüsselung der Exportdateien. Ein eigenes App-Symbol, thematische Header-Verläufe, Set Home und go Home sowie eine Online-Statusanzeige sind enthalten.

Erste stabile Version für Windows x64. Die Anwendung wird als portable EXE mit lokaler Datenspeicherung bereitgestellt. Kartenkacheln und Ortssuche benötigen eine Internetverbindung.

## 1.0.1 – Objektdetails neben der Karte

Ein Klick auf einen GPS-Punkt, eine Fläche oder eine Linie klappt die Projektleiste links ein und öffnet die Details rechts. Ein Klick auf die freie Karte oder das Schließen-Symbol bringt die Projektleiste zurück. Auf kleinen Bildschirmen bleibt ein Teil der Karte über der Detailleiste sichtbar.

## 1.0.2 - Theme Editor

Einstellungen → Theme Editor ergänzt Farbwähler, Hex-Eingabe und Live-Vorschau für eigene Oberflächenfarben. Änderungen werden erst beim Speichern als eigenes Design aktiviert.

## 1.0.3 - Gemeinsames Design und Sprachen

Blurple Studio ist ein optionales Design mit kompakter Schnellzugriffsleiste. Die gemeinsame Theme-JSON-Datei lässt sich importieren, dauerhaft auswählen und entfernen. Die aktuelle Systemsprache ändert die Einstellungen nicht: Deutsch bleibt die Vorgabe. Englisch, vereinfachtes Chinesisch, Hindi, Spanisch, Arabisch, Französisch, Bengalisch, Portugiesisch, Indonesisch, Russisch und Italienisch stehen ebenfalls zur Auswahl. Arabische Bedienelemente werden von rechts nach links angezeigt, die Karte bleibt unverändert.

Der Windows-Launcher verwendet das eingebettete App-Symbol auch für die Taskleistenidentität. Bestehende Browserprofile und der lokale App-Port bleiben unverändert. Der Update-Check verlinkt zusätzlich die passende Windows-EXE und die Prüfsummen des Releases. Die EXE wird erst nach dem Schließen manuell ausgetauscht.
