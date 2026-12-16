// Rebuild the short Hindi letter videos with FFmpeg from the 24 fps ChuChu TV original.
// Usage: node tools/phonics-hindi.mjs /path/to/sCZT-qqCEAg.mp4
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const source=process.argv[2];
if(!source)throw Error('Pass the path to the ChuChu TV "अ से अनार + More Hindi Rhymes" video as an argument');
const output=fileURLToPath(new URL('../assets/phonics/hindi/',import.meta.url));
mkdirSync(output,{recursive:true});
// File name, first frame and end frame of each letter. The vowels come from
// "अ से अनार" and the consonants from "क से कमल" later in the same video.
// Consonants are sung in pairs followed by a recap of both, which is left out.
// The songs have no verse for ङ, ञ, ण, न or श्र.
const cuts=[
  ['a',772,885],['aa',885,992],['i',992,1101],['ii',1101,1211],['u',1211,1319],
  ['uu',1319,1424],['ri',1424,1534],['e',1534,1642],['ai',1642,1750],['o',1750,1858],
  ['au',1858,1968],['am',1968,2077],['ah',2077,2185],
  ['ka',26886,26989],['kha',26989,27095],['ga',27191,27298],['gha',27298,27399],
  ['cha',27501,27604],['chha',27604,27705],['ja',27809,27913],['jha',27913,28017],
  ['tta',28118,28217],['ttha',28217,28320],['dda',28423,28530],['ddha',28530,28638],
  ['ta',28734,28837],['tha',28837,28939],['da',29039,29146],['dha',29146,29250],
  ['pa',29351,29454],['pha',29454,29565],['ba',29653,29763],['bha',29763,29859],
  ['ma',29961,30072],['ya',30072,30174],['ra',30272,30380],['la',30380,30483],
  ['va',30581,30689],['sha',30689,30795],['ssa',30888,30999],['sa',30999,31098],
  ['ha',31199,31310],['ksha',31310,31415],['tra',31514,31613],['gya',31613,31713]
];
for(const [name,from,to] of cuts){
  const duration=(to-from)/24;
  execFileSync('ffmpeg',['-v','error','-y','-ss',String(from/24),'-i',source,
    '-t',String(duration),'-vf','scale=960:540:flags=lanczos','-c:v','libx264',
    '-pix_fmt','yuv420p','-crf','23','-af','afade=t=in:d=0.025,afade=t=out:st='+(duration-.12)+':d=0.12',
    '-c:a','aac','-b:a','128k','-movflags','+faststart',output+name+'.mp4']);
}
