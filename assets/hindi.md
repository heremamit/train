# Hindi audio

[hindi.mp3](hindi.mp3) holds every spoken Hindi letter and instruction for the हिन्दी lessons. [hindi.js](../hindi.js) lists where each clip starts and how long it lasts, in milliseconds. The game plays a letter on its own first, then the instruction, so a letter sounds the same in every question.

## Recorded letters

49 letters are spoken by Shaifali Patwardhan in [Hindi Varnamala | Learn Hindi Alphabets : Swar, Vyanjan](https://www.youtube.com/watch?v=Zv55AD9yZKc) by Pebbles Nursery Rhymes 3D. She points at each letter on a chart and says it once. The game uses one clip per letter, cut between her pauses with the volume evened out.

| Part of the video | Letters |
| --- | --- |
| 0:22 to 0:44 | अ आ इ ई उ ऊ ए ऐ ओ औ अं अः ऋ |
| 0:46 to 1:28 | क through ज्ञ, including क्ष and त्र |

The recording and video belong to Pebbles. No reuse licence is stated for them.

## Synthesized clips

The video does not include श्र, so that letter and the instructions were made with Hindi text-to-speech. The stop and road clips for the car ride use the macOS Lekha voice:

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

hindi.mp3 combines the Pebbles letter recordings with the synthesized clips. The letter recordings remain the property of Pebbles and are not under an open licence, so the file as a whole is not freely reusable. Earlier versions used CC-licensed recordings from the University of Texas at Austin and Wikimedia Commons instead.

## Updating

If you change hindi.mp3, update the timings in hindi.js and run `node tools/offline.mjs`. That command embeds the audio in `assets/offline.js` for games opened directly from a file.
