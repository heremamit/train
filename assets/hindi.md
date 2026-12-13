# Hindi audio

[hindi.mp3](hindi.mp3) holds every spoken Hindi letter and instruction for the हिन्दी lessons. [hindi.js](../hindi.js) lists where each clip starts and how long it lasts, in milliseconds. The game plays a letter on its own first, then the instruction, so a letter sounds the same in every question.

## Recorded letters

All letters except ऋ, त्र and श्र are cut from two recordings by Spundun on Wikimedia Commons. Both are licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

- [Hi-main-vowels.ogg](https://commons.wikimedia.org/wiki/File:Hi-main-vowels.ogg): अ आ इ ई उ ऊ ए ऐ ओ औ अं अः
- [Hi-main-consonants.ogg](https://commons.wikimedia.org/wiki/File:Hi-main-consonants.ogg): क through ह, plus क्ष and ज्ञ

The consonant recording says स before श. The clips are reordered to श, ष, स to follow the alphabet. Its ड़/ळ letter isn't used in the game.

## Synthesized clips

The ऋ, त्र and श्र letters and the ten instructions were made with a Hindi text-to-speech voice:

| Clip | Text |
| --- | --- |
| platform | प्लेटफ़ॉर्म पर यह अक्षर ढूँढो। |
| gate | इस अक्षर वाला गेट चुनो। |
| track | इस अक्षर वाली पटरी चुनो। |
| runway | इस अक्षर वाला रनवे चुनो। |
| rider | इस अक्षर वाला यात्री ढूँढो। |
| signal | पीले सिग्नल पर कौन सा अक्षर है? |
| sky | आसमान में कौन सा अक्षर है? |
| correct | बिल्कुल सही। |
| retry | फिर से कोशिश करो। |
| ticket | तुम्हें टिकट मिला। |

## License

hindi.mp3 is derived from the recordings above. It is shared under the same [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) license, with credit to Spundun.

## Updating

If you change hindi.mp3, update the timings in hindi.js and run `node tools/offline.mjs`. That command embeds the audio in `assets/offline.js` for games opened directly from a file.
