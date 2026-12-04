# Karte

Der Einstieg `index.tsx` exportiert die Leaflet-Ansicht. Die App übergibt eine Kartenansicht und empfängt Änderungen durch `onMove`. Quellen und Grenzen stehen in `src/config/map.ts`. Der Adapter verwaltet keine lokalen Nutzerdaten. Bei fehlender Netzwerkverbindung bleibt die Kartenoberfläche verfügbar und zeigt einen Hinweis.


Die Positrino-Dark-Quelle bindet ihren Anbieterhinweis über Leaflets Attribution-Control ein und entfernt ihn beim Quellenwechsel.
Die Kartenwerkzeuge starten Punktaufnahme und Polygonzeichnung. Nach Auswahl eines Polygons verschiebt Strg plus linke Maustaste seine Eckpunkte.
Linien benötigen zwei Eckpunkte. Ihre angezeigte Länge ist die Summe der geodätischen Entfernungen zwischen benachbarten Eckpunkten.
Die Kategorieaktion Auf Auswahl zoomen übergibt die Koordinaten aller sichtbaren Einträge ihrer Unterstruktur an die Kartenansicht.

Die Karte meldet die Auswahl eines GPS-Punkts, einer Fläche oder einer Linie über `onSelect`. Ein Klick auf freie Karte meldet `onClearSelection`. Beim Platzieren oder Zeichnen bleibt die Klickaktion beim jeweiligen Werkzeug. Die App besitzt die Auswahl und reicht sie für die Eckpunkte der ausgewählten Form an die Karte zurück.
