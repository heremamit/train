# Hindi audio

[hindi.mp3](hindi.mp3) holds every spoken Hindi letter and instruction for the हिन्दी lessons. [hindi.js](../hindi.js) lists where each clip starts and how long it lasts, in milliseconds. The game plays a letter on its own first, then the instruction, so a letter sounds the same in every question.

## Recorded letters

46 letters come from "Pronouncing the Hindi Alphabet" by Mansi Bajaj, part of [Hindi at the University of Texas at Austin](https://hindi.la.utexas.edu/resources/pronouncing-the-hindi-alphabet/). The site's resources are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each row recording says its letters slowly and then again quickly. The game uses the slow reading, cut into one clip per letter with the volume evened out.

| Recording | Letters |
| --- | --- |
| Vowels_Row1.mp3 | अ आ इ ई उ ऊ ऋ |
| Vowels_Row2and3.mp3 | ए ऐ ओ औ अं अः |
| Consonants_Row1.mp3 to Consonants_Row5.mp3 | क through म |
| Consonants_Semivowels.mp3 | य र ल व |
| Sibilants.mp3 | श ष स ह |

क्ष and ज्ञ aren't in those recordings. They are cut from [Hi-main-consonants.ogg](https://commons.wikimedia.org/wiki/File:Hi-main-consonants.ogg) by Spundun on Wikimedia Commons, licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## Synthesized clips

No free recording of त्र or श्र was found, so those two letters and the instructions were made with Hindi text-to-speech. The stop and road clips for the car ride use the macOS Lekha voice:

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
| stop | स्टॉप पर यह अक्षर ढूँढो। |
| road | इस अक्षर वाली सड़क चुनो। |

## License

hindi.mp3 combines the recordings above. It is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), with credit to Mansi Bajaj and the University of Texas at Austin, and to Spundun.

## Updating

If you change hindi.mp3, update the timings in hindi.js and run `node tools/offline.mjs`. That command embeds the audio in `assets/offline.js` for games opened directly from a file.
