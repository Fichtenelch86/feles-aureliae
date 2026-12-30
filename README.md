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
Ein eigenständiger Pixel-Prototyp mit Click-to-Walk, Richtungsansichten und
lateinischen Verb-Interaktionen. Die Datei enthält feinere Pixel-Animationen
und lässt sich direkt im Browser öffnen.

**Kleiner Interaktionsdurchlauf:** Amphora mit **SUME** in die **Arca** nehmen,
die Amphora auswählen, am Impluvium mit **VTERE** füllen und am Lararium die
Libation ausführen. **APERI** öffnet das Tablinum; **VTERE** schaltet die Lucerna.

## Tests

Die Spiellogik und die Engine sind durch Node-Tests abgesichert
(keine Abhängigkeiten nötig):

```bash
node test/prototyp.test.js    # Pixel, Animation, Hotspots und Interaktionen
node test/villa.test.js       # Syntax, Szenen-Integrität, kompletter Quest-Durchlauf
node test/villa.dom.test.js   # Engine-Smoke-Test: Rendering, Klicks, Bewegung, Szenenwechsel
```
