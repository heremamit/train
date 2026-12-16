// Run from the project root with Playwright and Google Chrome installed.
import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

let browser;
before(async()=>{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
});
after(()=>browser?.close());

test('English plays the recorded letter even when the browser voice starts and goes silent',async t=>{
  const page=await browser.newPage();
  t.after(()=>page.close());
  await page.addInitScript(()=>{
    localStorage.setItem('alpineRailway.v1',JSON.stringify({subject:'english'}));
    speechSynthesis.speak=utterance=>utterance.onstart?.();
    window.clueAudio=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(when,offset,duration){
      if(this.buffer?.duration>10){
        const samples=this.buffer.getChannelData(0),rate=this.buffer.sampleRate;
        const clip=samples.subarray(Math.round(offset*rate),Math.round((offset+duration)*rate));
        window.clueAudio.push({when,offset,duration,audible:clip.some(v=>Math.abs(v)>.1)});
      }
      return start.apply(this,arguments);
    };
  });
  await page.goto(pathToFileURL('index.html').href);
  await page.locator('#start').click();
  await page.locator('#driveTrain').click();
  for(const count of [2,4]){
    if(count===4)await page.locator('#repeat').click();
    await page.waitForFunction(n=>window.clueAudio.length>=n,count,{timeout:5000});
    const [prompt,letter]=await page.evaluate(()=>window.clueAudio.slice(-2));
    assert.ok(prompt.audible&&letter.audible);
    assert.equal(prompt.offset,0);
    assert.equal(letter.offset,9*1.6); // Letter A follows the nine number clips.
    assert.equal(letter.when,prompt.when+prompt.duration);
  }
});

async function startRide(t,{range=0,collected=0,forceHumans=false}){
  const page=await browser.newPage({viewport:{width:720,height:450}});
  t.after(()=>page.close());
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(({range,collected})=>{
    const tickets=Array.from({length:collected},(_,i)=>i+1);
    localStorage.setItem('alpineRailway.v1',JSON.stringify({range,tickets,sound:false}));
  },{range,collected});
  await page.goto(pathToFileURL('index.html').href);
  await page.locator('#start').click();
  await page.locator('#driveTrain').waitFor();
  await page.evaluate(async({forceHumans,collected})=>{
    const click=id=>document.getElementById(id).click();
    const random=Math.random;
    if(forceHumans){
      // Cache the signs so creating Three.js materials consumes no random draws.
      click('driveTrain');click('break');click('exit');click('start');
      await window.offlineReady;
      // Six draws for the leg, then two per rider (kind and individual).
      // Drawing 20 riders used to exhaust the animals before the replacement.
      const passengers=collected+1;
      let draws=0;
      Math.random=()=>++draws<=6+2*passengers ? .9 : .1;
    }else if(collected===20){
      Math.random=()=>.98; // Start the random ride with 20.
    }
    try{click('driveTrain')}finally{Math.random=random}
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
  },{forceHumans,collected});
  assert.deepEqual(errors,[]);
  return page;
}

for(const [name,settings,choices,key] of [
  ['two passengers with an all-human initial draw',{collected:1,forceHumans:true},[1,2,3],2],
  ['three passengers with an all-human initial draw',{collected:2,forceHumans:true},[1,2,3],3],
  ['preceding range',{range:6},[16,17,18],1],
  ['final range starting at 18',{range:7},[18,19,20],1],
  ['Auto prioritizes 19 without moving the buttons',{collected:18},[18,19,20],2],
  ['Auto after every ticket is collected',{collected:20},[18,19,20],3]
]){
  test(name,async t=>{
    const page=await startRide(t,settings);
    assert.deepEqual(await page.locator('#choices button').allTextContents(),choices.map(String));
    await page.keyboard.press(String(key));
    assert.equal(await page.locator('#choices .correct').count(),1);
  });
}
