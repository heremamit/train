// Timings in milliseconds for assets/hindi.mp3. Each letter is one clip,
// including the conjuncts. See assets/hindi.md for sources and credits.
const hindiLetters={
  'अ':[0,658],'आ':[658,688],'इ':[1346,668],'ई':[2014,708],'उ':[2722,598],
  'ऊ':[3320,808],'ऋ':[4128,1026],'ए':[5154,648],'ऐ':[5802,678],'ओ':[6480,658],
  'औ':[7138,618],'अं':[7756,638],'अः':[8394,678],'क':[9072,765],'ख':[9837,791],
  'ग':[10628,768],'घ':[11396,902],'ङ':[12298,699],'च':[12997,800],'छ':[13797,818],
  'ज':[14615,814],'झ':[15429,785],'ञ':[16214,735],'ट':[16949,828],'ठ':[17777,774],
  'ड':[18551,855],'ढ':[19406,814],'ण':[20220,712],'त':[20932,852],'थ':[21784,793],
  'द':[22577,805],'ध':[23382,817],'न':[24199,780],'प':[24979,792],'फ':[25771,791],
  'ब':[26562,864],'भ':[27426,881],'म':[28307,812],'य':[29119,852],'र':[29971,768],
  'ल':[30739,803],'व':[31542,753],'श':[32295,825],'ष':[33120,815],'स':[33935,835],
  'ह':[34770,782],'क्ष':[35552,775],'त्र':[36327,1118],'ज्ञ':[37445,815],'श्र':[38260,1059]
};
const hindiPrompts={
  platform:[39319,2647,'प्लेटफ़ॉर्म पर यह अक्षर ढूँढो।'],
  gate:[41966,2400,'इस अक्षर वाला गेट चुनो।'],
  track:[44366,2596,'इस अक्षर वाली पटरी चुनो।'],
  runway:[46962,2596,'इस अक्षर वाला रनवे चुनो।'],
  rider:[49558,2744,'इस अक्षर वाला यात्री ढूँढो।'],
  signal:[52302,2680,'पीले सिग्नल पर कौन सा अक्षर है?'],
  sky:[54982,2358,'आसमान में कौन सा अक्षर है?'],
  correct:[57340,1402,'बिल्कुल सही।'],
  retry:[58742,1802,'फिर से कोशिश करो।'],
  ticket:[60544,1682,'तुम्हें टिकट मिला।']
};

function createHindiVoice(ctx,output){
  // Decode once for both the questions and the repeat button. Local files
  // use the same audio embedded by tools/offline.mjs.
  const ready=ctx?fetch(window.railHindi||'assets/hindi.mp3?v=15')
    .then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()})
    .then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>null):Promise.resolve(null);
  let request=0;
  const active=new Set();
  function stop(){
    request++;
    for(const node of active)node.stop();
    active.clear();
  }
  async function play(prompt,letter){
    const id=request;
    const audio=await ready;
    // The player may have answered, muted or left while audio was loading.
    if(id!==request)return;
    const [offset,duration,text]=hindiPrompts[prompt];
    const feedback=prompt==='correct'||prompt==='ticket';
    if(!audio){
      // Never let an English default voice read isolated Hindi characters.
      const synth=window.speechSynthesis;
      const voice=synth?.getVoices().find(v=>/^hi(?:[-_]|$)/i.test(v.lang));
      if(!voice)return;
      const u=new SpeechSynthesisUtterance((letter?letter+'। ':'')+text);
      u.lang=voice.lang;u.voice=voice;u.rate=.8;synth.speak(u);
      return;
    }
    // Play the letter by itself, before the instruction, so that its sound
    // never changes with the surrounding words. Leave room for the chime.
    let when=ctx.currentTime+(feedback?.32:0);
    function clip(start,ms){
      const node=ctx.createBufferSource();
      node.buffer=audio;node.connect(output);
      active.add(node);node.onended=()=>active.delete(node);
      node.start(when,start/1000,ms/1000);
      when+=ms/1000;
    }
    if(letter)clip(...hindiLetters[letter]);
    clip(offset,duration);
  }
  return {play,stop};
}
