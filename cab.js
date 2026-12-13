// A full-size interior in locomotive coordinates. The front windows face -Z.
function createCab(kit,scene,camera) {
  const {T,group,box,mesh,beam,paint,flat,draw,label,batch,steel,dark,rubber,cream,chalk}=kit;
  const room=group(scene),controls=[];
  const wall=paint(0xb3babe),desk=paint(0x364550,{metalness:.24,roughness:.55}),seat=paint(0x20436a),accent=paint(0x266392);
  const brushed=draw(512,256,(c,w,h)=>{
    c.fillStyle='#697683';c.fillRect(0,0,w,h);
    for(let i=0;i<3200;i++){
      c.fillStyle=i%2?'#ffffff13':'#12172321';
      c.fillRect(Math.random()*w,Math.random()*h,Math.random()*64,1);
    }
  });
  const alloy=paint(0xeeeeee,{map:brushed,roughness:.44,metalness:.32});
  const gold=paint(0xf4b732),light=flat(0xfff0b3);
  const ray=new T.Raycaster(),eye=new T.Vector3();
  const panel=(g,m,x,y,z,w,h)=>mesh(g,new T.PlaneGeometry(w,h),m,x,y,z,false);
  // Window sills, A pillars, sliding side windows and a glazed rear door.
  box(room,dark,0,-.06,0,3.22,.12,5.6);
  for(let k=0;k<32;k++)box(room,desk,0,.005,-2.64+k*.17,2.96,.01,.036);
  box(room,wall,0,2.67,0,3.25,.16,5.63);
  box(room,desk,0,.45,-2.72,3.22,.9,.13);
  box(room,desk,0,2.39,-2.72,3.22,.44,.16);
  box(room,rubber,0,2.15,-2.68,3.18,.08,.14);
  box(room,accent,0,2.23,-2.62,3.2,.029,.04);
  // Roller blind housings and air outlets above the front glass.
  for(const x of [-.75,.75]){
    box(room,alloy,x,2.414,-2.594,1.4,.21,.086);
    box(room,rubber,x,2.405,-2.543,1.27,.155,.022);
    for(let i=-8;i<=8;i++)box(room,desk,x+i*.069,2.405,-2.515,.023,.146,.038);
    box(room,rubber,x,2.18,-2.599,1.46,.091,.097);
    box(room,steel,x,2.126,-2.598,1.44,.025,.068);
    box(room,dark,x,2.094,-2.598,.132,.069,.035);
  }
  box(room,wall,0,1.29,2.72,3.18,2.58,.12);
  box(room,dark,0,1.13,2.64,1.12,2.26,.1);
  box(room,desk,0,1.12,2.58,1.02,2.18,.08);
  box(room,rubber,0,1.58,2.53,.72,.71,.06);
  box(room,steel,0,1.58,2.49,.63,.62,.044);
  box(room,gold,.32,1.04,2.45,.24,.055,.08);
  const backSign=panel(room,label('CREW',2.8,1),0,2.39,2.62,.73,.245);
  backSign.rotation.y=Math.PI;
  for(const side of [-1,1]){
    box(room,wall,side*1.535,.465,0,.16,.93,5.6);
    box(room,wall,side*1.535,2.36,0,.16,.5,5.55);
    box(room,rubber,side*1.49,.93,0,.19,.078,5.5);
    for(const z of [-2.64,-.71,1.22,2.65]){
      box(room,desk,1.52*side,1.56,z,.21,1.43,.14);
      box(room,rubber,1.48*side,1.56,z,.11,1.24,.21);
    }
    for(const z of [-1.66,.26,1.94]){
      box(room,rubber,side*1.51,1.91,z,.06,.055,1.89);
      box(room,steel,side*1.48,1.91,z,.03,.024,1.89);
    }
    box(room,accent,1.44*side,.74,0,.05,.054,5.4);
    for(const z of [-1.58,.31,1.89]){
      box(room,alloy,1.434*side,.392,z,.042,.47,1.23);
      for(let j=0;j<8;j++)box(room,dark,1.404*side,.242+j*.043,z,.026,.021,.98);
      box(room,rubber,1.42*side,1.02,z,.084,.147,.08);
      box(room,steel,1.396*side,1.086,z+.076,.046,.036,.227);
    }
    box(room,steel,side*1.397,1.6,-2.575,.042,.67,.048);
    for(const y of [1.27,1.94])box(room,rubber,side*1.438,y,-2.58,.142,.057,.09);
    box(room,steel,side*1.08,2.54,-.2,.33,.08,4.25);
    box(room,light,side*1.08,2.49,-.2,.22,.035,4.04);
    beam(room,gold,[side*1.26,.51,1.29],[side*1.26,2.41,1.29],.046);
    for(const y of [.51,2.41])box(room,steel,side*1.37,y,1.29,.25,.055,.055);
    // Fold-down jump seats at the back, leaving the centre aisle clear.
    box(room,seat,side*.985,.49,2.14,.62,.16,.6,.074);
    box(room,seat,side*.985,.93,2.4,.62,.83,.17,.078);
    box(room,dark,side*.985,.24,2.16,.18,.48,.23);
    box(room,accent,side*.985,1.31,2.36,.56,.15,.16,.062);
    beam(room,rubber,[side*1.3,.92,-2.62],[side*.86,1.14,-2.61],.032);
    beam(room,rubber,[side*1.25,1.19,-2.6],[side*.25,1.055,-2.6],.027);
    for(let j=0;j<7;j++)box(room,dark,side*1.08,2.39,2.63,.044,.15,.08).position.x+=.068*j*side;
  }
  box(room,desk,0,.47,-2.11,2.94,.9,1.16,.075);
  box(room,rubber,0,.935,-2.12,2.98,.1,1.28,.035);
  box(room,accent,0,.838,-1.51,2.86,.024,.05);
  box(room,alloy,0,.975,-1.784,2.9,.043,.538);
  for(let k=-1;k<=1;k++){
    const x=k*.91;
    box(room,rubber,x,.426,-1.515,.873,.708,.046);
    box(room,alloy,x,.426,-1.486,.856,.693,.017);
    box(room,dark,x,.696,-1.46,.209,.048,.04);
    box(room,steel,x,.686,-1.431,.177,.025,.033);
    for(let i=0;i<9;i++)box(room,dark,x,.151+i*.042,-1.467,.68,.019,.023);
    for(const dx of [-.396,.396])for(const y of [.12,.74])box(room,steel,x+dx,y,-1.47,.027,.027,.02);
  }
  // Recessed monitor with two angled banks of status lamps.
  box(room,rubber,0,1.108,-2.127,1.625,.335,.067,.032).rotation.x=-.18;
  for(const side of [-1,1]){
    for(const z of [-1.55,-1.994])for(let k=0;k<=6;k++)box(room,steel,side*(.028+.23*k),1.002,z,.021,.014,.021);
    for(const x of [.872,1.303])for(let i=0;i<5;i++){
      box(room,rubber,x*side,.998+i*.052,-2.09,.062,.042,.045);
      box(room,i===4?light:steel,x*side,.998+i*.052,-2.058,.042,.024,.018);
    }
  }
  box(room,desk,0,1.075,-2.39,2.86,.33,.54,.09);
  const display=draw(1024,192,()=>{});
  const dash=panel(room,flat(0xffffff,{map:display}),0,1.108,-2.083,1.56,.282);
  dash.rotation.x=-.18;
  const meter=draw(256,256,c=>{
    c.translate(128,128);
    c.fillStyle='#101a22';c.fillRect(-128,-128,256,256);
    c.strokeStyle='#aeb8bd';c.lineWidth=4;
    c.beginPath();c.arc(0,0,120,0,Math.PI*2);c.stroke();
    for(let i=-40;i<=40;i++){
      c.save();c.rotate(i*.058);c.fillStyle='#aec6cb';c.fillRect(-.8,-109,1.6,6);c.restore();
    }
    for(let i=-10;i<=10;i++){
      c.save();c.rotate(i*.232);c.fillStyle=i>7?'#fe5944':'#e7f6ff';
      c.fillRect(-2,-109,4,i%2?10:22);c.restore();
    }
    c.fillStyle='#deecf7';c.font='bold 26px Arial';c.textAlign='center';c.fillText('km/h',0,68);
  });
  const needles=[];
  for(const x of [-1.08,1.08]){
    mesh(room,new T.TorusGeometry(.145,.014,8,48),steel,x,1.105,-2.069).rotation.x=-.18;
    const dial=mesh(room,new T.CircleGeometry(.141,48),flat(0xffffff,{map:meter}),x,1.105,-2.068,false);
    dial.rotation.x=-.18;
    const hand=group(dial,0,0,.004);hand.userData.moving=true;
    box(hand,flat(0xff5b31),0,.044,0,.009,.117,.008);
    mesh(dial,new T.CircleGeometry(.015,16),steel,0,0,.013);
    needles.push(hand);
  }
  // Mechanical power handle follows the selected pedal or console key.
  box(room,rubber,0,1.008,-1.77,.117,.031,.41);
  for(let i=0;i<3;i++)box(room,light,.045,1.026,-1.895+i*.125,.027,.005,.011);
  const handle=group(room,0,1.03,-1.77);handle.scale.y=.45;handle.userData.moving=true;
  box(handle,steel,0,.081,0,.024,.19,.032);
  box(handle,rubber,0,.19,0,.12,.074,.08,.032);
  box(handle,alloy,0,.226,0,.073,.009,.05);
  // Batch the static room before adding individually clickable buttons.
  batch(room);
  const keys=[
    ['lights','LIGHTS',0xf8cf43],['bell','BELL',0x4288df],['horn','HORN',0xffa01c],
    ['brake','BRAKE',0xe44337],['coast','COAST',0xf5b621],['go','GO',0x35b472]
  ];
  keys.forEach(([id,text,color],i)=>{
    const x=(i-2.5)*.435+(i<3?-.05:.05),z=-1.77;
    const bezel=box(room,rubber,x,.997,z,.406,.045,.355,.022);
    const material=paint(color,{emissive:color,emissiveIntensity:.12,roughness:.29,metalness:.12});
    const cap=box(room,material,x,1.042,z,.348,.075,.29,.029);
    const sign=panel(room,label(text,3,1,'#122433','#ffffff'),x,1.082,z,.303,.102);
    sign.rotation.x=-Math.PI/2;
    for(const o of [bezel,cap,sign]){o.userData.action=id;controls.push(o)}
  });
  let previous='';
  const lamp=new T.PointLight(0xfff3dc,1.9,5);lamp.position.set(0,1.98,-.8);room.add(lamp);
  function render(state,time){
    const {walk,train,power,speed,lights}=state;
    const spec=trains[train],km=Math.round(speed*3.6);
    accent.color.set(spec.color);
    handle.rotation.x=(1-power)*.55;
    const key=[km,train,power,lights,state.phase].join('/');
    if(previous!==key){
      previous=key;
      const ctx=display.image.getContext('2d');
      ctx.fillStyle='#081822';ctx.fillRect(0,0,1024,192);
      ctx.fillStyle='#294450';ctx.fillRect(16,165,992,12);
      ctx.fillStyle='#55e3bc';ctx.fillRect(16,165,992*km/dialMax(spec),12);
      ctx.fillStyle='#fff';ctx.font='bold 114px Arial';ctx.fillText(km,32,139);
      ctx.font='bold 34px Arial';ctx.fillStyle='#91d1ec';ctx.fillText('km/h',241,138);
      ctx.fillStyle='#fff';ctx.font='bold 50px Arial';ctx.fillText(spec.name.toUpperCase(),387,86,608);
      ctx.fillStyle='#ffda47';ctx.font='bold 35px Arial';
      ctx.fillText((!speed && state.phase==='platform'?'AT PLATFORM':['BRAKE','COAST','GO'][power])+'    •    LIGHTS '+(lights?'ON':'OFF'),387,146);
      display.needsUpdate=true;
      needles.forEach(h=>h.rotation.z=2.32-km/dialMax(spec)*4.64);
      for(const o of controls)if(o.material.emissive && o.material!==rubber){
        o.material.emissiveIntensity=(o.userData.action===['brake','coast','go'][power] || o.userData.action==='lights'&&lights)?.52:.08;
      }
    }
    room.updateMatrixWorld(true);
    eye.set(walk.x,1.67+(state.reduced?0:Math.sin(walk.steps)*.022),walk.z).applyMatrix4(room.matrixWorld);
    camera.position.copy(eye);
    camera.rotation.set(walk.pitch+room.rotation.x*Math.cos(walk.yaw),room.rotation.y+walk.yaw,0,'YXZ');
  }
  function hit(x,y){
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);
    return ray.intersectObjects(controls,false)[0]?.object.userData.action;
  }
  return {room,render,hit};
}
