(() => {
  const $=selector=>document.querySelector(selector);
  const routes={valley:['Pine Valley','Lakeview','High Pass','Summit'],mountain:['Pine Valley','Eagle Ledge','Glacier Gorge','Summit Peak'],
    sea:['Sunny Beach','Coral Reef','Turtle Bay','Lighthouse Point']};
  const routeNames={valley:'Valley',mountain:'Mountain',sea:'Sea'};
  // A rail leg is 30 % shorter than a road leg, which keeps its 6 km.
  const trainLength=4200,roadLength=6000;
  let length=trainLength;
  let names=routes.valley;
  const key='alpineRailway.v1';
  const settings={ride:'train',sleigh:0,broom:0,plane:0,car:0,subject:'numbers',english:{tickets:[],range:0},hindi:{tickets:[],range:0},tickets:[],sound:true,speech:true,range:0,train:0,trackMode:'number',coaches:3,time:0,snow:false,route:'valley'};
  try { Object.assign(settings,JSON.parse(localStorage.getItem(key))); } catch {}
  // Older saves stored a single free-choice switch for the junction.
  if('freeTracks' in settings){if(settings.freeTracks)settings.trackMode='free';delete settings.freeTracks}
  const trackModes=['number','colour','free'];
  const colours=['red','blue','green'];
  const times=['Sunny day','Sunset','Night time'];
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(settings))}catch{}};
  // Store whole Hindi graphemes, including the nasal signs and conjuncts.
  const subjects={
    numbers:{title:'Number',unit:'numbers',items:Array.from({length:20},(_,i)=>i+1)},
    english:{title:'ABCD',unit:'English letters',items:Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ')},
    hindi:{title:'हिन्दी',unit:'Hindi letters',items:Object.keys(hindiLetters)}
  };
  const onBroom=()=>settings.ride==='broom';
  const onSleigh=()=>settings.ride==='sleigh';
  const magicFlight=()=>onBroom()||onSleigh();
  const flying=()=>Object.hasOwn(flightTypes,settings.ride);
  const driving=()=>settings.ride==='car';
  // All flights use the valley when coming from a sea ride.
  const worldRoute=()=>flying()&&settings.route==='sea'?'valley':settings.route;
  // The plane selection predates ride IDs and is saved under "plane".
  const rides={
    train:{fleet:trains,vehicle:'train',path:'track',brand:'Alpine Railway',icon:'train',views:['Driver’s cab','Outside','Passenger window']},
    car:{fleet:autos,vehicle:'car',path:'road',brand:'Alpine Roads',icon:'car',views:['Driver’s seat','Outside','Side window']},
    flight:{...flightTypes.flight,vehicle:'plane',path:'runway',brand:'Alpine Air',icon:'aircraft',views:['Cockpit','Outside','Wing view']},
    broom:{...flightTypes.broom,vehicle:'broom',path:'runway',brand:'Alpine Magic',icon:'broom',views:['Rider’s eyes','Chase view','Alongside']},
    sleigh:{...flightTypes.sleigh,vehicle:'sleigh',path:'runway',brand:'Santa’s Flight',icon:'sleigh',views:['Santa’s view','Chase view','Alongside']}
  };
  const rideInfo=()=>rides[settings.ride];
  const fleet=()=>rideInfo().fleet;
  const slot=()=>rideInfo().slot||settings.ride;
  const rideAction=()=>onSleigh()?'Fly with Santa':onBroom()?'Fly a broom':(flying()?'Fly':'Drive')+' the '+rideInfo().vehicle;
  const lightName=()=>onSleigh()?'Sleigh lanterns':onBroom()?'Broom light':flying()?'Landing lights':'Headlights';
  const letters=()=>settings.subject!=='numbers';
  const english=()=>settings.subject==='english';
  const hindi=()=>settings.subject==='hindi';
  const subject=()=>subjects[settings.subject];
  // Existing number tickets and practice ranges stay in their original save slots.
  const progress=()=>letters()?settings[settings.subject]:settings;
  function selectSubject(id){
    settings.subject=Object.hasOwn(subjects,id)?id:'numbers';
    document.querySelectorAll('[data-subject]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.subject===settings.subject));
    $('#subjectTitle').textContent=subject().title;
    $('#subjectTitle').lang=hindi()?'hi':'en';
    $('#tagline').textContent=rideAction()+'. Collect '+subject().unit+'.';
    document.title=subject().title+' Express • '+rideInfo().brand;
    $('#choices').lang=$('#digit').lang=hindi()?'hi':'en';
  }
  function setRide(ride){
    settings.ride=ride;
    const fly=flying(),car=driving(),broom=onBroom(),{vehicle,brand,icon}=rideInfo();
    const choice=broom?'rider':vehicle;
    length=fly?flightLength:car?roadLength:trainLength;
    document.body.classList.toggle('flying',fly);
    document.body.classList.toggle('broom',broom);
    document.body.classList.toggle('sleigh',onSleigh());
    document.body.classList.toggle('driving',car);
    document.querySelectorAll('[data-ride]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ride===ride));
    $('.brand b').textContent=brand;
    $('.brand use').setAttribute('href','#'+icon);
    $('#start span').textContent=fly?'Start flight':car?'Start drive':'Start ride';
    $('#driveTrain span').textContent=(fly?'Fly':'Drive')+' this '+vehicle;
    $('#depot h2').textContent='Choose your '+choice;
    for(const [id,label] of Object.entries({
      ride:rideAction(),depot:$('#depot h2').textContent,
      previous:'Previous '+choice,following:'Next '+choice,
      gasPedal:magicFlight()?'Boost':fly?'Increase thrust':'Accelerator pedal',brakePedal:fly?'Slow down':'Brake pedal',
      lights:lightName()
    }))$('#'+id).setAttribute('aria-label',label);
    $('#lights').title=lightName()+' (L)';
    $('#gasPedal span').textContent=magicFlight()?'Boost':fly?'Thrust':'Go';
    $('#brakePedal span').textContent=fly?'Slow':'Brake';
    $('#altitude').hidden=!fly;
    selectSubject(settings.subject);
  }
  setRide(Object.hasOwn(rides,settings.ride)?settings.ride:'train');
  document.querySelectorAll('[data-ride]').forEach(b=>b.onclick=()=>{setRide(b.dataset.ride);persist()});
  document.querySelectorAll('[data-subject]').forEach(b=>b.onclick=()=>{
    selectSubject(b.dataset.subject);persist();
  });
  // End with a full set of three, even for alphabets not divisible by three.
  function practiceSets(){
    const {items}=subject(),sets=[];
    for(let i=0;i<items.length;i+=3){
      const start=Math.min(i,items.length-3);
      sets.push(items.slice(start,start+3));
    }
    return sets;
  }
  const state={phase:'home',view:0,leg:0,n:1,s:0,speed:0,elapsed:0,power:2,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,marked:new Set()};
  let world,frame=0,last=0,route=[],messageTime=0,clock=0,chosenView=1;
  // Children can also say the signal letter aloud. Browsers without speech
  // recognition, and pages opened as local files, keep only the buttons.
  const Recognition=location.protocol==='file:'?null:window.SpeechRecognition||window.webkitSpeechRecognition;
  let recognizer=null,micBlocked=false;
  const trackOrder=[0,1,2];
  const walkingKeys=new Set();
  const inDepot=()=>state.phase==='depot';
  const cruising=()=>state.phase==='move';
  const vehicle=()=>fleet()[state[slot()]];
  const panel=$('#panel');
  const playing=()=>state.phase!=='home';
  const question=()=>['signal','platform','track','count'].includes(state.phase);
  const prompting=()=>question()||state.phase==='animal';
  const nudge=(id,on)=>$(id).classList.toggle('nudge',on);
  const paused=()=>panel.open || document.hidden;
  const watching=()=>state.phase==='cinema';
  const movie=$('#phonics'),playMovie=$('#playClip');
  let song={state:'video'};
  const notice=(text,duration=2)=>{$('#notice').textContent=text;messageTime=duration};

  // The motor and rail sound follow actual speed. All effects go through the same mute control.
  let ctx,master,noise,motor,whine,wind,filter,echo;
  function initSound(){
    if(ctx){wake();return}
    const AudioEngine=window.AudioContext||window.webkitAudioContext;
    if(!AudioEngine)return;
    ctx=new AudioEngine();
    ctx.onstatechange=()=>{clearTimeout(waking);waking=setTimeout(wake,500)};
    master=ctx.createGain();master.connect(ctx.destination);
    // Short, progressively softer reflections from the walls of the summit tunnel.
    echo=ctx.createGain();echo.gain.value=0;
    for(const delay of [.12,.23,.34]){
      const tap=ctx.createDelay(),gain=ctx.createGain();
      tap.delayTime.value=delay;gain.gain.value=.38-delay*.83;
      master.connect(tap).connect(gain).connect(echo);
    }
    echo.connect(ctx.destination);
    master.gain.value=settings.sound ? .66 : 0;
    noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;
    filter=ctx.createBiquadFilter();filter.type='lowpass';
    wind=ctx.createGain();wind.gain.value=0;
    src.connect(filter).connect(wind).connect(master);src.start();
    motor=ctx.createOscillator();motor.type='triangle';
    whine=ctx.createGain();whine.gain.value=0;motor.connect(whine).connect(master);motor.start();
  }
  // Sleep, a call or a change of speakers can pause the audio engine while the
  // sound button still shows on. Any tap or key, or returning to the tab, wakes it.
  // On iPad a video with sound and the audio engine cut each other off, and every
  // wake-up can freeze the game for a second. Songs normally play through the engine
  // (see loadSong). If one can't, the engine rests while the video has the speaker.
  let singing=false,waking;
  const wake=()=>{if(ctx&&!singing&&!document.hidden&&ctx.state!=='running')ctx.resume()?.catch?.(()=>{})};
  // iPad and iPhone accept a wake-up only as a finger lifts, not as it lands.
  for(const type of ['pointerdown','pointerup','touchend','click','keydown'])addEventListener(type,wake,true);
  // In the background, give up the speaker so this copy never fights another app for it.
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return wake();
    if(watching())movie.pause();
    ctx?.suspend()?.catch?.(()=>{});
  });
  // On iPad and iPhone the engine, chimes and voice count as "ambient" sound:
  // silent mode mutes them and a big-screen video ending can cut them off, while
  // the video itself keeps its sound. Ask for the same treatment as the video.
  // The iPad app (ios/) opens the game as a local file. There this request makes every
  // song that loads cut off the engine again and again, which freezes the game.
  try{if(navigator.audioSession&&location.protocol!=='file:')navigator.audioSession.type='playback'}catch{}
  // rolling() runs every frame. Schedule a change only when a target really
  // moves, so a long ride never piles up automation and chokes the audio thread.
  const aimed=new Map();
  function aim(param,value,t,ease,step=.002){
    const target=Math.round(value/step)*step;
    if(aimed.get(param)===target)return;
    aimed.set(param,target);param.setTargetAtTime(target,t,ease);
  }
  function rolling(v){
    if(!ctx)return;
    const t=ctx.currentTime;
    const reflection=world?.inTunnel?.(state.s) ? 1 : world?.inTube?.(state.s) ? .47 : 0;
    aim(echo.gain,reflection,t,.16);
    if(flying()){
      const power=Math.min(1,v*3.6/vehicle().speed);
      aim(wind.gain,power*.26,t,.25);aim(filter.frequency,400+power*1400,t,.2,1);
      aim(whine.gain,magicFlight()?0:power*.043,t,.26);
      aim(motor.frequency,(vehicle()?.prop?47:126)*(1+power*1.4),t,.29,1);
      return;
    }
    if(driving()){
      // Each upshift drops engine speed. Low-revving heavy vehicles have
      // a lower firing frequency than the sports and racing engines.
      const car=vehicle()||autos[0],ratio=v*3.6/car.speed;
      const shift=[.21,.35,.51,.69,.85,1].find(f=>ratio<=f)||1;
      const load=state.power===2?1:.52;
      const redline=car.length>7?103:car.model==='racer'?315:car.pull>6?228:167;
      aim(wind.gain,Math.min(.21,v*.0045),t,.19);
      aim(filter.frequency,190+Math.min(v,80)*17,t,.19,1);
      aim(whine.gain,v>.1?.064*load:0,t,.085);
      aim(motor.frequency,32+(redline-32)*ratio/shift,t,.12,1);
      return;
    }
    // Rumble and wind level off at high speed so the maglev stays pleasant to hear.
    aim(wind.gain,Math.min(.32,v*.014),t,.12);aim(filter.frequency,180+Math.min(v,60)*23,t,.12,1);
    aim(whine.gain,Math.min(.047,v*.005),t,.08);aim(motor.frequency,54+Math.min(v,40)*5.6+Math.max(0,v-40)*2,t,.12,1);
  }
  function note(hz,duration,volume,delay=0,type='sine'){
    if(!ctx||!settings.sound)return;
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(hz*.98,t);o.frequency.linearRampToValueAtTime(hz,t+.055);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.035);
    g.gain.setValueAtTime(volume*.76,t+duration*.53);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g).connect(master);o.start(t);o.stop(t+duration+.01);
  }
  function air(duration,volume,freq,delay=0){
    if(!ctx||!settings.sound)return;
    const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime+delay;
    src.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.7;
    g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    src.connect(f).connect(g).connect(master);src.start(t);src.stop(t+duration);
  }
  // Each engine has its own voice: a horn chord, steam whistle, tram bell, maglev chime or siren.
  function horn(){
    if(!playing()||paused())return;
    if(flying())return;
    const pitch=vehicle().tone,kind=vehicle().horn;
    if(kind==='bell')bell();
    else if(kind==='beep')for(const delay of [0,.24]){note(pitch,.18,.09,delay,'square');note(pitch*1.26,.18,.05,delay,'square')}
    else if(kind==='whistle'){
      for(const [hz,delay,length] of [[pitch,0,.42],[pitch*1.19,.05,.42],[pitch,.5,.75],[pitch*1.19,.55,.75]])note(hz,length,.07,delay,'sine');
      air(.5,.12,2600);air(.8,.1,2600,.5);
    }else if(kind==='chime')[1,1.25,1.5,2].forEach((r,i)=>note(pitch*r,.6,.09,i*.11));
    else if(kind==='siren')siren(pitch);
    else{
      for(const hz of [pitch,pitch*1.26,pitch*1.5]){
        note(hz,.87,.105,0,'triangle');note(hz*2,.74,.035,.04);
      }
      air(.45,.075,1200);
    }
    if(!settings.sound)notice(kind==='bell'?'Ding ding!':kind==='siren'?'Nee naw!':kind==='beep'?'Beep beep!':'Toot toot!',.85);
    if(state.phase==='animal')shoo();
  }
  function siren(pitch){
    if(!ctx||!settings.sound)return;
    const t=ctx.currentTime,o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();
    o.type='sawtooth';f.type='lowpass';f.frequency.value=1800;
    for(let i=0;i<4;i++)o.frequency.setValueAtTime(i%2?pitch*.75:pitch,t+i*.38);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.06,t+.04);
    g.gain.setValueAtTime(.06,t+1.4);g.gain.exponentialRampToValueAtTime(.0001,t+1.6);
    o.connect(f).connect(g).connect(master);o.start(t);o.stop(t+1.62);
  }
  function animalSound(kind){
    if(!ctx||!settings.sound)return notice(kind==='cow'?'Moooo!':'Baa baa!',1);
    const t=ctx.currentTime,o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();
    o.type='sawtooth';f.type='lowpass';f.Q.value=4;
    if(kind==='cow'){
      o.frequency.setValueAtTime(132,t);o.frequency.linearRampToValueAtTime(152,t+.3);o.frequency.linearRampToValueAtTime(104,t+1.1);
      f.frequency.setValueAtTime(380,t);f.frequency.linearRampToValueAtTime(900,t+.4);f.frequency.linearRampToValueAtTime(300,t+1.1);
    }else{
      for(let i=0;i<14;i++)o.frequency.setValueAtTime(i%2?300:322,t+i*.05);
      f.frequency.value=1400;
    }
    const length=kind==='cow'?1.15:.75;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.14,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+length);
    o.connect(f).connect(g).connect(master);o.start(t);o.stop(t+length+.02);
  }
  function bell(){
    if(onSleigh()){
      [1047,1319,1568,1319].forEach((hz,i)=>{
        note(hz,.48,.085,i*.12);note(hz*2.41,.23,.027,i*.12);
      });
      if(!settings.sound)notice('Jingle jingle!',1);
      return;
    }
    for(const delay of [0,.28]){
      note(784,1.15,.12,delay);note(1585,.76,.034,delay);
    }
    if(!settings.sound)notice('Ding ding!',.8);
  }
  function headlights(){
    state.lights=!state.lights;
    $('#lights').setAttribute('aria-pressed',state.lights);
    nudge('#lights',false);
    note(440,.08,.065);
    const dark=state.tunnelHint&&state.s<world.tunnelAt+70 || settings.time===2;
    notice(flying()?lightName()+' '+(state.lights?'on':'off'):state.lights?(dark?'Now we can see!':'Headlights on'):'Headlights off',1.2);
    if(state.lights&&dark)say('Now we can see!');
  }
  // Time of day and snow apply to the ride straight away and are remembered.
  function weather(){
    world?.setWeather(settings.time,settings.snow);
    $('#sky use').setAttribute('href',['#sunIcon','#sunsetIcon','#moonIcon'][settings.time]);
    $('#snow').setAttribute('aria-pressed',settings.snow);
  }
  function cycleTime(){
    settings.time=(settings.time+1)%3;persist();weather();
    note(523+settings.time*80,.12,.06);
    notice(times[settings.time],1.4);
    if(settings.time===2&&!state.lights){
      nudge('#lights',true);say('It is getting dark. Turn on the lights!');
    }else say(times[settings.time]);
  }
  function toggleSnow(){
    settings.snow=!settings.snow;persist();weather();
    note(880,.1,.05);notice(settings.snow?'Let it snow!':'Snow stopped',1.3);
  }
  const chime=()=>[659,830,988].forEach((hz,i)=>note(hz,.45,.12,i*.13));
  // The listening questions need an audible clue even without a browser voice.
  // listen.mp3 has uniform 1.6-second slots for 1–9, A–Z, the three colours and then 10–20.
  const clips=[...subjects.numbers.items.slice(0,9),...subjects.english.items,...colours,...subjects.numbers.items.slice(9)];
  // English instructions in english.mp3 (start and duration in seconds), printed by tools/english.mjs.
  // Each alphabet clip in listen.mp3 already includes the word "letter".
  const englishPrompts={
    platform:[0,1.2,'Find platform'],
    stop:[1.35,.9,'Find stop'],
    gate:[2.4,.75,'Find gate'],
    track:[3.3,.75,'Choose track'],
    road:[4.2,.65,'Choose road'],
    runway:[5,.85,'Choose runway'],
    rider:[6,1.45,'Find the passenger with'],
    ticket:[7.6,.95,'You earned ticket'],
    signal:[8.7,1.95,'What letter is on the yellow signal?'],
    traffic:[10.8,1.5,'Match the traffic light.'],
    sky:[12.45,1.65,'Match the letter in the sky.'],
    retry:[14.25,.85,'Try again!']
  };
  let hindiVoice,clipBuffer,englishBuffer,voiceTimer,speechId=0;
  const spokenClips=new Set();
  function quiet(){
    speechId++;
    clearTimeout(voiceTimer);
    for(const source of spokenClips)source.stop();
    spokenClips.clear();
    hindiVoice?.stop();
    window.speechSynthesis?.cancel();
  }
  async function recording(url){
    const response=await fetch(url);
    if(!response.ok)throw Error('Audio unavailable');
    return ctx.decodeAudioData(await response.arrayBuffer());
  }
  const listenAudio=()=>clipBuffer??=recording(window.railListen||'assets/listen.mp3?v=3')
    .catch(()=>clipBuffer=null);
  const englishAudio=()=>englishBuffer??=recording(window.railEnglish||'assets/english.mp3?v=2')
    .catch(()=>englishBuffer=null);
  function scheduleClip(audio,when,offset,duration){
    const source=ctx.createBufferSource();
    source.buffer=audio;source.connect(master);
    spokenClips.add(source);
    source.onended=()=>spokenClips.delete(source);
    source.start(when,offset,duration);
  }
  async function playClip(item,id){
    if(id!==speechId)return;
    const slot=clips.indexOf(item);
    if(!ctx||slot<0)return notice('Speech unavailable');
    const audio=await listenAudio();
    if(id!==speechId)return;
    if(!audio)return notice('Audio unavailable. Tap to retry');
    scheduleClip(audio,ctx.currentTime,slot*1.6,1.6);
  }
  async function sayEnglish(prompt,letter,manual=false){
    if(!settings.sound||(!settings.speech&&!manual))return;
    quiet();
    const id=speechId,[offset,duration,text]=englishPrompts[prompt];
    // A browser voice can start the sentence but silently drop the final letter.
    // Schedule both recordings together so the letter never depends on a speech event.
    const [intro,audio]=ctx?await Promise.all([englishAudio(),letter&&listenAudio()]):[];
    if(id!==speechId)return;
    if(letter&&!audio)return say('Letter '+letter+'! '+text+' letter '+letter+'!',letter,manual);
    if(!letter&&!intro)return say(text,undefined,manual);
    let when=ctx.currentTime+(prompt==='ticket'?.32:0);
    if(intro){
      scheduleClip(intro,when,offset,duration);
      when+=duration;
    }
    if(letter)scheduleClip(audio,when,clips.indexOf(letter)*1.6,1.6);
  }
  function sayHindi(prompt,letter,manual=false){
    if(!settings.sound||(!settings.speech&&!manual))return;
    quiet();hindiVoice?.play(prompt,letter);
  }
  function say(text,clue,manual=false){
    if(!settings.sound||(!settings.speech&&!manual))return;
    quiet();
    const id=speechId;
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
      if(clue!=null)playClip(clue,id);
      return;
    }
    const u=new SpeechSynthesisUtterance(text);
    u.lang='en-US';u.rate=.86;
    if(clue!=null){
      // Some devices accept speak() but never start a voice or report an error.
      const fallback=()=>{
        if(id!==speechId)return;
        quiet();
        playClip(clue,speechId);
      };
      u.onstart=()=>{if(id===speechId)clearTimeout(voiceTimer)};
      u.onerror=fallback;
      voiceTimer=setTimeout(fallback,2500);
    }
    try{window.speechSynthesis.speak(u)}catch{u.onerror?.()}
  }
  function listening(){
    return state.phase==='platform'||state.phase==='track';
  }
  function listenLabel(){
    const text=!settings.sound?'Unmute and listen':settings.speech?'Listen again':'Tap to listen';
    const free=state.phase==='track'&&settings.trackMode==='free';
    $('#instruction').textContent=free?'Choose any '+rideInfo().path:text;
    $('#repeat').setAttribute('aria-label',text);
  }
  function updateSound(){
    movie.muted=!settings.sound||song.state!=='video';
    $('#mute use').setAttribute('href',settings.sound?'#sound':'#silent');
    $('#mute').setAttribute('aria-label',settings.sound?'Mute':'Turn sound on');
    if(master)master.gain.value=settings.sound ? .66 : 0;
    if(!settings.sound)quiet();
    if(listening())listenLabel();
  }
  updateSound();
  $('#mute').onclick=()=>{settings.sound=!settings.sound;persist();updateSound();if(settings.sound&&playing()){initSound();repeat()}};
  if(!document.fullscreenEnabled)$('#full').hidden=true;
  $('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();

  // Dialogs pause the simulation, including boarding.
  function dialog(title,html,locked=false){
    $('#heading').textContent=title;$('#content').innerHTML=html;
    $('#dismiss').onclick=close;
    $('#dismiss').hidden=locked;panel.oncancel=e=>{if(locked)e.preventDefault()};
    rolling(0);quiet();stopListening();if(!panel.open)panel.showModal();
  }
  function close(){panel.close();last=performance.now()}
  const action=(id,text,primary=false)=>'<button id="'+id+'" class="'+(primary?'primary':'glass')+'">'+text+'</button>';
  const grid=items=>'<div lang="'+(hindi()?'hi':'en')+'" class="tickets'+(items.length>9?' alphabet':'')+'">'+
    items.map(item=>'<b class="'+(progress().tickets.includes(item)?'won':'')+'">'+item+'</b>').join('')+'</div>';
  const score=()=>'<p>'+progress().tickets.length+' of '+subject().items.length+' '+subject().unit+' collected</p>';
  $('#collection').onclick=()=>{
    dialog('My tickets',score()+grid(subject().items)+action('again',$('#start span').textContent,true));
    $('#again').onclick=start;
  };
  $('#help').onclick=()=>{
    const listenHelp='<p>Listen and choose the answer. Tap the yellow speaker on the board to hear the clue again.</p>'+
      (letters()?'<p>Every time you choose the right letter, watch its song on the big screen!</p>':'');
    const altitudeHelp='<p>Drag the altitude lever up or down to choose a height. Tap Auto to follow the route again. Landing is automatic.</p>';
    const activity=letters()?'At the station, tap the passenger carrying the letter on your ticket, or pick the matching letter below.':
      'At the station, count people and animals together, then choose the total.';
    if(driving()){
      dialog('How to drive','<p>Pick a car and listen for your stop. Hold the green pedal to speed up and the red pedal to brake. The car slows for bends and stops automatically at traffic lights, forks and passenger stops.</p>'+listenHelp+'<p>Match the traffic light, then choose the requested road at the fork. Beep the horn if an animal is on the road! Try the Mountain road, or Sea to drive through the glass tunnel under the water.</p><p>'+activity+' Earn a ticket at each stop.</p>'+action('again','Start drive',true));
      $('#again').onclick=start;return;
    }
    if(onSleigh()){
      dialog('Fly with Santa','<p>Choose a sleigh and listen for your gate. Hold Boost to speed up or Slow to glide. Santa steers automatically.</p>'+listenHelp+altitudeHelp+'<p>Ring the sleigh bells, try the camera views and turn on snow. Match the sky sign and choose a runway.</p><p>'+activity+' Earn a ticket at each stop.</p>'+action('again','Start flight',true));
      $('#again').onclick=start;return;
    }
    if(onBroom()){
      dialog('How to fly a broom','<p>Choose a rider and listen for your gate. Hold Boost to speed up or Slow to glide. Your broom steers automatically.</p>'+listenHelp+altitudeHelp+'<p>Match the sky sign, then choose a runway. Tap the camera to fly alongside your rider, see through their eyes or follow from behind.</p><p>'+activity+' Earn a ticket at each stop.</p>'+action('again','Start flight',true));
      $('#again').onclick=start;return;
    }
    if(flying()){
      dialog('How to fly','<p>Pick a plane and listen for your gate. Hold Thrust to speed up or Slow to ease off. Your plane takes off automatically.</p>'+listenHelp+altitudeHelp+'<p>Match the sky marker and choose a runway by tapping its sign or the matching button. Use the camera for cockpit, outside and wing views.</p><p>'+activity+' Your tickets count on every ride.</p>'+action('again','Start flight',true));
      $('#again').onclick=start;return;
    }
    dialog('How to play','<p>Choose Numbers, English or हिन्दी on the main menu. Pick a train and its coaches, then listen for your platform.</p>'+listenHelp+'<p>Hold the green pedal to speed up and the red pedal to brake. The train stops at signals and stations by itself. Match the signal, then choose the requested track. Toot the horn if an animal blocks the line!</p><p>Pick Mountain for a steeper ride, or Sea to ride under the water past fish and turtles. Switch on the lights before the tunnel. Try day, sunset, night and snow with the buttons on the left.</p><p>'+activity+' Earn a ticket at each stop.</p>'+action('again',$('#start span').textContent,true));
    $('#again').onclick=start;
  };
  $('#settings').onclick=()=>{
    dialog('Settings','<p>Practice '+subject().unit+'</p><div id="ranges"></div>'+action('voice','')+action('tracks','')+
      action('route','')+action('timeOfDay','')+action('snowfall','')+
      action('done','Done',true)+'<a href="numbers.html">Classic number trains and planes ↗</a>');
    function show(){
      $('#tracks').textContent=(flying()?'Runways · ':driving()?'Roads · ':'Tracks · ')+{number:letters()?'Match a letter':'Match a number',colour:'Match a colour',free:'Free choice'}[settings.trackMode];
      $('#timeOfDay').textContent='Time · '+times[settings.time];
      $('#route').textContent='Route · '+routeNames[worldRoute()];
      $('#snowfall').textContent='Snow '+(settings.snow?'on':'off');
      $('#voice').textContent='Spoken prompts '+(settings.speech?'on':'off');
      $('#ranges').replaceChildren();
      ['Auto',...practiceSets().map(set=>letters()?set.join(' '):set[0]+'–'+set[2])].forEach((text,i)=>{
        const b=document.createElement('button');b.textContent=text;if(hindi()&&i)b.lang='hi';b.setAttribute('aria-pressed',progress().range===i);
        b.onclick=()=>{progress().range=i;persist();show()};$('#ranges').append(b);
      });
    }
    show();
    $('#tracks').onclick=()=>{
      settings.trackMode=trackModes[(trackModes.indexOf(settings.trackMode)+1)%3];persist();show();
    };
    $('#route').onclick=()=>{
      const order=flying()?['valley','mountain']:['valley','mountain','sea'];
      settings.route=order[(order.indexOf(worldRoute())+1)%order.length];persist();show();
    };
    $('#timeOfDay').onclick=()=>{settings.time=(settings.time+1)%3;persist();weather();show()};
    $('#snowfall').onclick=()=>{settings.snow=!settings.snow;persist();weather();show()};
    $('#voice').onclick=()=>{settings.speech=!settings.speech;persist();show()};
    $('#done').onclick=close;
  };
  function pause(){
    if(!playing()||panel.open||inDepot())return;
    walkingKeys.clear();drag=null;
    if(watching())movie.pause();
    dialog('Ride paused',action('resume','Resume',true)+action('exit','Main menu'));
    const resume=()=>{close();if(watching())startMovie();else repeat()};
    $('#resume').onclick=$('#dismiss').onclick=resume;
    panel.oncancel=e=>{e.preventDefault();resume()};
    $('#exit').onclick=home;
  }
  $('#break').onclick=pause;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  function home(){
    clearMovie();
    close();quiet();rolling(0);cancelAnimationFrame(frame);
    leaveWalk();state.phase='home';$('#ride').hidden=true;$('#home').hidden=false;document.body.classList.remove('playing');
    $('#start').focus();
  }

  async function start(){
    close();initSound();
    if(window.offlineReady)await window.offlineReady;
    if(english()&&ctx){englishAudio();listenAudio()}
    if(hindi()){
      hindiVoice??=createHindiVoice(ctx,master);
      await document.fonts.load('800 138px Devanagari','अ').catch(()=>{});
    }
    if(playing())return;
    if((!world||world.route!==worldRoute()||world.ride!==settings.ride)&&!buildWorld())return;
    markRoute();
    for(const [id,{fleet,slot=id}] of Object.entries(rides)){
      state[slot]=fleet[settings[slot]]?settings[slot]:0;
    }
    state.departureLane=0;
    buildPicker();
    state.lights=settings.time!==0;state.view=0;state.s=-89;state.leg=0;state.n=1;state.speed=0;
    state.lane=null;state.walking=false;state.cleared=false;state.animal=null;state.tunnelHint=false;
    state.coaches=settings.coaches;
    $('#lights').setAttribute('aria-pressed',state.lights);nudge('#lights',false);
    weather();coachCount(settings.coaches,false);
    $('#home').hidden=true;$('#ride').hidden=false;document.body.classList.add('playing');
    phase('depot');selectVehicle(state[slot()]);
    last=performance.now();frame=requestAnimationFrame(loop);
  }
  // The valley and mountain routes are separate scenes. Switching builds the other one.
  function buildWorld(){
    if(!routes[settings.route])settings.route='valley';
    names=routes[worldRoute()];
    try{
      world?.dispose();world=null;
      world=alpineWorld($('#viewport'),names,length,worldRoute(),settings.ride);
    }catch(e){
      console.error(e);
      dialog(flying()?'Flight unavailable':driving()?'Car unavailable':'Train unavailable','<p>The 3D ride needs WebGL. Try a browser with hardware acceleration.</p><a href="numbers.html">Classic number game ↗</a>');
      return false;
    }
    weather();markRoute();
    return true;
  }
  function markRoute(){
    document.querySelectorAll('[data-route]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.route===worldRoute()));
    $('[data-route=sea]').hidden=flying();
  }
  document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{
    if(worldRoute()===b.dataset.route)return;
    settings.route=b.dataset.route;persist();
    buildWorld();note({mountain:330,sea:440}[settings.route]||523,.18,.07);
    if(flying())return say(settings.route==='mountain'?'Mountain flight!':'Valley flight!');
    const {vehicle}=rideInfo();
    say({mountain:'Mountain mode! The '+vehicle+' will climb up high.',sea:'Sea route! The '+vehicle+' will dive under the water to see the fish.'}[settings.route]||'Valley ride!');
  });
  function selectVehicle(index){
    const options=fleet(),i=(index+options.length)%options.length;
    state[slot()]=i;
    const choice=options[i];
    $('#engineName').textContent=choice.name;
    $('#engineInfo').textContent=choice.type+'  ·  '+choice.speed+' km/h  ·  '+length/1000+' km';
    $('#fleet').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
    note(440+24*i,.1,.05);
  }
  function stepVehicle(step){selectVehicle(state[slot()]+step)}
  function buildPicker(){
    $('#fleet').replaceChildren();
    fleet().forEach((spec,i)=>{
      const button=document.createElement('button');
      const icon=flying()?rideInfo().icon:driving()?'car-'+spec.icon:'tr-'+spec.icon;
      button.innerHTML='<svg aria-hidden="true"><use href="#'+icon+'"/></svg><span>'+spec.type+'</span>';
      button.style.setProperty('--paint','#'+spec.color.toString(16).padStart(6,'0'));
      button.onclick=()=>selectVehicle(i);$('#fleet').append(button);
    });
  }
  // Choosing how many coaches to pull is a small counting task of its own.
  function coachCount(n,speak=true){
    settings.coaches=state.coaches=n;persist();
    document.querySelectorAll('[data-coaches]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.coaches===n));
    if(speak){note(392+n*70,.14,.07);say(n+(n===1?' coach':' coaches'))}
  }
  document.querySelectorAll('[data-coaches]').forEach(b=>b.onclick=()=>coachCount(+b.dataset.coaches));
  $('#previous').onclick=()=>stepVehicle(-1);
  $('#following').onclick=()=>stepVehicle(1);
  $('#back').onclick=home;
  $('#driveTrain').onclick=()=>{
    settings[slot()]=state[slot()];
    persist();chosenView=1;
    // Visit each branch exactly once per guided ride, in a new order each time.
    for(let i=2;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [trackOrder[i],trackOrder[j]]=[trackOrder[j],trackOrder[i]];
    }
    // One of the first two legs has a cow or a flock of sheep on the line. The third leg has the tunnel instead.
    state.animal=flying()?null:{leg:Math.floor(Math.random()*2),kind:Math.random()<.5?'cow':'sheep',side:Math.random()<.5?-1:1,gone:false};
    const {tickets,range}=progress(),sets=practiceSets();
    const next=sets.find(set=>set.some(item=>!tickets.includes(item)));
    // Keep the chosen set in display order even when Auto reorders the targets.
    state.practiceSet=sets[range-1]||next;
    route=(state.practiceSet||sets[0]).slice();
    if(!range){
      route.sort((a,b)=>Number(tickets.includes(a))-Number(tickets.includes(b)));
      if(!next){
        const pool=subject().items.slice();
        route=route.map(()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
      }
    }
    beginLeg();
  };
  $('#start').onclick=start;
  function beginLeg(){
    state.acceleration=0;state.s=state.leg*length;state.target=route[state.leg];state.cleared=false;state.diveHint=false;
    if(flying()){
      state.altitude=state.flightSlope=0;
      state.altitudeTarget=state.approachHeight=null;
      showAltitude();
    }
    state.departureLane=state.leg?(state.lane??0):0;
    state.lane=null;state.n=letters()?3:state.target;
    // Big groups board faster so the wait for the ticket stays about the same.
    state.pace=Math.min(.32,3.2/state.n);
    state.marked.clear();state.speed=0;instruments();power(1);
    // After collecting every ticket, Auto can mix numbers from different sets.
    const options=letters()?route.slice():state.practiceSet||practiceSets().find(set=>set.includes(state.target));
    state.options=options;
    const others=options.filter(item=>item!==state.target);
    state.signal=others[Math.floor(Math.random()*2)];
    state.track=options[trackOrder[state.leg]];
    state.riderLetters=letters()?options.slice():null;
    if(state.riderLetters){
      for(let i=2;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [state.riderLetters[i],state.riderLetters[j]]=[state.riderLetters[j],state.riderLetters[i]];
      }
    }
    world.setLesson(state);ask('platform');
  }
  const heightControl=$('#heightControl'),lever=$('#heightLever'),autoHeight=$('#autoHeight');
  function showAltitude(){
    const auto=state.altitudeTarget===null;
    const metres=Math.round(state.altitude);
    const readout=$('#altitude'),text=metres+' m high';
    if(readout.textContent!==text)readout.textContent=text;
    if(auto)lever.value=metres;
    $('#heightTarget').textContent=(state.altitudeTarget??metres)+' m';
    autoHeight.setAttribute('aria-pressed',auto);
    lever.setAttribute('aria-valuetext',auto?'Automatic, '+metres+' metres':lever.value+' metres');
  }
  function setAltitude(target){
    if(heightControl.hidden||paused())return;
    state.altitudeTarget=target;
    showAltitude();
  }
  lever.oninput=()=>setAltitude(lever.valueAsNumber);
  // After dragging, the up and down arrows still operate the speed pedals.
  lever.onpointerup=()=>lever.blur();
  autoHeight.onclick=()=>setAltitude(null);

  // power: 0 brake, 1 coast, 2 accelerate. The on-screen pedals work while held; the cab desk buttons latch.
  function power(p){
    state.power=p;state.idle=0;
    $('#brakePedal').setAttribute('aria-pressed',p===0);
    $('#gasPedal').setAttribute('aria-pressed',p===2);
    if(p===2)nudge('#gasPedal',false);
  }
  document.querySelectorAll('[data-pedal]').forEach(b=>{
    const p=+b.dataset.pedal;
    b.onpointerdown=e=>{e.preventDefault();power(p);try{b.setPointerCapture(e.pointerId)}catch{}};
    const release=()=>{if(state.power===p)power(1)};
    b.onpointerup=release;b.onlostpointercapture=release;b.onpointercancel=release;
    b.oncontextmenu=e=>e.preventDefault();
  });
  $('#toot').onclick=horn;
  $('#lights').onclick=headlights;
  $('#sky').onclick=cycleTime;
  $('#snow').onclick=toggleSnow;
  $('#bell').onclick=bell;
  let drag=null;
  const viewport=$('#viewport');
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const walkAllowed=()=>!flying()&&!driving()&&(cruising()||state.phase==='platform');
  function leaveWalk(){
    walkingKeys.clear();state.walking=false;drag=null;
  }
  function toggleWalk(){
    if(!walkAllowed())return;
    if(state.walking){leaveWalk();notice('');repeat()}
    else{
      state.walking=true;drag=null;
      state.walk={x:0,z:-.32,steps:0,yaw:0,pitch:-.22};
      quiet();notice('Drag to look · WASD or pad to walk',2.4);
    }
    layout();
  }
  $('#walk').onclick=toggleWalk;
  $('#leave').onclick=toggleWalk;
  $('#faceFront').onclick=()=>Object.assign(state.walk,{yaw:0,pitch:-.22});
  function stepWalk(dt){
    const w=state.walk;
    const f=Number(walkingKeys.has('w'))-Number(walkingKeys.has('s'));
    const r=Number(walkingKeys.has('d'))-Number(walkingKeys.has('a'));
    const turn=Number(walkingKeys.has('arrowleft'))-Number(walkingKeys.has('arrowright'));
    const pitch=Number(walkingKeys.has('arrowup'))-Number(walkingKeys.has('arrowdown'));
    w.yaw+=turn*dt*1.8;w.pitch=clamp(w.pitch+pitch*dt,-1.36,1.12);
    if(!r&&!f)return;
    const step=dt*1.66/Math.hypot(r,f);
    const x=clamp(w.x+(r*Math.cos(w.yaw)-f*Math.sin(w.yaw))*step,-1.17,1.17);
    const z=clamp(w.z-(f*Math.cos(w.yaw)+r*Math.sin(w.yaw))*step,-1.31,2.19);
    // Slide along the fold-down seats, leaving the centre aisle open.
    if(z<=1.57 || Math.abs(x)<.5)Object.assign(w,{x,z});
    else if(w.z<=1.57)Object.assign(w,{x,z:1.57});
    else w.z=z;
    w.steps+=dt*8;
  }
  document.querySelectorAll('[data-walk]').forEach(b=>{
    b.onpointerdown=e=>{
      b.setPointerCapture(e.pointerId);walkingKeys.add(b.dataset.walk);
    };
    b.onlostpointercapture=()=>walkingKeys.delete(b.dataset.walk);
  });
  addEventListener('blur',()=>walkingKeys.clear());
  viewport.onpointerdown=e=>{
    if(paused())return;
    if(!state.walking&&listening()&&world.hitSpeaker(state,e.clientX,e.clientY)){
      replay();return;
    }
    if(state.phase==='track'){
      const index=world.hitTrack(state.leg,e.clientX,e.clientY);
      if(index>=0)answer(state.options[index]);
      return;
    }
    if(state.phase==='count')return countPassenger(e);
    if(state.phase==='animal'){
      if(world.hitAnimal(e.clientX,e.clientY)){animalSound(state.animal.kind);notice('Toot the horn to move them!',1.6)}
      return;
    }
    if(!cruising()&&!state.walking)return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:state.walk?.yaw,pitch:state.walk?.pitch,moved:false};
    viewport.setPointerCapture(e.pointerId);
  };
  viewport.onlostpointercapture=()=>drag=null;
  viewport.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>6)drag.moved=true;
    if(state.walking){
      state.walk.yaw=drag.yaw+dx*4.3/innerWidth;
      state.walk.pitch=clamp(drag.pitch+dy*2.35/innerHeight,-1.36,1.12);
    }else{
      state.pan=clamp(dx*2/innerWidth,-1,1);state.tilt=clamp(dy/innerHeight,-.27,.23);
    }
  };
  viewport.onpointerup=e=>{
    if(!state.walking||!drag||drag.moved||paused())return;
    const action=world.hitControl(e.clientX,e.clientY);
    if(!action)return;
    if(action==='horn')return horn();
    if(action==='bell')return bell();
    if(action==='lights')return headlights();
    if(!cruising())return notice('Find your platform first');
    power(['brake','coast','go'].indexOf(action));note(370,.09,.065);
  };
  function layout(){
    const walking=state.walking;
    $('#depot').hidden=!inDepot();
    $('#ride .left').hidden=inDepot();
    $('#drive').hidden=!cruising();
    $('#cinema').hidden=!watching();
    $('#ride').classList.toggle('watching',watching());
    heightControl.hidden=!flying()||!cruising()||state.s-state.leg*length>=flightStops.approach;
    $('#challenge').hidden=walking||!prompting();
    nudge('#toot',state.phase==='animal');
    $('#view').hidden=walking||!cruising();
    $('#walk').hidden=walking||!walkAllowed();
    $('#cabTools').hidden=!walking;
    $('#frame').hidden=flying()?(magicFlight()||!cruising()||state.view!==2):
      walking||!['move','signal','green'].includes(state.phase)||state.view===1;
    $('#frame').className=cruising()&&state.view===2?'window':'';
    $('#switches').hidden=inDepot()||watching()||['track','switched','count','boarding'].includes(state.phase);
    $('#extras').hidden=!cruising()||walking;
    $('#ride').classList.toggle('walking',walking);
    $('#ride').classList.toggle('junction',['track','switched'].includes(state.phase));
    $('#ride').classList.toggle('herd',state.phase==='animal');
    $('#ride').classList.toggle('matching',letters()&&state.phase==='count');
  }
  function phase(name){
    leaveWalk();stopListening();state.pan=state.tilt=0;
    state.phase=name;state.elapsed=0;notice('');
    layout();
    $('#destination').textContent=names[state.leg+(name==='platform'?0:1)];
  }
  function switchView(){
    if(!cruising()||state.walking)return;
    state.pan=state.tilt=0;chosenView=state.view=(state.view+1)%3;
    layout();
    notice(rideInfo().views[state.view],1.25);
  }
  $('#view').onclick=switchView;
  function replay(){
    if(paused()||state.walking||!prompting())return;
    if(listening()){
      initSound();
      if(!settings.sound){settings.sound=true;persist();updateSound()}
      if(!state.reduced)$('#repeat').animate([{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:180});
    }
    repeat(true);
  }
  function repeat(manual=false){
    if(state.walking)return;
    const fly=flying(),car=driving(),mode=settings.trackMode,{path}=rideInfo();
    const stop=fly?'gate':car?'stop':'platform';
    if(letters()){
      const speak=hindi()?sayHindi:sayEnglish;
      if(state.phase==='platform')return speak(stop,state.target,manual);
      if(state.phase==='signal')return speak(fly?'sky':car&&english()?'traffic':'signal',undefined,manual);
      if(state.phase==='track'&&mode==='number')return speak(path,state.track,manual);
      if(state.phase==='count')return speak('rider',state.target,manual);
    }
    if(state.phase==='platform')return say('Find '+stop+' number '+state.target+'!',state.target,manual);
    if(state.phase==='track'){
      if(mode==='free')return say('Choose any '+path+'!',undefined,manual);
      if(mode==='colour'){
        const colour=colours[trackOrder[state.leg]];
        return say('Choose the '+colour+' '+path+'!',colour,manual);
      }
      return say('Choose '+path+' number '+state.track+'!',state.track,manual);
    }
    const where=car?'road':'track',toot=car?'Beep':'Toot';
    if(state.phase==='animal')say(state.animal.kind==='cow'?'Moo! A cow is on the '+where+'. '+toot+' the horn!':'Baa! Sheep are on the '+where+'. '+toot+' the horn!',undefined,manual);
    if(state.phase==='signal')say(fly?'Match the number in the sky.':'What number is on the '+(car?'traffic light':'yellow signal')+'?',undefined,manual);
    if(state.phase==='count')say('How many passengers? Animals count too! Tap each one to count.',undefined,manual);
  }
  $('#repeat').onclick=replay;
  function ask(name){
    state.view=0;phase(name);
    // Load the song straight away, starting inside the tap that begins the ride.
    // Delaying it stopped the big screen playing by itself, with sound, on iPad.
    if(question())loadMovie(answerTarget());
    const car=driving(),{path}=rideInfo();
    $('#digit').textContent=name==='count'&&letters()?state.target:'';
    $('#repeat').classList.toggle('listen',listening());
    if(listening())listenLabel();
    else{
      $('#repeat').setAttribute('aria-label','Repeat the question');
      $('#instruction').textContent={
        signal:flying()?'Match the sky sign':car?'Match the traffic light':'Match the signal',
        count:letters()?'Find the rider with':'Tap passengers to count',
        animal:(state.animal?.kind==='cow'?'Cow':'Sheep')+' on the '+(car?'road! Beep':'track! Toot')+' the horn'}[name];
    }
    const choices=$('#choices');choices.replaceChildren();
    if(name==='animal'){
      const button=document.createElement('button');button.id='shoo';
      button.innerHTML='<svg><use href="#horn"/></svg>';button.setAttribute('aria-label','Toot the horn');
      button.onclick=horn;choices.append(button);
      return repeat();
    }
    const options=name==='count'&&letters()?state.riderLetters:state.options;
    options.forEach((item,i)=>{
      const button=document.createElement('button');button.textContent=item;
      if(name==='track'){
        button.dataset.direction=['↖','↑','↗'][i];
        button.classList.add('lane'+i);
        button.setAttribute('aria-label',colours[i]+' '+path+' '+item);
      }
      button.onclick=()=>answer(item);choices.append(button);
    });
    if(name==='signal'&&letters()&&Recognition&&!micBlocked){
      const button=document.createElement('button');button.id='speak';
      button.innerHTML='<svg><use href="#mic"/></svg>';
      button.setAttribute('aria-label',hindi()?'अक्षर बोलो':'Say the letter');
      button.onclick=listenForLetter;choices.append(button);
    }
    repeat();
  }
  const answerTarget=()=>state.phase==='signal'?state.signal:state.phase==='track'?state.track:state.target;
  function answer(item){
    if(paused()||!question()||state.walking)return;
    const b=[...$('#choices').children].find(b=>b.textContent===String(item));if(!b)return;
    if(item!==answerTarget()&&!(settings.trackMode==='free'&&state.phase==='track')){
      if(state.phase==='count'&&!letters()){
        state.marked.clear();
        $('#instruction').textContent='Tap passengers to count';
      }
      note(330,.24,.09);
      notice('Try again!',2);
      if(hindi())sayHindi('retry');else if(english())sayEnglish('retry');else say('Try again!');
      return;
    }
    if(listening())quiet();
    // Every right letter is sung on the big screen in the same tap, wherever
    // it is chosen. The ride carries on from there when the song ends.
    if(loadMovie(item)){
      const from=state.phase;
      if(from==='track')state.lane=state.options.indexOf(item)-1;
      if(from==='signal')state.cleared=true;
      return showMovie(from!=='count'?move:()=>{
        state.view=0;phase('boarding');air(.9,.18,1350);notice(item+' · All aboard!',2);
      });
    }
    chime();
    if(state.phase==='track'){
      state.lane=state.options.indexOf(item)-1;
      phase('switched');
      $('#challenge').hidden=false;b.classList.add('correct');
      air(.38,.35,430);air(.33,.27,360,.26);
      const colour=colours[state.lane+1];
      if(flying()){
        notice('Runway '+item+'!',1.2);
        if(hindi())sayHindi('correct',item);else say('Runway '+item+'!');
        return;
      }
      const {path}=rideInfo(),Path=path[0].toUpperCase()+path.slice(1);
      notice((settings.trackMode==='colour'?colour[0].toUpperCase()+colour.slice(1)+' '+path+' ':Path+' ')+item+'!',1.2);
      if(hindi())sayHindi('correct',item);
      else say(settings.trackMode==='colour'?'The '+colour+' '+path+'!':Path+' '+item+'!');
    }else if(state.phase==='count'){
      phase('boarding');air(.9,.18,1350);
      if(letters()){
        notice(item+' · All aboard!',2);
        if(hindi())sayHindi('correct',item);else say('Yes! '+item+'! All aboard!');
      }else{
        const total=item+(item===1?' passenger':' passengers');
        notice(total+' aboard!',1.85+item*state.pace);say(total+'! All aboard!');
      }
    }else{
      const signal=state.phase==='signal';
      state.cleared=signal;
      phase(signal?'green':'depart');
      $('#challenge').hidden=false;b.classList.add('correct');
      notice(flying()?(signal?'Clear skies!':'Ready for takeoff!'):signal?'Green light!':'All aboard!',1.15);
      if(hindi())sayHindi('correct',item);else say('Yes! '+(letters()?'Letter ':'Number ')+item+'!');
    }
  }
  // Ways a recogniser may write an English letter said on its own.
  const englishSpoken={A:'ay eh hey',B:'be bee bea',C:'see sea si',D:'dee de',E:'ee',F:'ef eff',G:'gee ji jee',
    H:'aitch age etch each',I:'eye aye ai',J:'jay jae',K:'kay okay ok cay',L:'el ell elle',M:'em am',N:'en in',
    O:'oh owe',P:'pee pea',Q:'queue cue kyu',R:'are ar our',S:'es ess',T:'tee tea',U:'you yu',V:'vee',
    W:'doubleu doubleyou',X:'ex eggs',Y:'why wai wye',Z:'zee zed'};
  const spokenForms=item=>hindi()?hindiSpokenForms(item):[item.toLowerCase(),...englishSpoken[item].split(' ')];
  // Take the first transcript that names exactly one of the letters on screen.
  function heardLetter(transcripts){
    for(const transcript of transcripts){
      const words=transcript.normalize('NFC').toLowerCase().replace(/[।॥.,!?'"’]/g,' ').split(/\s+/).filter(Boolean);
      words.push(words.join(''));
      const matches=state.options.filter(item=>spokenForms(item).some(form=>words.includes(form)));
      if(matches.length===1)return matches[0];
    }
    return null;
  }
  function listenForLetter(){
    if(paused()||state.phase!=='signal'||state.walking)return;
    // A second tap stops listening.
    if(recognizer){stopListening();notice('');return}
    quiet();
    const r=recognizer=new Recognition(),button=$('#speak');
    const unheard=()=>hindi()?'सुनाई नहीं दिया, फिर से बोलो':'I didn’t hear you. Try again!';
    r.lang=hindi()?'hi-IN':'en-US';r.interimResults=false;r.continuous=false;r.maxAlternatives=5;
    let done=false;
    const retry=text=>{done=true;notice(text,2.2)};
    r.onresult=e=>{
      const item=heardLetter([...e.results[0]].map(a=>a.transcript));
      if(item==null)return retry(hindi()?'समझ नहीं आया, फिर से बोलो':'I didn’t catch that. Say it again!');
      done=true;notice('');answer(item);
    };
    r.onerror=e=>{
      if(e.error==='aborted'){done=true;return}
      if(e.error==='not-allowed'||e.error==='service-not-allowed'){
        micBlocked=true;$('#speak')?.remove();
        return retry(hindi()?'माइक की अनुमति नहीं मिली':'Microphone not allowed');
      }
      retry(e.error==='network'?(hindi()?'बोलने के लिए इंटरनेट चाहिए':'Speaking needs the internet'):unheard());
    };
    r.onend=()=>{
      if(recognizer===r)recognizer=null;
      button?.classList.remove('listening');
      if(!done&&state.phase==='signal')notice(unheard(),2.2);
      wake();
    };
    try{r.start();button?.classList.add('listening');notice(hindi()?'बोलो…':'Listening…',8)}
    catch{recognizer=null}
  }
  function stopListening(){
    const r=recognizer;recognizer=null;
    if(!r)return;
    r.onresult=r.onerror=r.onend=null;
    try{r.abort()}catch{}
    $('#speak')?.classList.remove('listening');
    wake();
  }
  function countPassenger(e){
    if(state.phase!=='count'||paused())return;
    const index=world.hitPassenger(e.clientX,e.clientY);
    if(index<0||state.marked.has(index))return;
    if(letters())return answer(state.riderLetters[index]);
    notice('');
    state.marked.add(index);
    const count=state.marked.size;
    $('#instruction').textContent='How many passengers?';
    note(390+count*54,.22,.13);say(String(count));
  };
  function shoo(){
    phase('shoo');
    const kind=state.animal.kind;
    setTimeout(()=>animalSound(kind),350);
    notice(kind==='cow'?'Bye bye, cow!':'Bye bye, sheep!',2);
    say(kind==='cow'?'Bye bye, cow!':'Bye bye, sheep!');
  }
  // Load only the expected letter while its question is on screen, ready to
  // play on the giant screen as soon as the letter is chosen.
  // Numbers and the few Hindi letters the songs leave out have no clip.
  let afterMovie=null;
  function loadMovie(letter){
    const name=hindi()?hindiClips[letter]:letter;
    if(!name||!letters()){clearMovie();return false}
    const src='assets/phonics/'+(english()?'':'hindi/')+name+'.mp4?v=2';
    if(movie.getAttribute('src')===src)return true;
    movie.setAttribute('aria-label',english()?'Phonics Song 2 · Letter '+letter+' · KidsTV123':
      'Hindi Varnamala Geet · '+letter+' · ChuChu TV');
    movie.lang=english()?'en':'hi';
    loadSong(src);
    movie.src=src;
    return true;
  }
  // The picture plays silently while its soundtrack goes through the game's own
  // audio engine, so on iPad the two never compete for the speaker. A page opened
  // straight from Finder can't read the file, so there the video keeps its sound.
  function loadSong(src){
    stopSong();
    const next=song={state:ctx?'loading':'video'};
    updateSound();
    if(!ctx)return;
    const request=new XMLHttpRequest();
    const fail=()=>{
      if(song!==next)return;
      next.state='video';
      if(watching()){singing=true;ctx.suspend()?.catch?.(()=>{})}
      updateSound();
    };
    request.onload=()=>ctx.decodeAudioData(request.response).then(buffer=>{
      if(song!==next)return;
      next.state='engine';next.buffer=buffer;
      if(watching()&&!movie.paused)playSong();
    }).catch(fail);
    request.onerror=fail;
    try{request.open('GET',src);request.responseType='arraybuffer';request.send()}catch{fail()}
  }
  function playSong(){
    stopSong();
    if(!song.buffer||movie.currentTime>=song.buffer.duration)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    // Undo the master level so a song is as loud as its video was.
    gain.gain.value=1/.66;
    source.buffer=song.buffer;source.connect(gain).connect(master);
    source.start(0,movie.currentTime);
    song.source=source;
  }
  function stopSong(){
    try{song.source?.stop()}catch{}
    song.source=null;
  }
  movie.addEventListener('playing',playSong);
  for(const type of ['pause','waiting','ended','emptied'])movie.addEventListener(type,stopSong);
  function clearMovie(){
    if(!movie.hasAttribute('src'))return;
    movie.pause();movie.removeAttribute('src');movie.load();
    // The song has let go of the speaker, so the game's own sound can return.
    singing=false;wake();
  }
  async function startMovie(){
    playMovie.hidden=true;
    if(movie.error||movie.ended)return finishMovie();
    if(song.state==='video'){singing=true;ctx?.suspend()?.catch?.(()=>{})}
    try{await movie.play()}
    catch{
      // Some mobile browsers require a fresh tap for audible playback.
      if(watching()&&!paused())playMovie.hidden=false;
    }
  }
  function finishMovie(){
    if(!watching())return;
    clearMovie();
    const next=afterMovie;afterMovie=null;next();
  }
  function showMovie(next){
    afterMovie=next;
    quiet();rolling(0);
    state.view=1;phase('cinema');
    startMovie();
  }
  movie.onended=finishMovie;
  movie.onerror=()=>{
    if(!movie.hasAttribute('src'))return;
    if(!watching())return clearMovie();
    finishMovie();notice('Song unavailable',1.5);
  };
  playMovie.onclick=startMovie;
  $('#skipClip').onclick=finishMovie;
  function move(){
    state.view=chosenView;phase('move');power(1);state.autoBrake=false;
    if(flying()){
      if(state.lane!==null)notice('Landing at '+names[state.leg+1],1.65);
      else if(!state.cleared){notice(magicFlight()?'Hold Boost to fly faster':'Hold Thrust to fly faster',2.6);air(1.4,.21,480)}
      return;
    }
    const clear=state.animal?.leg===state.leg&&state.animal.gone&&!state.cleared;
    notice((state.lane!=null?'Next stop · '+names[state.leg+1]:state.cleared?'Junction ahead':clear?(driving()?'The road is clear!':'The line is clear!'):{mountain:'Up the mountain we go!',sea:'Off to the sea!'}[worldRoute()]||'Off we go!')+' Hold the green pedal',2.4);
    nudge('#gasPedal',true);state.idleHint=false;
  }
  function award(){
    const {tickets}=progress();
    if(!tickets.includes(state.target))tickets.push(state.target);
    persist();
    const final=state.leg===route.length-1;
    dialog(final?(flying()?'Flight complete!':names.at(-1)+' reached!'):'Ticket earned!',grid(final?route:[state.target])+score()+
      action('next',final?(flying()?'Fly again':driving()?'Drive again':'Ride again'):flying()?'Next gate':driving()?'Next stop':'Next platform',true)+(final?action('exit','Main menu'):''),true);
    chime();
    if(hindi())sayHindi('ticket',state.target);
    else if(english()&&!final)sayEnglish('ticket',state.target);
    else say(final?(flying()?'Flight complete!':'You made it to '+names.at(-1)+'!'):
      'You earned ticket '+(letters()?'':'number ')+state.target+'!');
    $('#next').onclick=()=>{
      if(final){home();start();return}
      close();state.leg++;beginLeg();
    };
    if(final)$('#exit').onclick=home;
  }
  const dial=$('#dial').getContext('2d');
  let lastSpeed='';
  function instruments(){
    const km=Math.round(state.speed*3.6),max=dialMax(vehicle());
    if(km+'/'+max===lastSpeed)return;
    lastSpeed=km+'/'+max;$('#speed strong').textContent=km;
    dial.save();dial.translate(200,200);
    dial.fillStyle='#111e25';dial.fillRect(-200,-200,400,400);
    dial.font='bold 25px Arial';dial.textAlign='center';dial.textBaseline='middle';
    const angle=k=>(k/max*1.5-.75)*Math.PI;
    const tick=max>500?10:max>200?5:2,major=max>500?100:max>200?50:20;
    for(let k=0;k<=max;k+=tick){
      const a=angle(k);
      dial.save();dial.rotate(a);
      dial.fillStyle=k>max*.8?'#ff7549':'#daf6f3';
      dial.fillRect(-2,-174,4,k%(major/2)?11:22);dial.restore();
      if(!(k%major)){
        dial.fillStyle='#deedee';dial.fillText(k,126*Math.sin(a),-126*Math.cos(a));
      }
    }
    dial.fillStyle='#b7d8d9';dial.fillText('km/h',0,96);
    dial.rotate(angle(km));dial.fillStyle='#ff5432';
    dial.beginPath();dial.moveTo(-9,35);dial.lineTo(0,-159);dial.lineTo(9,35);dial.fill();
    dial.fillStyle='#73868b';dial.beginPath();dial.arc(0,0,19,0,Math.PI*2);dial.fill();dial.restore();
  }
  // Assisted flight keeps enough airspeed to complete the route without
  // requiring a continuous press. Lesson stops pause the flight in place.
  function fly(dt){
    const stop=!state.cleared?'signal':state.lane===null?'track':'count';
    const d=state.s-state.leg*length,limit=stop==='count'?length:flightStops[stop],maxSpeed=vehicle().speed/3.6;
    const cruise=maxSpeed*[.38,.67,1][state.power];
    const target=Math.min(cruise,Math.sqrt(2*12*(length-d)));
    const before=state.speed;
    state.speed+=clamp(target-before,-15*dt,13*dt);
    const next=Math.min(limit,d+dt*(before+state.speed)/2);
    state.s=state.leg*length+next;
    if(d<flightStops.takeoff&&next>=flightStops.takeoff){
      if(onSleigh()&&settings.sound)bell();
      notice('Takeoff!',1.1);
    }
    if(d<flightStops.touchdown&&next>=flightStops.touchdown){air(.63,.28,290);notice('Touchdown!',1.3)}
    if(limit-next<.025){
      state.s=state.leg*length+limit;
      if(stop==='count')state.speed=0;
      ask(stop);
    }
    advanceAltitude(state,worldRoute(),settings.ride,d,next,dt);
    if(d<flightStops.approach&&next>=flightStops.approach){
      heightControl.hidden=true;
      if(state.altitudeTarget!==null)notice('Automatic landing',1.6);
    }
    showAltitude();
    instruments();rolling(cruising()?state.speed:0);
  }
  function travel(dt){
    if(flying())return fly(dt);
    const herd=state.animal?.leg===state.leg?state.animal:null;
    const stop=herd&&!herd.gone?'animal':!state.cleared?'signal':state.lane==null?'track':'count';
    const target=state.leg*length+{animal:world.animalAt-17,signal:world.lead+120,track:world.lead+151,count:length}[stop];
    if(!state.lights&&!state.tunnelHint&&state.s>world.tunnelAt-Math.max(75,state.speed*6)&&state.s<world.tunnelAt){
      state.tunnelHint=true;nudge('#lights',true);
      notice('Tunnel ahead! Turn on the lights',3);say('A tunnel is coming. Turn on the lights!');
    }
    const dive=world.diveAt!=null&&state.s-state.leg*length;
    if(dive!==false&&!state.diveHint&&dive>world.diveAt-Math.max(60,state.speed*4)&&dive<world.diveAt+300){
      state.diveHint=true;
      notice('Under the sea! Look for the fish',3);say('Here we go, under the sea! Can you see the fish and the turtles?');
    }
    const remaining=target-state.s;
    const car=driving(),spec=vehicle(),top=spec.speed/3.6,grade=world.grade(state.s),v0=state.speed;
    const {pull,brake}=car?{pull:spec.pull,brake:spec.length>7?4.5:6.6}:trainRates(top,!state.cleared&&!herd?.gone);
    let acc;
    if(car){
      const throttle=pull*Math.max(0,1-(v0/top)**2)**.72;
      const coast=-.13-.00036*v0*v0;
      acc=(state.power===2?throttle:state.power===0?-brake*1.18:coast)-9.81*grade;
      // Look through the next bend and leave enough room to slow down.
      const lateral=spec.length>7?2.4:spec.pull>6?7:4;
      const horizon=v0*v0/(2*brake)+20;
      for(let d=0;d<horizon;d+=10){
        const curvature=Math.abs(world.curvature(state.s+d,state.lane??0));
        if(curvature<.00001)continue;
        const safeSpeed=Math.sqrt(lateral/curvature+2*brake*d);
        acc=Math.min(acc,Math.max(-brake,(safeSpeed-v0)*2));
      }
    }else{
      acc=state.power===2?pull*Math.pow(Math.max(0,1-v0/top),.3)-grade*5
        :state.power===0?-Math.max(6.5,v0/4):-.18-grade*5;
    }
    let v=Math.max(0,Math.min(top,v0+acc*dt));
    // Reserve enough distance for the next automatic stop.
    const limit=Math.sqrt(2*brake*Math.max(0,remaining))+.4;
    if(v>limit){
      v=Math.max(limit,v0-1.5*brake*dt);
      if(v0>12&&!state.autoBrake){
        state.autoBrake=true;
        notice({animal:'Animal ahead! Slowing down',signal:'Signal ahead! Slowing down',track:'Junction ahead! Slowing down',count:'Station ahead! Slowing down'}[stop],2);
      }
    }
    if(v<.3&&state.power!==2){
      state.idle=(state.idle||0)+dt;
      if(state.idle>5&&!state.idleHint){
        state.idleHint=true;nudge('#gasPedal',true);
        notice('Hold the green pedal to go!',2.5);say('Press the green pedal to go!');
      }
    }
    const prev=state.s;
    state.s=world.advance(prev,(state.speed+v)*.5*dt,state.lane);
    state.speed=v;
    if(car&&dt>0){
      state.acceleration+=(clamp((v-v0)/dt,-9,9)-state.acceleration)*(1-Math.exp(-dt*6));
    }
    if(!car&&Math.floor(prev/12)!==Math.floor(state.s/12)){
      air(.21,.19,310);air(.18,.14,450,.087);
      if(vehicle().model==='steam'){
        air(.5,.27,690);air(.48,.23,575,.26);
      }
    }
    if(state.s>=target-.045){
      state.s=target;state.speed=0;state.acceleration=0;
      if(!car||spec.length>7)air(1.1,.18,840);
      ask(stop);
    }
    instruments();
    rolling(state.speed);
  }
  function loop(now){
    frame=requestAnimationFrame(loop);
    const dt=Math.max(0,Math.min(.2,(now-last)/1000));last=now;
    if(paused())return;
    clock+=dt;state.elapsed+=dt;
    if(!drag){
      const spring=state.reduced?0:Math.exp(-dt*5);
      state.pan*=spring;state.tilt*=spring;
    }
    if(messageTime>0 && (messageTime-=dt)<=0)notice('');
    if(state.walking)stepWalk(dt);
    if(cruising())travel(dt);
    else if(['green','depart','switched'].includes(state.phase)&&state.elapsed>1.15)move();
    else if(state.phase==='boarding'&&state.elapsed>2.05+state.n*state.pace)award();
    else if(state.phase==='shoo'&&state.elapsed>2.4){state.animal.gone=true;move()}
    const local=inDepot()?0:state.s-state.leg*length;
    $('#progress').style.width=(100*local/length)+'%';
    const left=length-local;
    $('#distance').textContent=local===0?'':left<=0?'Arrived':
      left>=1000?(left/1000).toFixed(1)+' km':Math.ceil(left)+' m';
    world.render(state,clock);
  }
  addEventListener('resize',()=>requestAnimationFrame(()=>{
    if(world&&playing()&&paused())world.render(state,clock);
  }));
  addEventListener('keyup',e=>walkingKeys.delete(e.key.toLowerCase()));
  addEventListener('keydown',e=>{
    if(paused()||!playing())return;
    const k=e.key.toLowerCase();
    if(watching()){
      if(!e.repeat&&(k==='escape'||k==='p')){e.preventDefault();pause()}
      return;
    }
    if(!heightControl.hidden&&(k==='pageup'||k==='pagedown')){
      e.preventDefault();
      lever.value=lever.valueAsNumber+(k==='pageup'?20:-20);
      setAltitude(lever.valueAsNumber);return;
    }
    if(e.repeat||(e.target===lever&&k.startsWith('arrow')))return;
    if(inDepot()){
      if(k==='escape')home();
      if(k==='arrowright')stepVehicle(1);
      if(k==='arrowleft')stepVehicle(-1);
      return;
    }
    if(state.walking && ['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
      e.preventDefault();walkingKeys.add(k);return;
    }
    // During a question an offered letter takes precedence over a ride shortcut.
    if(letters()&&question()&&!state.walking&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
      const item=e.key.toUpperCase();
      if(state.options.includes(item)){e.preventDefault();answer(item);return}
      if(/^[123]$/.test(k)){e.preventDefault();$('#choices').children[+k-1]?.click();return}
    }
    if(k==='e'||(k==='escape'&&state.walking))toggleWalk();
    else if(k==='escape'||k==='p'){e.preventDefault();pause()}
    // One key cannot type a two-digit answer, so 1 to 3 then pick by position.
    else if(/^[1-9]$/.test(k)){
      if(question()&&state.options?.some(n=>n>9))$('#choices').children[+k-1]?.click();else answer(+k);
    }
    else if(k==='h')horn();
    else if(k==='b'&&(onSleigh()||settings.ride==='train'))bell();
    else if(k==='l')headlights();
    else if(k==='n')cycleTime();
    else if(k==='m')toggleSnow();
    else if(k==='c')switchView();
    else if(cruising()){
      if(k==='arrowup'||k==='w'){e.preventDefault();power(2)}
      if(k==='arrowdown'||k==='s'){e.preventDefault();power(0)}
    }
  });
  // Arrow keys work like the pedals: hold to accelerate or brake, release to coast.
  addEventListener('keyup',e=>{
    const k=e.key.toLowerCase();
    if(state.walking)return;
    if((k==='arrowup'||k==='w')&&state.power===2)power(1);
    if((k==='arrowdown'||k==='s')&&state.power===0)power(1);
  });
})();
