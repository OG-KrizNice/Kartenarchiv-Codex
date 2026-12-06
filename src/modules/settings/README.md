# Einstellungen

`index.ts` bietet `get` und `set` für lokale IndexedDB-Einstellungen. Der Phase-1-Schlüssel `map.view` speichert Position, Zoom und Kartenquelle gemeinsam. Die App prüft gespeicherte Kartenwerte gegen die zentrale Kartenkonfiguration.


Unter Einstellungen → Theme Editor lassen sich die neun Farbwerte der vorhandenen eigenen Palette mit Farbwähler oder Hexwert bearbeiten. Die Vorschau arbeitet mit einem lokalen Entwurf. Speichern aktiviert und speichert das eigene Design über `ui.preferences`. Abbrechen verwirft den Entwurf. Der JSON-Import und -Export verwendet dieselbe Palette.

Die gemeinsame versionierte app-theme.json-Datei wird zusätzlich als benanntes Design importiert. Die Sammlung und Auswahl liegen im bestehenden Einstellungsschlüssel; Projektarchive werden nicht verändert. Je Design ist Hell, Dunkel oder System wählbar. Im Systemmodus reagiert die App auf einen laufenden Wechsel der Betriebssystempalette. Das × entfernt nur die gewählte importierte Definition, nicht die vorhandenen integrierten Designs. Der Kartenarchiv-Editor und alte Farbdateien bleiben nutzbar. Ein importiertes Blurple-Studio-Design kann die Schnellzugriffsleiste verwenden. Er nutzt dieselben Hell-, Dunkel- und Systempaletten wie die externe Vorlage. Auf breiten Bildschirmen liegen Projektübersicht und Einstellungen in einer schmalen Schnellzugriffsleiste innerhalb des bisherigen Kategorienbereichs. Auf schmalen Bildschirmen bleiben die gewohnten Ansichten und Steuerelemente nutzbar.

Die integrierten Optionen Hell, Dunkel und System nutzen die Blurple-Studio-Farbpaletten. System ist der Standard ohne gespeicherte Präferenz. Die Designauswahl enthält außerdem 45 Canva-Paletten. Jede hat eine helle und eine dunkle Variante. Frühere integrierte Sonderdesigns fallen auf System zurück. Eigene und importierte Designs behalten ihre bisherigen Einstellungen.
