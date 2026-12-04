# Einstellungen

`index.ts` bietet `get` und `set` für lokale IndexedDB-Einstellungen. Der Phase-1-Schlüssel `map.view` speichert Position, Zoom und Kartenquelle gemeinsam. Die App prüft gespeicherte Kartenwerte gegen die zentrale Kartenkonfiguration.


Unter Einstellungen → Theme Editor lassen sich die neun Farbwerte der vorhandenen eigenen Palette mit Farbwähler oder Hexwert bearbeiten. Die Vorschau arbeitet mit einem lokalen Entwurf. Speichern aktiviert und speichert das eigene Design über `ui.preferences`. Abbrechen verwirft den Entwurf. Der JSON-Import und -Export verwendet dieselbe Palette.
