# Projekte

`index.ts` stellt die öffentliche API `list`, `create`, `update`, `archive` und `remove` bereit. Bearbeitung, Archivierung und Löschung vergleichen die Revision in derselben Dexie-Transaktion wie der Schreibzugriff. `validation.ts` enthält die reine Eingabevalidierung. Die App organisiert den Bestätigungsdialog. `remove` löscht in Phase 1 endgültig. Ab Phase 5 soll die App stattdessen den Papierkorb-Use-Case aufrufen.

