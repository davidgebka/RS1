# Neustadt

Ein 3D-Städtebauspiel für den Browser.

**Online spielen:** https://davidgebka.github.io/RS1/

**Starten:** `index.html` doppelklicken. Es muss nichts installiert werden, und das Spiel läuft auch ohne Internet.

## So läuft eine Runde

1. Name, Landschaft und Ziel wählen.
2. Auf dem Blatt Papier zeichnen, schreiben und alle Teile aus dem Katalog als Bildchen aufkleben (Finger, Stift oder Maus), dann **Fertig**. Aus der Skizze wird die Startstadt.
3. Bauen, ganz ohne Kosten. Die Skizze hängt klein oben rechts und lässt sich auf den Boden legen.
4. Zuschauen, wie Leute einziehen. Das verdiente Geld steht unten links.
5. **Runde beenden**, dann die Stadt verkaufen (der Erlös kommt ins Sparschwein), neu starten oder aufhören.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/catalog.js` | alles, was man bauen kann: Wert, Aussehen, Nutzen |
| `js/geo.js` | Formen-Baukasten und Material (Fensterlicht, Laub, Schnee) |
| `js/beings.js` | Menschen und Tiere: Körper, Gesichter, Bewegung |
| `js/world.js` | Spielstand, Gelände, Objekte, Speichern |
| `js/curves.js` | Kurven für Straßen und Wege |
| `js/inside.js` | Räume, Möbel und Leute in den Gebäuden |
| `js/drive.js` | selbst Auto fahren |
| `js/trains.js` | Schienen, Züge, Mitfahren |
| `js/plan.js` | macht aus der Skizze die Startstadt |
| `js/helper.js` | Bau-Helfer: Aufträge verstehen und bauen |
| `js/sim.js` | Verkehr, Bewohner, Geld, Himmel und Wetter |
| `js/sketch.js` | Blatt Papier |
| `js/tools.js` | Kamera, Bauwerkzeuge, Rückgängig, Spaziergang |
| `js/ui.js` | Oberfläche und Ablauf der Runde |
| `js/demo.js` | Beispielstadt |
| `fonts/` | Schrift Barlow (SIL Open Font License) |

Ein neues Teil kommt mit einer Zeile in `js/catalog.js` ins Spiel. `lib/three.min.js` ist three.js 0.159 (MIT).
