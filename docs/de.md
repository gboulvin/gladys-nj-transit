# NJ Transit

Nächste Züge und Verspätungen an Bahnhöfen in New Jersey (NJ-Transit-Züge), gelesen über die Cloud-API von NJ Transit. Nur USA.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **NJ Transit** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container startet: Die Integration erscheint in der Liste.

## Konfiguration

1. Erstellen Sie ein kostenloses Konto im [NJ-Transit-Entwicklerportal](https://developer.njtransit.com) und beantragen Sie Zugang zur Bahndaten-API.
2. Öffnen Sie den Tab **Konfiguration** und geben Sie **Benutzername** und **Passwort** dieses Kontos ein.
3. Geben Sie die **Bahnhofscodes** durch Kommas getrennt ein (z. B. `NY` für New York Penn, `NP` für Newark Penn, `TR` für Trenton).
4. Wählen Sie das **Aktualisierungsintervall** (mindestens 60 s, standardmäßig 300 s: Die NJ-Transit-API begrenzt die Anzahl der Anfragen).
5. Speichern Sie und drücken Sie dann auf **NJ-Transit-Verbindung testen**.

## Geräte

Jeder Bahnhof wird zu einem Gerät mit vier schreibgeschützten Werten: Minuten bis zur nächsten Abfahrt, deren Verspätung in Minuten, Ziel und Gleis. Ausgefallene Züge werden übersprungen.

## Szenen und Dashboards

- **Auslöser**: _Zug verspätet_ und _Zug ausgefallen_, mit Bahnhofsfilter und den Variablen `station_code`, `train`, `destination` (und `delay_minutes`). Eine Verspätung wird einmal pro Zug gemeldet, erneut bei einer Zunahme um 5 Minuten oder mehr. Das erste Lesen nach dem Start dient als Referenz und sendet kein Ereignis.
- **Aktionen**: _Abfahrten aktualisieren_ (Ausgabe `stations`) und _Nächste Abfahrt abrufen_ (Ausgaben `found`, `minutes`, `delay_minutes`, `destination`, `track`).
- **Widget** _Nächste Züge_: nächste Abfahrt, Ziel und Gleis jedes Bahnhofs, mit Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-nj-transit/issues).
