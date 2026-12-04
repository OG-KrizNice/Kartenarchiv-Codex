# Datenmodell
IndexedDB/Dexie. Fachentitäten: id UUID, createdAt/updatedAt UTC ISO, schemaVersion integer. Settings: key als Primärschlüssel. GeoJSON [longitude, latitude]; UI lat,lon; WGS84; finite Werte, gültige Grenzen, Linie >=2 Punkte, Polygon geschlossener Ring >=4 Positionen. Typ und Geometrie müssen übereinstimmen.
| Store | Felder zusätzlich | Indizes (Plan) |
|---|---|---|
| projects | name, description, notes, color, archived, visible | name, updatedAt |
| categories | projectId,parentId,name,description,color,iconId,visible,inheritColor,inheritVisibility | projectId,parentId,[projectId+parentId] |
| features | projectId,type,geometry,name,description,categoryIds[],tags[],imageIds[],favorite,visible,locked | projectId,*categoryIds,*tags,updatedAt |
| images | featureId,filename,mimeType,blob,width,height,size,metadata | featureId |
| icons | name,mimeType,blob | name |
| versions | featureId,number,timestamp,summary,snapshot | featureId,&[featureId+number] |
| trash | entityType,originalId,projectId,deletedAt,snapshot,relatedIds | projectId,deletedAt,entityType |
| settings | key,value,updatedAt,schemaVersion | key (primary) |
Boolean-Filter im Code, nicht als IndexedDB-Schlüssel. Kategorie- und Objektbeziehungen projektgebunden; keine Zyklen. Kategorie-Mehrfachzuordnung: vorgeschlagen sichtbar wenn mindestens ein zugeordneter Pfad effektiv sichtbar ist; Projekt/Objekt ausgeblendet hat Vorrang. Farbe: erste zugeordnete Kategorie, sonst Projektfarbe; Reihenfolge explizit editierbar. Archivierte Projekte standardmäßig nicht in aktiver Ansicht. Diese Regeln sind technische Entscheidungen zur Freigabe.
Versionen referenzieren unveränderliche Bild-Blobs. Bereinigung nur ohne aktive, historische oder Papierkorb-Referenz. Löschung eines Projekts als zusammenhängender Papierkorb-Snapshot; Wiederherstellung prüft Eltern/UUID-Konflikte, niemals still überschreiben. Ablauf 30 Tage beim Start, referenzsicher.
Backup-Manifest: formatVersion, appVersion, createdAt, scope, includesImages, Dateiliste. Daten-only: fehlende Medien explizit markieren. Import vor Transaktion vollständig prüfen (Schema, Referenzen, Dateityp, Größenlimits, ZIP-Pfade); neue Projektkopie remappt alle internen IDs/Referenzen; Merge überspringt vorhandene UUIDs. Migrationen einzeln testen; vor Upgrade Export über alte Schema-Leseversion anbieten; bei Fehler abbrechen, keine destruktive Reparatur.

Schema 1 setzt die Stores projects und settings um. Projects enthält zusätzlich revision als Ganzzahl. Jede Änderung erhöht sie innerhalb der Schreibtransaktion.
