// Rebuild the short A–Z videos with FFmpeg from the 24 fps KidsTV123 original.
// Usage: node tools/phonics.mjs /path/to/ffeZXPtTGC4.mp4
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const source=process.argv[2];
if(!source)throw Error('Pass the path to Phonics Song 2 (new version) as an argument');
const output=fileURLToPath(new URL('../assets/phonics/',import.meta.url));
mkdirSync(output,{recursive:true});
// First frame of each letter, then the start of the transition to the recap.
const cuts=[169,259,349,439,625,721,814,904,1082,1171,1263,1357,1534,1628,
  1718,1813,1993,2085,2176,2269,2444,2538,2629,2722,2897,2989,3158];
for(const [i,letter] of Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').entries()){
  const duration=(cuts[i+1]-cuts[i])/24;
  execFileSync('ffmpeg',['-v','error','-y','-ss',String(cuts[i]/24),'-i',source,
    '-t',String(duration),'-vf','scale=960:540:flags=lanczos','-c:v','libx264',
    '-pix_fmt','yuv420p','-crf','19','-af','afade=t=in:d=0.025,afade=t=out:st='+(duration-.12)+':d=0.12',
    '-c:a','aac','-b:a','128k','-movflags','+faststart',output+letter+'.mp4']);
}
