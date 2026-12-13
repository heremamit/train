# Number Express

[Play on GitHub Pages](https://heremamit.github.io/train/) or open [index.html](index.html) in a WebGL browser. The game includes its scenery, fonts and Three.js files. Spoken prompts use the browser’s speech synthesis. The game saves tickets, preferences and the last train on this device when browser storage is available.

## Choose what to learn

Pick **Numbers**, **English** or **हिन्दी** on the home screen. All three modes use the same trains, routes and driving controls. Each has its own ticket collection and practice selection.

- **Numbers** covers 1–9 and ends each leg with passenger counting.
- **English** covers A–Z. Match the letter on the platform, signal and track signs. At the station, tap the passenger carrying the requested letter or pick the matching button.
- **हिन्दी** uses the same matching game with 50 Devanagari letters and combinations, including क्ष, त्र, ज्ञ and श्र. The game includes Noto Sans Devanagari for offline use. Spoken Hindi questions use the browser’s Hindi voice when available.

In **Settings**, choose a group of three or leave **Auto** selected to practice uncollected tickets first. The last group overlaps the preceding one so every question has three choices.

## Your first ride

1. Select **Start ride**, choose one of 12 trains, pick 1, 2 or 3 coaches and press **Drive this train**. The fleet has an electric express, steam engine, bullet train, diesel, metro, tram, snowplough, maglev, rescue train, cog railway, rainbow toy train and double-decker. Each has its own body, maximum speed and horn, whistle, bell, chime or siren.
2. Match the platform sign to depart. Hold the green **Go** pedal to accelerate and the red **Brake** pedal to slow down; let go of both to coast. Each train has a real top speed, from 70 km/h for the cog railway to 430 km/h for the maglev, and the speedometer scales to match. Each leg is 1.2 km long with a winding run before the stops. The train still slows down by itself for animals, signals, junctions and stations.
3. On one of the first two legs a cow or a flock of sheep stands on the line. Toot the horn to send them back to the meadow.
4. Read the signal. At the junction the three tracks have red, blue and green signs. Listen for the requested track or read the prompt. Tap its sign above the rails or pick the matching button below. Your train follows that branch until the tracks rejoin.
5. In letter modes, find the matching passenger. In Numbers, count passengers and pick the total. People, dogs, cats, bunnies, penguins and a panda wait on the platform, and every one counts. Tap each passenger to mark them as you count. A wrong answer keeps the question open for another try. Finish all three legs to reach Summit. In daylight the headlights start off, so remember to switch them on when the game warns you about the summit tunnel.

**Mountain mode:** pick **Route · Mountain** in the depot (or in Settings) for a steeper ride. The track climbs about 135 m past Eagle Ledge and Glacier Gorge to Summit Peak, with a rock wall on one side, a long drop on the other, a tall viaduct over a river gorge and snowy peaks. Climbing holds trains back, so slow engines feel the grade.

While driving, the buttons on the left switch the headlights, ring the bell, change between day, sunset and night, and turn snow on or off.

**Settings** lets you practice a specific number range or advance automatically from 1–3 to 4–6 and 7–9 as you earn tickets. **Tracks** switches the junction question between *Match a number* or *Match a letter*, *Match a colour* and *Free choice*. You can also set the time of day and snow there. Settings also links to the [classic train and flight game](numbers.html), which keeps its own progress.

## Inside the engine

Tap **Walk** before leaving the platform or while driving. Drag to look around and hold the on-screen arrows to move. The desk has lights, a bell and a horn. Once you depart, its Brake, Coast and Go buttons control the moving train and stay set until you press another. Brake to spend more time exploring. Use **Look ahead** to face the windshield, or **Exit walk** to return to your previous view. The game brings the next question into view automatically when the train stops.

| Keyboard | Action |
| --- | --- |
| Left and right arrows in train selection | Preview another train |
| 1 through 9 | Choose a number in Numbers mode |
| 1, 2, 3 | Pick the left, middle or right answer in letter modes |
| A through Z | Choose a displayed English letter during a question |
| Hold up or down arrow (or W, S) while driving | Accelerator or brake pedal |
| E | Enter or leave the engine interior |
| W, A, S, D in walk mode | Move forward, left, backward or right |
| Arrow keys in walk mode | Look around |
| C | Cycle through the outside view (the default), passenger window and driver's view |
| H, B, L | Sound the horn, ring the bell or switch headlights |
| N, M | Change the time of day or turn snow on and off |
| P or Escape | Pause. Escape leaves walk mode first. |

## Project files

- `game.js` handles driving, number activities, speech, sound effects and saved tickets.
- `scenery.js` builds reflective paint and glass, moving lake reflections, terrain materials, the Alpine Express fittings and shared running gear.
- `world.js` builds the valley and mountain railways, junctions, passengers, animals, scenery, time of day, snow and cameras. `yAt(s)` gives the track height, which is always 0 on the valley route.
- `trains.js` defines the fleet and builds the additional engines. `cab.js` builds the walkable cab and its controls.
- `assets/express.png` is the original project artwork. [Scenery notes](assets/scenery.md) list the generated textures and prompts.
- Run `node tools/offline.mjs` after changing any scenery texture to update the local-file fallback. A web server loads the WebP files directly.
- The included Three.js bundle uses Three.js 0.160.0. To rebuild, install three@0.160.0 and esbuild in a development environment and run `npx esbuild tools/three-kit.mjs --bundle --minify --outfile=assets/three-kit.js`. Runtime installation is unnecessary.
