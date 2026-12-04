# Punkte und Kategorien

`read` lädt Kategorien, Punkte und Home aus der Projektdatenbank. `saveCategory` erstellt oder aktualisiert eine Kategorie mit Farbe und optionalem Bild. `create` speichert Punkt und Bilder gemeinsam. `setVisibility` ändert die Sichtbarkeit eines Punkts. Vorhandene Punkte ohne Sichtbarkeitsfeld gelten als sichtbar.

Punkte ohne Kategorie werden beim Laden oder Speichern einer dauerhaft gespeicherten Kategorie „Ohne Kategorie“ zugeordnet. Die Kategorie kann umbenannt oder wie jede andere Kategorie eingerichtet werden. Die Löschoperation prüft im selben Datenbankzugriff, dass keine Punkte mehr darauf verweisen.

Der App-Editor speichert Punktaenderungen beim Schliessen ueber das X oder Escape. Ein Formularfehler haelt den Editor geoeffnet und zeigt die Ursache an.
Flächen teilen Kategorie, Metadaten, Fotos und Sichtbarkeit mit GPS-Punkten. moveVertex validiert und speichert die Geometrie in einer Transaktion.
Linien verwenden die gleichen Archivfelder wie Flächen. Geometrievalidierung und Eckpunktänderungen unterscheiden offene Linien und Polygone.
Die Exportauswahl nutzt listCategoryNames für die Kategorien aller Projekte, ohne die Punktlisten zu laden.
