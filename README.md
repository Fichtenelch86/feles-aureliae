# Feles Aureliae – Lateinische Point-and-Click-Abenteuer

Dieses Repository enthält browserspielbare Point-and-Click-Adventures, deren
gesamte Spieloberfläche, Dialoge und Texte auf **Latein** sind. Die Spiele und
Prototypen sind einzelne, in sich geschlossene HTML-Dateien ohne Abhängigkeiten –
einfach im Browser öffnen und spielen.

## Spiele

### `index.html` – *Feles Aureliae – Ceres Festum*
Das ursprüngliche Spiel dieses Repositories (10 Szenen, Minispiele, Musik).

### `villa.html` – *Villa Aurelia*
Ein klassisches Point-and-Click-Adventure im antiken Rom zur Zeit von Caesars
Gallischem Krieg (59 v. Chr.). Der junge Römer **Lucius** lebt auf dem
Landgut **Villa Aurelia** nahe Rom; sein Vater ist mit Caesar in Gallien.
Ein Bote aus dem Gallischen Lager trifft ein …

**Eigenschaften:**
- 5 Szenen (Atrium, Culina, Hortus, Tablinum, Via) mit Click-to-Walk-Navigation
- Animationen: Lauf- und Idle-Animation der Figur, Feuer, Rauch, Wasser,
  Wolken, wiegende Bäume, Katze, Hühner, Pferd
- Anklickbare Objekte und Personen mit aufpoppendem Interaktionsmenü
  (*Specta, Sume, Utere, Da, Loquere, Aperi*)
- Inventar (**Arca**) mit Item-Selection und Item-Kombinationen
- Questlogbuch (**Negotia**) mit aktiven und abgeschlossenen Aufgaben
- Dialogsystem, Soundeffekte (Web Audio, abschaltbar), lateinischer Titelscreen

**Lösungsweg (Spoiler):** Lignum im Hortus nehmen → Focus in der Culina
entzünden → Coqua gibt Panis et Piscis → Panis dem Nuntius an der Via geben
(→ Tabellae) → Piscis der Feles geben (→ Clavis) → Armarium im Tablinum
öffnen → Anulus nehmen → Anulus mit Tabellae kombinieren → Brief lesen → Finis.

### `prototyp/atrium.html` – *Atrium-Prototyp*
Eigenständiger **8-Bit-Pixel-Art-Prototyp** mit Click-to-Walk, drei
Richtungsansichten, lateinischem Verb-Menü und Inventar (**ARCA**). Die Ausgabe
läuft mit **2560 × 1440 Pixeln** auf einem logischen **320 × 180-Raster**. Die
Szene verwendet große Pixelblöcke, `crispEdges`, `pixelated` und eine Palette
von **16 Farben** ohne Verläufe oder Weichzeichner. Die reduzierte Szene umfasst
**563 SVG-Elemente** statt der früheren über 15.000 Einzelelemente.

Lucius ist als **15-jähriger römischer Bürger** angelegt: helle Tunika mit
durchgehendem violetten Clavus-Streifen, Gürtel und Sandalen, jugendliche
Kopfproportion und kurze Haare. Er trägt **keine Flamme, keinen Magierstab und
keinen Umhang**. Das kontinuierliche Rig, Anlauf, Bremsen, gegenläufige Arme,
Fußabrollung, Atemzug und Blinzeln bleiben erhalten. Während der
60-prozentigen Standphase bleibt der aufgesetzte Fuß ohne Rutschen stehen; die
Perspektivskalierung bleibt auf **0,97–1,03** begrenzt.

**Interaktionsdurchlauf:** Amphora mit **SUME** in die **ARCA** nehmen, dort
auswählen, am Impluvium mit **VTERE** füllen und am Lararium die Libation
ausführen. **APERI** öffnet das Tablinum; **VTERE** schaltet die Lucerna.

Zum lokalen Test im Repository-Verzeichnis:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Danach `http://127.0.0.1:8000/prototyp/atrium.html` im Browser öffnen. Die
HTML-Datei funktioniert auch direkt ohne Server.

## Tests

Die Spiellogik und die Engine sind durch Node-Tests abgesichert
(keine Abhängigkeiten nötig):

```bash
node test/prototyp.test.js    # Auflösung, Rig, Posen, Wegfindung und DOM-Abläufe
node test/villa.test.js       # Syntax, Szenen-Integrität, kompletter Quest-Durchlauf
node test/villa.dom.test.js   # Engine-Smoke-Test: Rendering, Klicks, Bewegung, Szenenwechsel
```
