# Number Express

Open [index.html](index.html) in a WebGL browser. All scenery, fonts and Three.js files are included. Spoken prompts use the browser’s speech synthesis when available. Sound, number range and tickets are saved locally when browser storage is available.

## Riding the train

1. Match the yellow platform number to depart. Use Go, Slow and Brake to change speed. The train brakes automatically at signals and stations.
2. Look for the next number on the yellow signal. Choose it to turn the signal green.
3. Tap passengers to count them, then select the total. Each station earns a ticket. The Auto setting starts with 1–3, then moves on to 4–6 and 7–9 as tickets are earned.

Drag the scene to look around. The camera button switches between cab, exterior and passenger views. Use the horn whenever you like. The pause button lets you return to the main menu.

| Keyboard | Action |
| --- | --- |
| 1 through 9 | Choose a number |
| Up or down arrow | Change speed setting |
| C | Switch camera |
| H | Sound the horn |
| P or Escape | Pause |

Settings also links to the [classic train and flight game](numbers.html). Its original progress uses a separate storage key.

## Project files

- `game.js` handles driving, number activities, speech, sound effects and saved tickets.
- `world.js` builds the railway, rolling stock, passengers, scenery and cameras.
- `assets/express.png` is the original project artwork. [Scenery notes](assets/scenery.md) list the generated textures and prompts.
- Run `node tools/offline.mjs` after changing any scenery texture to update the local-file fallback. A web server loads the WebP files directly.
- The included Three.js bundle uses Three.js 0.160.0. To rebuild, install three@0.160.0 and esbuild in a development environment and run `npx esbuild tools/three-kit.mjs --bundle --minify --outfile=assets/three-kit.js`. Runtime installation is unnecessary.
