// Balance the big-screen clips so that no letter's song is suddenly louder
// than another, or than the spoken clues. Only the sound is re-encoded.
// Usage: node tools/loudness.mjs   (after tools/phonics.mjs or tools/phonics-hindi.mjs)
import {execFileSync,spawnSync} from 'node:child_process';
import {readdirSync,renameSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

// Integrated loudness in LUFS. The spoken clues in hindi.mp3 and listen.mp3
// are near -13.6 and play at 0.66 of full volume, which lands close to this.
const target=-18;
const root=fileURLToPath(new URL('../assets/phonics/',import.meta.url));
const loudness=file=>{
  const {stderr}=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',file,'-vn','-af','ebur128','-f','null','-'],{encoding:'utf8'});
  return +stderr.slice(stderr.lastIndexOf('Summary:')).match(/I:\s+(-?[\d.]+) LUFS/)[1];
};
for(const folder of ['','hindi/']){
  for(const name of readdirSync(root+folder).filter(name=>name.endsWith('.mp4'))){
    const file=root+folder+name,gain=target-loudness(file);
    if(Math.abs(gain)<.3)continue;
    const balanced=file.replace(/\.mp4$/,'.balanced.mp4');
    execFileSync('ffmpeg',['-v','error','-y','-i',file,'-c:v','copy',
      '-af','volume='+gain.toFixed(2)+'dB,alimiter=limit=0.89:level=false',
      '-c:a','aac','-b:a','128k','-movflags','+faststart',balanced]);
    renameSync(balanced,file);
    console.log(folder+name,(gain>0?'+':'')+gain.toFixed(1)+' dB');
  }
}
