// Record the English instructions in assets/english.mp3 with the macOS voice.
// Usage: node tools/english.mjs   (then copy the printed timings into game.js
// and run node tools/offline.mjs)
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

// A letter follows these. Recorded alone, the voice drops to a low croak on the
// last word and "platform" is hard to make out on an iPad. Recording "Find
// platform two" keeps the pitch up, and the silence before the "t" hides the cut.
const open={platform:'Find platform',stop:'Find stop',gate:'Find gate',track:'Choose track',road:'Choose road',
  runway:'Choose runway',rider:'Find the passenger with',ticket:'You earned ticket'};
const whole={signal:'What letter is on the yellow signal?',traffic:'Match the traffic light.',
  sky:'Match the letter in the sky.',retry:'Try again!'};
const rate=22050,step=110,span=440,folder=mkdtempSync(join(tmpdir(),'english-'));
// Loudness over 20 ms, long enough to cover a whole pulse of the voice.
const level=(x,i)=>Math.sqrt(x.subarray(i,i+span).reduce((sum,v)=>sum+v*v,0)/span);

function speak(text){
  const file=join(folder,'voice.aiff');
  execFileSync('say',['-v','Samantha','-r','145','-o',file,text]);
  const bytes=execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar',rate,'-f','f32le','-']);
  return new Float32Array(new Uint8Array(bytes).buffer);
}
// Step back over the final "two": its vowel, the burst of the "t", then the silence.
function beforeTwo(x){
  let i=x.length-span;
  while(level(x,i)<.1)i-=step;
  while(level(x,i)>.05)i-=step;
  const vowel=i;
  let best=i;
  for(;i>vowel-.16*rate;i-=step)if(level(x,i)<level(x,best))best=i;
  return best+span/2;
}
const parts=[],timings=[];
let start=0;
for(const [name,text] of Object.entries({...open,...whole})){
  let x=speak(name in open?text+' two.':text),end=x.length;
  if(name in open)end=beforeTwo(x);
  else while(level(x,end-span)<.003)end-=step;
  x=x.slice(0,end);
  const fade=Math.round(.008*rate),peak=x.reduce((top,v)=>Math.max(top,Math.abs(v)),0);
  // Plain gain only. Squeezing the peaks any harder roughens the voice.
  for(let i=0;i<x.length;i++)x[i]*=.87/peak*Math.min(1,(x.length-i)/fade);
  const duration=Math.ceil((x.length/rate+.06)*20)/20,slot=duration+.15;
  const part=new Float32Array(Math.round(slot*rate));part.set(x);
  parts.push(Buffer.from(part.buffer));
  timings.push(`    ${name}:[${+start.toFixed(2)},${+duration.toFixed(2)},'${text}']`);
  start+=slot;
}
execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',rate,'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k',
  fileURLToPath(new URL('../assets/english.mp3',import.meta.url))],{input:Buffer.concat(parts)});
rmSync(folder,{recursive:true});
console.log(timings.join(',\n'));
