// Timings in milliseconds for assets/hindi.mp3. Each letter is one clip,
// including the conjuncts. See assets/hindi.md for sources and credits.
const hindiLetters={
  'अ':[0,605],'आ':[605,795],'इ':[1400,565],'ई':[1965,720],'उ':[2685,540],
  'ऊ':[3225,705],'ऋ':[3930,640],'ए':[4570,660],'ऐ':[5230,745],'ओ':[5975,650],
  'औ':[6625,710],'अं':[7335,700],'अः':[8035,680],'क':[8715,645],'ख':[9360,735],
  'ग':[10095,635],'घ':[10730,810],'ङ':[11540,670],'च':[12210,700],'छ':[12910,720],
  'ज':[13630,825],'झ':[14455,810],'ञ':[15265,725],'ट':[15990,630],'ठ':[16620,675],
  'ड':[17295,780],'ढ':[18075,815],'ण':[18890,675],'त':[19565,630],'थ':[20195,655],
  'द':[20850,810],'ध':[21660,760],'न':[22420,715],'प':[23135,630],'फ':[23765,720],
  'ब':[24485,760],'भ':[25245,785],'म':[26030,750],'य':[26780,750],'र':[27530,785],
  'ल':[28315,775],'व':[29090,810],'श':[29900,860],'ष':[30760,900],'स':[31660,830],
  'ह':[32490,665],'क्ष':[33155,775],'त्र':[33930,1118],'ज्ञ':[35048,815],'श्र':[35863,1059]
};
const hindiPrompts={
  platform:[36922,2647,'प्लेटफ़ॉर्म पर यह अक्षर ढूँढो।'],
  gate:[39569,2400,'इस अक्षर वाला गेट चुनो।'],
  track:[41969,2596,'इस अक्षर वाली पटरी चुनो।'],
  runway:[44565,2596,'इस अक्षर वाला रनवे चुनो।'],
  rider:[47161,2744,'इस अक्षर वाला यात्री ढूँढो।'],
  signal:[49905,2680,'पीले सिग्नल पर कौन सा अक्षर है?'],
  sky:[52585,2358,'आसमान में कौन सा अक्षर है?'],
  correct:[54943,1402,'बिल्कुल सही।'],
  retry:[56345,1802,'फिर से कोशिश करो।'],
  ticket:[58147,1682,'तुम्हें टिकट मिला।'],
  stop:[59829,2107,'स्टॉप पर यह अक्षर ढूँढो।'],
  road:[61936,1987,'इस अक्षर वाली सड़क चुनो।']
};

function createHindiVoice(ctx,output){
  // Decode once for both the questions and the repeat button. Local files
  // use the same audio embedded by tools/offline.mjs.
  const ready=ctx?fetch(window.railHindi||'assets/hindi.mp3?v=17')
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
