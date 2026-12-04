# Entwicklungsregeln
1. PROJECT_SPEC, MODULES und relevante Modul-README zuerst lesen; nur notwendige Dateien ändern.
2. Keine grundlosen Neuschreibungen; öffentliche APIs stabil halten; keine internen Fremdimporte oder Zyklen.
3. Einstellungen zentral, Fachlogik testbar, keine unnötigen Abhängigkeiten oder Abstraktionen.
4. Datenänderungen transaktional, Migrationen versioniert, keine stillen Überschreibungen.
5. Fehler sichtbar behandeln, keine vorgetäuschten Tests; Unit-, Integrations- und relevante Browser-Tests ausführen.
6. Moduldokumentation, Entscheidungen, Changelog aktualisieren; Commit nach jeder Phase.
7. Keine kostenpflichtigen Dienste, Cloud oder Tracking ohne Freigabe; keine Kacheldownloads.
8. Lazy Loading wo sinnvoll; keine Optimierung ohne nachvollziehbaren Nutzen.
9. Phase erst nach Prüfung abschließen; Phase 1 erst nach Nutzerfreigabe.
