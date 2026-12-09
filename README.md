# Bennis Bergab-Flitzer

Ein niedliches Browser-Spiel: Benni saust auf seinem Rutschauto den Berg hinunter.
Gesehen wird von hinten (Third Person), gelenkt wie in einem Kart-Spiel – nur gemütlicher
und ohne Verlieren. Gesteuert wird nur mit **Lenken und Springen**; rollen tut es von allein.

Vor dem Start stehen **Alex, Daniela, Max und Benni** neben ihren Autos. Wer angetippt wird,
winkt und fährt; die anderen feuern beim Start an. Mit der Tastatur wählen die Pfeiltasten.

Es gibt sieben Level, wählbar auf dem Startbildschirm:

- **Sommerwiese** (1,5 km): Steine, Schafe, Igel, Maulwürfe, Pfützen, Öl und Matsch.
  Am Wegrand stehen Windmühlen, Scheunen und Heuballen.
- **Schneeberg** (1,8 km, etwas steiler): Schneebälle, Schneemänner, Pinguine und Glatteis –
  alle tragen dort Mütze und Schal und fahren **Schlitten** statt Rutschauto. Am Wegrand: Iglus und Blockhütten.
- **Pyramidental** (1,65 km): eine Wüste mit Pyramiden, Sphinx, Obelisken und Zelten. Im Weg
  sind Felsen, umgestürzte Säulen, Kakteen, Kamele, Skorpione, Erdmännchen und **Treibsand**,
  der kräftig bremst.
- **Vulkaninsel** (1,75 km): Dschungel mit Vulkanen, Hütten und Totempfählen. Im Weg sind
  Kokosnüsse, Palmstämme, Krabben, Schildkröten, Holzfiguren und **Bananenschalen**, auf denen
  man schlingert. Bei **Lava** macht das Auto einen Satz in die Luft – zwei Brücken führen
  über Lavaströme, und wer unten ankommt, hopst darüber hinweg.
- **Mondfahrt** (1,7 km): Alle tragen einen Raumhelm, und die **Schwerkraft ist geringer** –
  Sprünge gehen höher und viel weiter. Am Wegrand stehen Raketen, eine Mondstation, UFOs und
  Funkschüsseln, am Himmel hängt die Erde. Im Weg sind Mondsteine, Rohre, Mondautos, Außerirdische,
  Satelliten und Mondwürmer, dazu Krater (bremsen) und leuchtender **Alienschleim** (rutschig).
- **Korallenriff** (1,6 km): ein Ritt auf dem **Delfin** über den Meeresboden, mit Taucherhelm. Am Wegrand liegen
  ein Schiffswrack, Schatztruhen, ein Anker und Ruinen, ein U-Boot und Fischschwärme ziehen vorbei.
  Im Weg sind Seeigel, Masten, Kugelfische, Kraken, Quallen und Aale, dazu Seegras (bremst) und
  Tintenflecken (rutschig). Eine **Blubberquelle** hebt das Auto hoch, ohne zu bremsen.
- **Geisterwald** (1,65 km): Nachtfahrt bei Vollmond, das Auto hat eine **Laterne**. Am Wegrand
  stehen ein Spukhaus, Laternen, Kürbishaufen und ein Eulenbaum; Pilze und Kürbisse leuchten.
  Im Weg sind Kürbisse, Zäune, schwarze Katzen, Gespenster und Vogelscheuchen, dazu nasses Laub
  (rutschig) und Spinnennetze (bremsen).

- Auf dem **festen Weg** ist man schnell, auf der **Wiese** wird man deutlich langsamer.
- **Ausweichen** muss man Steinen, Schafen, Igeln (die laufen quer über den Weg),
  Maulwürfen und Pfützen. Wer anrempelt, verliert Tempo – sonst passiert nichts.
- Über **Baumstämme** springt man, **Schanzen** schleudern einen hoch in die Luft.
- Auch über Lachen auf dem Weg kann man springen. Fährt man hindurch, bremst **Wasser**
  ein wenig, **Matsch** kräftig – und auf **Öl** schlingert das Auto und lässt sich kaum lenken.
- **Turbo-Pfeile** auf dem Weg geben für einen Moment kräftig Schub.
- Nach einer Schanze dreht man sich in der Luft einmal um sich selbst.
- In jedem Level führt eine **Holzbrücke** über eine Schlucht mit Bach (im Winter zugefroren).
  Das Geländer hält einen auf der Brücke; wer neben dem Weg ankommt, muss unten durchs Wasser.
- Jedes Level hat **besondere Abschnitte**; ein orangefarbenes Schild kündigt sie an:
  - **Abgrund**: Auf einer Seite fällt das Gelände tief ab, auf der anderen steht eine Felswand. Wer über die Kante
    fährt, stürzt hinunter – und wird aufgefangen und zurück auf den Weg gehoben: von einer Wolke, im Geisterwald
    von einem Gespenst, auf dem Mond von einer Untertasse, in der Wüste vom fliegenden Teppich, im Riff von einer
    Luftblase. Das kostet gut drei Sekunden. Rutschiges liegt neben dem Abgrund nicht.
  - **Steilstück**: Es geht sehr steil bergab und wird richtig schnell. Dort und im Auslauf liegt nichts im Weg.
  - **Enge Schlucht**: Felsen links und rechts, dazwischen eine enge S-Kurve. Die Wände halten einen auf dem Weg,
    aber wer an ihnen entlangschrammt, wird langsamer.
- **Sterne** zeigen den freien Weg: Auf ihrer Spur steht nichts im Weg, auch nicht kurz dahinter.
  Zehn Sterne ergeben einen **Schutzschild**, der den nächsten Rempler abfängt. Man hat einen oder keinen:
  Solange der Schild da ist, zählen weitere Sterne nicht darauf; danach braucht es zehn neue.
- Möglichst schnell und mit vielen Sternen ins Ziel kommen. Am Ende gibt es
  bis zu drei Sterne als Wertung; Bestzeit und beste Wertung merkt sich der Browser je Level.

## Starten

```
npm install
npm run dev
```

Dann die angezeigte Adresse im Browser öffnen (meist `http://localhost:5173`).

`npm run build` legt eine fertige Fassung in `dist/` ab, die sich auf jeden
Webspace kopieren lässt.

## Steuerung

| Taste | Wirkung |
| --- | --- |
| `←` `→` oder `A` `D` | lenken |
| `Leertaste`, `↑` oder `W` | springen (auch: Spiel starten) |
| `1` bis `7` | im Startbildschirm das Level wählen |
| `P` oder `Esc` | Pause |
| `M` | Ton an/aus |
| `R` | Neustart |

### Auf dem Handy

- **Neigen** lenkt: das Handy wie ein Lenkrad nach links oder rechts kippen. Das geht quer
  wie hochkant. Ab etwa 20° ist der Einschlag voll (`TOT` und `VOLL` in `src/eingabe.js`).
- **Tippen** irgendwo aufs Bild springt.
- Das iPhone fragt beim ersten Start, ob die Seite die Bewegungssensoren nutzen darf.
  Wer ablehnt oder ein Gerät ohne Sensoren hat, bekommt Knöpfe für Links, Rechts und Hüpfen.
- Oben links gibt es einen Pause-Knopf. Während der Fahrt bleibt der Bildschirm an.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/main.js` | Spielablauf, Fahrphysik, Kamera, Anzeige. Die Werte fürs Fahrgefühl stehen oben in `FAHR`. |
| `src/level.js` | Die Level: Verlauf der Strecke, Farben der Welt, welche Hindernisse wie oft vorkommen, Wertung. |
| `src/bahn.js` | Die Strecke als Formeln: Verlauf des Wegs, Gefälle, Bodenhöhe – samt Abgrund, Felswand und Steilstück. |
| `src/welt.js` | Boden, Weg, Bäume, Blumen, Start- und Zielbogen, Berge, Wolken, Schneeflocken. |
| `src/kulisse.js` | Pflanzen der Wüste und der Tropen und alle Bauten am Wegrand (`MARKEN`): Pyramide, Sphinx, Vulkan, Windmühle, Iglu … |
| `src/kulisse2.js` | Dasselbe für Mond, Riff und Geisterwald (`MARKEN2`): Rakete, UFO, Wrack, U-Boot, Spukhaus … |
| `src/hindernisse.js` | Hindernisse, Schanzen, Turbo-Pfeile und Sterne samt ihrer Verteilung auf der Strecke. |
| `src/modelle2.js` | Die Hindernisse der drei neueren Welten (`MODELLE2`, `ART2`) und ihre leuchtenden Teile (`GLUT`). |
| `src/figur.js` | Die vier Fahrer mit Rutschauto, Schlitten und Delfin. Maße, Farben und Kleidung jeder Figur stehen oben in `FIGUREN`. |
| `src/retter.js` | Wer einen aus dem Abgrund holt: Wolke, Gespenst, Untertasse, Teppich, Luftblase. |
| `src/toon.js` | Comic-Look: Stufen-Schattierung, Konturen, Baukasten für Formen. |
| `src/partikel.js` | Staub, Spritzer, Funken, Konfetti. |
| `src/ton.js` | Geräusche und Melodie, direkt im Browser erzeugt (keine Tondateien). |
| `src/eingabe.js` | Tastatur, Touch und Neigen des Handys. |

Es gibt keine Bild-, Modell- oder Tondateien: Alles wird beim Laden aus einfachen
Formen und Formeln erzeugt. Einzige Abhängigkeit ist [three.js](https://threejs.org).

### Ein weiteres Level bauen

In `src/level.js` einen Eintrag ergänzen: Länge, Gefälle und Kurven der Strecke, ein
Startwert für den Zufall (`saat`), die Hindernisse mit ihrer Häufigkeit und die Farben.
Neue Figuren kommen in `src/hindernisse.js` dazu – ein Modell in `MODELLE` und ein Eintrag
in `ART`, dessen `typ` festlegt, wie sie aufgestellt werden (z. B. `gross` steht allein,
`laeufer` wandert über den Weg, `quer` liegt quer und will übersprungen werden).
Eine neue Lache (wie Öl oder Treibsand) braucht zusätzlich einen Eintrag in `LACHEN`.
Bauten am Wegrand stehen als Liste `marken` im Thema des Levels; neue Bauten kommen
in `src/kulisse.js` unter `MARKEN` oder in `src/kulisse2.js` unter `MARKEN2` dazu.

Besondere Abschnitte stehen als Liste `abschnitte` bei der Strecke des Levels:
`{ art: 'klippe', bei: 0.34, lang: 170, seite: 1, tiefe: 30 }` (Abgrund rechts),
`{ art: 'steil', bei: 0.69, lang: 75, hoch: 22 }` und `{ art: 'schlucht', bei: 0.2, lang: 110, kurve: 10 }`.
`bei` ist der Anteil der Strecke, an dem der Abschnitt beginnt. Schanzen weichen ihnen von selbst aus;
Bauten, die dort stünden, entfallen. Im Thema legen `fels` die Farbe der Felsen, `retter` den Helfer am Abgrund
und `fahrzeug` (`'schlitten'`, `'delfin'`) das Gefährt fest.

Ein Level kann außerdem die Schwerkraft ändern (`schwerkraft: 0.7` auf dem Mond – die Sterne
über den Schanzen folgen dann der längeren Flugbahn), allen einen Helm aufsetzen (`helm`) und
dem Auto eine Laterne geben (`lampe`). Was im Dunkeln leuchten soll, wird ohne Beleuchtung
gezeichnet: bei Hindernissen als Eintrag in `GLUT`, bei Bauten über die Option `licht`.

## Zum Ausprobieren

- `?auto` an die Adresse hängen: Die Figur fährt von selbst.
- `?auto&ff=30`: zusätzlich 30 Sekunden vorspulen.
- `?level=schnee` (oder `wiese`, `wueste`, `tropen`, `mond`, `riff`, `nacht`): gleich in diesem Level starten.
- `?figur=alex` (oder `daniela`, `max`, `benni`): diese Figur ist ausgewählt.

## Ideen für später

- Weitere Strecken (Strand, Stadt, Süßigkeitenland) und eine zufällige Strecke pro Tag
- Echte Serpentinen, bei denen man die schon gefahrene Strecke über sich sieht. Heute führt der Weg immer
  talwärts in eine Richtung (jede Stelle ist durch ihre Entfernung vom Start bestimmt); Kehren bräuchten
  eine Strecke als frei geführte Kurve.
- Rennen zu viert: erst gegen den eigenen „Geist“, dann online über einen kleinen Vermittlungsdienst
- Mitfahrer zum Überholen
- Verschiedene Rutschautos und Mützen zum Freischalten
