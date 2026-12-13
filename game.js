(() => {
  const $=selector=>document.querySelector(selector);
  const names=['Pine Valley','Lakeview','High Pass','Summit'], length=300;
  const key='alpineRailway.v1';
  const settings={tickets:[],sound:true,speech:true,range:0};
  try { Object.assign(settings,JSON.parse(localStorage.getItem(key))); } catch {}
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(settings))}catch{}};
  const state={phase:'home',view:0,leg:0,n:1,s:0,speed:0,elapsed:0,power:2,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,marked:new Set()};
  let world,frame=0,last=0,route=[],messageTime=0,clock=0,chosenView=0;
  const panel=$('#panel');
  const playing=()=>state.phase!=='home';
  const question=()=>['signal','platform','count'].includes(state.phase);
  const paused=()=>panel.open || document.hidden;
  const notice=(text,duration=2)=>{$('#notice').textContent=text;messageTime=duration};

  // The motor and rail sound follow actual speed. All effects go through the same mute control.
  let ctx,master,noise,motor,whine,wind,filter,echo;
  function initSound(){
    if(ctx){ctx.resume();return}
    const AudioEngine=window.AudioContext||window.webkitAudioContext;
    if(!AudioEngine)return;
    ctx=new AudioEngine();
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
  function rolling(v){
    if(!ctx)return;
    const t=ctx.currentTime;
    echo.gain.setTargetAtTime(world?.inTunnel?.(state.s)?1:0,t,.16);
    wind.gain.setTargetAtTime(v*.014,t,.12);filter.frequency.setTargetAtTime(180+v*23,t,.12);
    whine.gain.setTargetAtTime(Math.min(.047,v*.005),t,.08);motor.frequency.setTargetAtTime(54+v*5.6,t,.12);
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
  function horn(){
    if(!playing()||paused())return;
    for(const hz of [246,311,370]){
      note(hz,.87,.105,0,'triangle');note(hz*2,.74,.035,.04);
    }
    air(.45,.075,1200);
    if(!settings.sound)notice('Toot toot!',.85);
  }
  const chime=()=>[659,830,988].forEach((hz,i)=>note(hz,.45,.12,i*.13));
  function quiet(){window.speechSynthesis?.cancel()}
  function say(text){
    if(!settings.sound||!settings.speech||!window.speechSynthesis)return;
    quiet();
    const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.86;
    window.speechSynthesis.speak(u);
  }
  function updateSound(){
    $('#mute use').setAttribute('href',settings.sound?'#sound':'#silent');
    $('#mute').setAttribute('aria-label',settings.sound?'Mute':'Turn sound on');
    if(master)master.gain.value=settings.sound ? .66 : 0;
    if(!settings.sound)quiet();
  }
  updateSound();
  $('#mute').onclick=()=>{settings.sound=!settings.sound;persist();updateSound();if(settings.sound&&playing()){initSound();repeat()}};
  if(!document.fullscreenEnabled)$('#full').hidden=true;
  $('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();

  // Dialogs pause the simulation, including the timers for hints and boarding.
  function dialog(title,html,locked=false){
    $('#heading').textContent=title;$('#content').innerHTML=html;
    $('#dismiss').hidden=locked;panel.oncancel=e=>{if(locked)e.preventDefault()};
    rolling(0);quiet();if(!panel.open)panel.showModal();
  }
  function close(){panel.close();last=performance.now()}
  $('#dismiss').onclick=close;
  const action=(id,text,primary=false)=>'<button id="'+id+'" class="'+(primary?'primary':'glass')+'">'+text+'</button>';
  const grid=nums=>'<div class="tickets">'+nums.map(n=>'<b class="'+(settings.tickets.includes(n)?'won':'')+'">'+n+'</b>').join('')+'</div>';
  const all=[1,2,3,4,5,6,7,8,9];
  $('#collection').onclick=()=>{
    dialog('My tickets',grid(all)+'<p>'+settings.tickets.length+' of 9 numbers collected</p>'+action('again','Start ride',true));
    $('#again').onclick=start;
  };
  $('#help').onclick=()=>{
    dialog('How to play','<p>Match the yellow platform number to start your train.</p><p>Try Go, Slow and Brake. Drag to look around or tap the camera to change seats. The train stops at signals and stations for you.</p><p>Read the signal number. Then tap each passenger to count and pick the total to earn a ticket.</p>'+action('again','Start ride',true));
    $('#again').onclick=start;
  };
  $('#settings').onclick=()=>{
    dialog('Settings','<p>Numbers to practice</p><div id="ranges"></div>'+action('voice','')+
      action('done','Done',true)+'<a href="numbers.html">Classic number trains and planes ↗</a>');
    function show(){
      $('#voice').textContent='Spoken hints '+(settings.speech?'on':'off');
      $('#ranges').replaceChildren();
      ['Auto','1–3','4–6','7–9'].forEach((text,i)=>{
        const b=document.createElement('button');b.textContent=text;b.setAttribute('aria-pressed',settings.range===i);
        b.onclick=()=>{settings.range=i;persist();show()};$('#ranges').append(b);
      });
    }
    show();
    $('#voice').onclick=()=>{settings.speech=!settings.speech;persist();show()};
    $('#done').onclick=close;
  };
  function pause(){
    if(!playing()||panel.open)return;
    dialog('Ride paused',action('resume','Resume',true)+action('exit','Main menu'));
    $('#resume').onclick=()=>{close();repeat()};
    $('#exit').onclick=home;
  }
  $('#break').onclick=pause;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  function home(){
    close();quiet();rolling(0);cancelAnimationFrame(frame);
    state.phase='home';$('#ride').hidden=true;$('#home').hidden=false;document.body.classList.remove('playing');
    $('#start').focus();
  }

  async function start(){
    close();initSound();
    if(window.offlineReady)await window.offlineReady;
    if(playing())return;
    if(!world){
      try{world=alpineWorld($('#viewport'),names,length)}
      catch(e){
        console.error(e);
        dialog('Train unavailable','<p>The 3D ride needs WebGL. Try a browser with hardware acceleration.</p><a href="numbers.html">Classic number game ↗</a>');
        return;
      }
    }
    const next=all.find(n=>!settings.tickets.includes(n));
    const first=settings.range?3*settings.range-2:next?Math.floor((next-1)/3)*3+1:1;
    route=[first,first+1,first+2];
    if(!settings.range){
      // Start with an uncollected ticket if a child left mid-ride.
      route.sort((a,b)=>Number(settings.tickets.includes(a))-Number(settings.tickets.includes(b)));
      if(!next){
        const pool=all.slice();
        route=route.map(()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
      }
    }
    $('#home').hidden=true;$('#ride').hidden=false;document.body.classList.add('playing');
    state.leg=0;chosenView=0;
    beginLeg();last=performance.now();frame=requestAnimationFrame(loop);
  }
  $('#start').onclick=start;
  function beginLeg(){
    state.s=state.leg*length;state.n=route[state.leg];state.cleared=false;
    state.marked.clear();state.speed=0;instruments();power(2);
    const base=Math.floor((state.n-1)/3)*3;
    state.signal=base+1+(state.n-base+Math.floor(Math.random()*2))%3;
    world.setNumber(state.leg,state.n,state.signal);ask('platform');
  }
  function power(p){
    state.power=p;
    document.querySelectorAll('[data-power]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.power===p));
  }
  document.querySelectorAll('[data-power]').forEach(b=>b.onclick=()=>power(+b.dataset.power));
  $('#toot').onclick=horn;
  let drag=null;
  const viewport=$('#viewport');
  viewport.addEventListener('pointerdown',e=>{
    if(state.phase!=='move')return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    viewport.setPointerCapture(e.pointerId);
  });
  viewport.onlostpointercapture=()=>drag=null;
  viewport.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    state.pan=Math.max(-1,Math.min(1,(e.clientX-drag.x)*2/innerWidth));
    state.tilt=Math.max(-.27,Math.min(.23,(e.clientY-drag.y)/innerHeight));
  };
  function phase(name){
    drag=null;state.pan=state.tilt=0;
    state.phase=name;state.elapsed=0;notice('');
    $('#drive').hidden=name!=='move';$('#challenge').hidden=!question();
    $('#view').hidden=name!=='move';
    $('#frame').hidden=!['move','signal','green'].includes(name)||state.view!==0;
    $('#frame').className='';
    $('#switches').hidden=['count','boarding'].includes(name);
    $('#destination').textContent=names[state.leg+(name==='platform'?0:1)];
  }
  function switchView(){
    if(state.phase!=='move')return;
    state.pan=state.tilt=0;chosenView=state.view=(state.view+1)%3;
    $('#frame').hidden=state.view===1;
    $('#frame').className=state.view===2?'window':'';
    notice(['Driver’s cab','Outside','Passenger window'][state.view],1.25);
  }
  $('#view').onclick=switchView;
  function repeat(){
    if(state.phase==='platform')say('Find platform '+state.n+' to start your train.');
    if(state.phase==='signal')say('What number is on the yellow signal?');
    if(state.phase==='count')say('How many passengers? Tap each person to count.');
  }
  $('#repeat').onclick=repeat;
  function ask(name){
    state.view=0;phase(name);state.hint=false;state.misses=0;
    $('#digit').textContent=name==='platform'?state.n:'';
    $('#instruction').textContent={platform:'Find platform',signal:'Match the signal',count:'How many passengers?'}[name];
    const choices=$('#choices');choices.replaceChildren();
    const start=Math.floor((state.n-1)/3)*3+1;
    for(let i=start;i<start+3;i++){
      const button=document.createElement('button');button.textContent=i;
      button.onclick=()=>answer(i);choices.append(button);
    }
    if(name==='count')$('#instruction').textContent='Tap people to count';
    repeat();
  }
  const answerNumber=()=>state.phase==='signal'?state.signal:state.n;
  function hint(){
    state.hint=true;
    const buttons=[...$('#choices').children];
    buttons.find(b=>+b.textContent===answerNumber()).classList.add('hint');
    say('Look for number '+answerNumber()+'.');
    if(state.phase!=='count')notice('Find '+answerNumber(),2.2);
  }
  function answer(n){
    if(paused()||!question())return;
    const b=[...$('#choices').children].find(b=>+b.textContent===n);if(!b)return;
    if(n!==answerNumber()){
      b.classList.add('wrong');note(330,.24,.09);
      if(++state.misses>=2)hint();
      else{
        notice('Try again',1.6);
        say(state.phase==='count'?'Let’s count the passengers again.':'That is '+n+'. Try again.');
      }
      return;
    }
    chime();
    if(state.phase==='count'){
      phase('boarding');air(.9,.18,1350);
      const total=n+(n===1?' passenger':' passengers');
      notice(total+' aboard!',1.85+n*.32);say(total+'! All aboard!');
    }else{
      const signal=state.phase==='signal';
      state.cleared=signal;
      phase(signal?'green':'depart');
      $('#challenge').hidden=false;b.classList.add('correct');
      notice(signal?'Green light!':'All aboard!',1.15);
      say('Yes! Number '+n+'!');
    }
  }
  $('#viewport').onpointerdown=e=>{
    if(state.phase!=='count'||paused())return;
    const index=world.hitPassenger(e.clientX,e.clientY);
    if(index<0||state.marked.has(index))return;
    notice('');
    state.marked.add(index);
    const count=state.marked.size;
    $('#instruction').textContent='How many passengers?';
    note(390+count*54,.22,.13);say(String(count));
    state.elapsed=0;
  };
  function move(){
    state.view=chosenView;phase('move');power(2);
    $('#frame').hidden=state.view===1;
    $('#frame').className=state.view===2?'window':'';
    notice(state.cleared?'Next stop · '+names[state.leg+1]:'Off we go!',2);
  }
  function award(){
    if(!settings.tickets.includes(state.n))settings.tickets.push(state.n);
    persist();
    const final=state.leg===route.length-1;
    dialog(final?'Summit reached!':'Ticket earned!',grid(final?route:[state.n])+
      '<p>'+settings.tickets.length+' of 9 numbers collected</p>'+
      action('next',final?'Ride again':'Next platform',true)+action('exit','Main menu'),true);
    chime();say(final?'You made it to the summit!':'You earned ticket number '+state.n+'!');
    $('#next').onclick=()=>{
      if(final){home();start();return}
      close();state.leg++;beginLeg();
    };
    $('#exit').onclick=home;
  }
  const dial=$('#dial').getContext('2d');
  let lastSpeed=-1;
  function instruments(){
    const km=Math.round(state.speed*3.6);
    if(km===lastSpeed)return;
    lastSpeed=km;$('#speed strong').textContent=km;
    dial.save();dial.translate(200,200);
    dial.fillStyle='#111e25';dial.fillRect(-200,-200,400,400);
    dial.font='bold 25px Arial';dial.textAlign='center';dial.textBaseline='middle';
    const angle=k=>(k/100*1.5-.75)*Math.PI;
    for(let k=0;k<=100;k+=2){
      const a=angle(k);
      dial.save();dial.rotate(a);
      dial.fillStyle=k>80?'#ff7549':'#daf6f3';
      dial.fillRect(-2,-174,4,k%10?11:22);dial.restore();
      if(!(k%10)){
        dial.fillStyle='#deedee';dial.fillText(k,126*Math.sin(a),-126*Math.cos(a));
      }
    }
    dial.fillStyle='#b7d8d9';dial.fillText('km/h',0,96);
    dial.rotate(angle(km));dial.fillStyle='#ff5432';
    dial.beginPath();dial.moveTo(-9,35);dial.lineTo(0,-159);dial.lineTo(9,35);dial.fill();
    dial.fillStyle='#73868b';dial.beginPath();dial.arc(0,0,19,0,Math.PI*2);dial.fill();dial.restore();
  }
  function travel(dt){
    const target=(state.leg+(state.cleared?1:.5))*length,remaining=target-state.s;
    const desired=Math.min([0,9,21][state.power],Math.sqrt(2*3.5*remaining));
    const v=state.speed+Math.max(-4.5*dt,Math.min(3.1*dt,desired-state.speed));
    const prev=state.s;state.s+=(state.speed+v)*.5*dt;state.speed=v;
    if(Math.floor(prev/12)!==Math.floor(state.s/12)){
      air(.21,.19,310);air(.18,.14,450,.087);
    }
    if(state.s>=target-.045){
      state.s=target;state.speed=0;air(1.1,.18,840);
      ask(state.cleared?'count':'signal');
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
    if(question()&&state.elapsed>12&&!state.hint)hint();
    if(state.phase==='move')travel(dt);
    else if(['green','depart'].includes(state.phase)&&state.elapsed>1.15)move();
    else if(state.phase==='boarding'&&state.elapsed>2.05+state.n*.32)award();
    const local=state.s-state.leg*length;
    $('#progress').style.width=(100*local/length)+'%';
    $('#distance').textContent=local===0?'':local>=length?'Arrived':Math.ceil(length-local)+' m';
    world.render(state,clock);
  }
  addEventListener('resize',()=>requestAnimationFrame(()=>{
    if(world&&playing()&&paused())world.render(state,clock);
  }));
  addEventListener('keydown',e=>{
    if(e.repeat||paused()||!playing())return;
    if(e.key==='Escape'||e.key==='p'){e.preventDefault();pause()}
    else if(/^[1-9]$/.test(e.key))answer(+e.key);
    else if(e.key==='h')horn();
    else if(e.key==='c')switchView();
    else if(state.phase==='move'){
      if(e.key==='ArrowUp')power(Math.min(2,state.power+1));
      if(e.key==='ArrowDown')power(Math.max(0,state.power-1));
    }
  });
})();
