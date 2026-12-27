// Timings in milliseconds for assets/hindi.mp3. Each letter is one clip,
// including the conjuncts. See assets/hindi.md for sources and credits.
const hindiLetters={
  'अ':[0,550],'आ':[550,590],'इ':[1140,570],'ई':[1710,600],'उ':[2310,510],
  'ऊ':[2820,630],'ऋ':[3450,690],'ए':[4140,580],'ऐ':[4720,590],'ओ':[5310,610],
  'औ':[5920,560],'अं':[6480,520],'अः':[7000,600],'क':[7600,600],'ख':[8200,550],
  'ग':[8750,730],'घ':[9480,650],'ङ':[10130,620],'च':[10750,610],'छ':[11360,550],
  'ज':[11910,610],'झ':[12520,490],'ञ':[13010,670],'ट':[13680,540],'ठ':[14220,490],
  'ड':[14710,630],'ढ':[15340,630],'ण':[15970,580],'त':[16550,550],'थ':[17100,530],
  'द':[17630,680],'ध':[18310,670],'न':[18980,600],'प':[19580,500],'फ':[20080,480],
  'ब':[20560,700],'भ':[21260,560],'म':[21820,570],'य':[22390,610],'र':[23000,600],
  'ल':[23600,590],'व':[24190,570],'श':[24760,560],'ष':[25320,450],'स':[25770,430],
  'ह':[26200,400],'क्ष':[26600,370],'त्र':[26970,440],'ज्ञ':[27410,720],'श्र':[28130,1059]
};
// Letters with a clip in assets/phonics/hindi/, cut by tools/phonics-hindi.mjs.
// The songs have no verse for ङ, ञ, ण, न or श्र.
const hindiClips={
  'अ':'a','आ':'aa','इ':'i','ई':'ii','उ':'u','ऊ':'uu','ऋ':'ri','ए':'e','ऐ':'ai','ओ':'o',
  'औ':'au','अं':'am','अः':'ah','क':'ka','ख':'kha','ग':'ga','घ':'gha','च':'cha','छ':'chha',
  'ज':'ja','झ':'jha','ट':'tta','ठ':'ttha','ड':'dda','ढ':'ddha','त':'ta','थ':'tha','द':'da',
  'ध':'dha','प':'pa','फ':'pha','ब':'ba','भ':'bha','म':'ma','य':'ya','र':'ra','ल':'la',
  'व':'va','श':'sha','ष':'ssa','स':'sa','ह':'ha','क्ष':'ksha','त्र':'tra','ज्ञ':'gya'
};
// How speech recognition may write a spoken letter besides the letter itself,
// in Devanagari or Roman script. Consonants also match with a long a (क as का).
const hindiSpoken={
  'अ':'a','आ':'aa','इ':'i','ई':'ee ii','उ':'u','ऊ':'oo uu','ऋ':'ri rri रि री','ए':'ay','ऐ':'ai ae',
  'ओ':'o oh','औ':'au ow','अं':'am an ang अम अन अंग','अः':'ah aha अह अहा','क':'ka kaa','ख':'kha',
  'ग':'ga gaa','घ':'gha','ङ':'nga','च':'cha chaa','छ':'chha chhaa','ज':'ja jaa','झ':'jha',
  'ञ':'nya','ट':'ta','ठ':'tha','ड':'da','ढ':'dha','ण':'na','त':'ta','थ':'tha','द':'da','ध':'dha',
  'न':'na','प':'pa paa','फ':'pha fa','ब':'ba baa','भ':'bha','म':'ma maa','य':'ya yaa','र':'ra raa',
  'ल':'la laa','व':'va wa','श':'sha','ष':'sha','स':'sa saa','ह':'ha haa','क्ष':'ksha','त्र':'tra',
  'ज्ञ':'gya gyaa','श्र':'shra'
};
function hindiSpokenForms(letter){
  const forms=[letter,...(hindiSpoken[letter]||'').split(' ').filter(Boolean)];
  if(/[\u0915-\u0939]$/.test(letter))forms.push(letter+'\u093e');
  return forms;
}
const hindiPrompts={
  platform:[29189,2647,'प्लेटफ़ॉर्म पर यह अक्षर ढूँढो।'],
  gate:[31836,2400,'इस अक्षर वाला गेट चुनो।'],
  track:[34236,2596,'इस अक्षर वाली पटरी चुनो।'],
  runway:[36832,2596,'इस अक्षर वाला रनवे चुनो।'],
  rider:[39428,2744,'इस अक्षर वाला यात्री ढूँढो।'],
  signal:[42172,2680,'पीले सिग्नल पर कौन सा अक्षर है?'],
  sky:[44852,2358,'आसमान में कौन सा अक्षर है?'],
  correct:[47210,1402,'बिल्कुल सही।'],
  retry:[48612,1802,'फिर से कोशिश करो।'],
  ticket:[50414,1682,'तुम्हें टिकट मिला।'],
  stop:[52096,2107,'स्टॉप पर यह अक्षर ढूँढो।'],
  road:[54203,1987,'इस अक्षर वाली सड़क चुनो।']
};

function createHindiVoice(ctx,output){
  // Decode once for both the questions and the repeat button. Local files
  // use the same audio embedded by tools/offline.mjs.
  const ready=ctx?fetch(window.railHindi||'assets/hindi.mp3?v=19')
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
