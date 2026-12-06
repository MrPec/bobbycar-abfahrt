# Bennis Bergab-Flitzer

Ein niedliches Browser-Spiel: Benni saust auf seinem Rutschauto einen 1,5 km langen
Wiesenhang hinunter. Gesehen wird von hinten (Third Person), gelenkt wie in einem
Kart-Spiel – nur gemütlicher und ohne Verlieren.

- Auf dem **festen Weg** ist man schnell, auf der **Wiese** wird man deutlich langsamer.
- **Ausweichen** muss man Steinen, Schafen, Igeln (die laufen quer über den Weg),
  Maulwürfen und Pfützen. Wer anrempelt, verliert Tempo – sonst passiert nichts.
- Über **Baumstämme** springt man, **Schanzen** schleudern einen hoch in die Luft.
- Auch über Lachen auf dem Weg kann man springen. Fährt man hindurch, bremst **Wasser**
  ein wenig, **Matsch** kräftig – und auf **Öl** schlingert das Auto und lässt sich kaum lenken.
- **Sterne** sammeln und möglichst schnell ins Ziel kommen. Am Ende gibt es
  bis zu drei Sterne als Wertung, die Bestzeit merkt sich der Browser.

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
| `Leertaste` | springen (auch: Spiel starten) |
| `↑` oder `W` | mit den Füßen anschieben (hilft bei wenig Tempo) |
| `↓` oder `S` | bremsen |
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
| `src/bahn.js` | Die Strecke als Formeln: Verlauf des Wegs, Gefälle, Bodenhöhe. |
| `src/welt.js` | Wiese, Weg, Bäume, Blumen, Start- und Zielbogen, Berge, Wolken. |
| `src/hindernisse.js` | Hindernisse, Schanzen und Sterne samt ihrer Verteilung auf der Strecke. |
| `src/figur.js` | Benni und das Rutschauto. Alle Farben stehen oben in `FARBEN`. |
| `src/toon.js` | Comic-Look: Stufen-Schattierung, Konturen, Baukasten für Formen. |
| `src/partikel.js` | Staub, Spritzer, Funken, Konfetti. |
| `src/ton.js` | Geräusche und Melodie, direkt im Browser erzeugt (keine Tondateien). |
| `src/eingabe.js` | Tastatur und Touch. |

Es gibt keine Bild-, Modell- oder Tondateien: Alles wird beim Laden aus einfachen
Formen und Formeln erzeugt. Einzige Abhängigkeit ist [three.js](https://threejs.org).

## Zum Ausprobieren

- `?auto` an die Adresse hängen: Benni fährt von selbst.
- `?auto&ff=30`: zusätzlich 30 Sekunden vorspulen.

## Ideen für später

- Mehrere Strecken (Wald, Schnee, Abend) und eine zufällige Strecke pro Tag
- Mitfahrer zum Überholen
- Verschiedene Rutschautos und Mützen zum Freischalten
