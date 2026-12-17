// Coordinates are in metres. The line runs towards -Z, with a level approach at each platform.
function alpineWorld(host, names, length, route='valley', ride='train') {
  const flying=Object.hasOwn(flightTypes,ride),driving=ride==='car';
  const mountain = route==='mountain', sea = route==='sea';
  const { THREE:T, RoundedBoxGeometry } = window.RailKit;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(58,1,.08,1800);
  const renderer = new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  host.append(renderer.domElement);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const resize = () => {
    camera.aspect = innerWidth / innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,1920/innerWidth));
    renderer.setSize(innerWidth,innerHeight);
    camera.updateProjectionMatrix();
  };
  addEventListener('resize',resize);
  resize();
  const {sin,cos,PI,abs,min,max,pow} = Math, V = T.Vector3;
  let seed = 194;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const smooth = T.MathUtils.smoothstep;
  const end = length * (names.length-1);
  const group = (parent,x=0,y=0,z=0) => {
    const g = new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
  };
  const paint = (color,props={}) => new T.MeshStandardMaterial({color,...props});
  const flat = (color,props={}) => new T.MeshBasicMaterial({color,...props});
  function mesh(parent,geo,mat,x=0,y=0,z=0,shadow=true) {
    const m = new T.Mesh(geo,mat);
    m.position.set(x,y,z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  const cube = new T.BoxGeometry(), sphere = new T.SphereGeometry(1,16,12);
  function box(g,m,x,y,z,w,h,d,r=0) {
    if(r) return mesh(g,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);
    const b=mesh(g,cube,m,x,y,z); b.scale.set(w,h,d); return b;
  }
  function oval(g,m,x,y,z,w,h=w,d=w) {
    const b=mesh(g,sphere,m,x,y,z); b.scale.set(w,h,d); return b;
  }
  function beam(g,m,a,b,w,d=w) {
    const start=new V(...a),stop=new V(...b),mid=start.clone().lerp(stop,.5);
    const q=box(g,m,...mid,w,d,start.distanceTo(stop));
    q.quaternion.setFromUnitVectors(new V(0,0,1),stop.sub(start).normalize());
    return q;
  }
  function draw(w,h,fn) {
    const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4;return t;
  }
  const loader=new T.TextureLoader();
  function texture(name) {
    const t=loader.load(window.railTextures?.[name] || 'assets/'+name+'.webp');
    t.colorSpace=T.SRGBColorSpace;return t;
  }
  const panorama=texture('alps');
  const sky=mesh(scene,new T.CylinderGeometry(1000,1000,1180,120,1,true),
    flat(0xffffff,{map:panorama,side:T.BackSide,fog:false,depthWrite:false}),0,0,0,false);
  panorama.wrapS=T.MirroredRepeatWrapping;panorama.repeat.x=2;
  sky.rotation.y=.87;sky.renderOrder=-10;
  scene.background=new T.Color(0x3186d6);
  scene.fog=new T.FogExp2(0xa1c6df,.0039);
  const sun = new T.DirectionalLight(0xffebcb,2.38);
  const shadowSize=min(innerWidth,innerHeight)<600?1024:2048;
  sun.castShadow = true; sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:150});
  sun.shadow.normalBias=.023; sun.shadow.bias=-.00016;
  const sky_light=new T.HemisphereLight(0xe4f2ff,0x97866b,1.65);
  scene.add(sun,sun.target,sky_light);

  const surfaces=railwayMaterials(T,paint,draw,texture,panorama,sky);
  const {enamel,concrete,ground,ballast,ties,paving,shadow}=surfaces;
  const iron=enamel(paint(0x404951,{metalness:.45,roughness:.49}),.08),
    dark=paint(0x192126),rubber=paint(0x101416),cream=paint(0xfff3d7),
    steel=enamel(paint(0xb9c2c4,{metalness:.58,roughness:.32}),.44),yellow=paint(0xffbf1d),
    timber=paint(0x71432d), roof=paint(0x65372a), chalk=flat(0xfff8df),
    navy=paint(0x16314c),red=enamel(paint(0xd90f16,{roughness:.33,metalness:.13})),
    glass=enamel(paint(0x091621,{roughness:.29,metalness:.15}),.245,true);
  const rust=paint(0x78533d),clip=paint(0x3c3531,{metalness:.22});
  const warmWindows=enamel(glass.clone(),.32,true);
  const shadePlane=new T.PlaneGeometry(1,1).rotateX(-PI/2);

  // A batch per material per section allows culling the scenery behind the cab.
  function batch(root) {
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert(), types=new Map();
    root.traverse(o=>{
      if(!o.isMesh || o.geometry!==cube || o.parent.userData.moving) return;
      if(!types.has(o.material)) types.set(o.material,[]);
      types.get(o.material).push(o);
    });
    for(const [mat,list] of types) {
      if(list.length<3) continue;
      const b=new T.InstancedMesh(cube,mat,list.length);
      list.forEach((o,i)=>{b.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));o.removeFromParent()});
      b.castShadow=b.receiveShadow=true;root.add(b);
    }
    const empty=[];
    root.traverse(o=>{if(o!==root&&o.isGroup&&!o.children.length&&!o.userData.moving)empty.push(o)});
    for(const g of empty)g.removeFromParent();
  }
  function label(text,w,h,bg='#123351',fg='#ffffff'){
    const map=draw(Math.round(192*w/h),192,(ctx,W,H)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
      ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(7,7,W-14,H-14);
      ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
      if(/[\u0900-\u097f]/.test(text)){
        ctx.font='800 134px Devanagari, sans-serif';
        ctx.textBaseline='alphabetic';
        const metrics=ctx.measureText(text);
        const baseline=(H+metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
        ctx.fillText(text,W/2,baseline,W*.84);
      }else{
        ctx.font='900 138px Arial';ctx.fillText(text,W/2,H*.54,W*.9);
      }
    });
    return flat(0xffffff,{map});
  }
  const numberSigns=Array.from({length:9},(_,i)=>label(i+1,1,1,'#ffcc31','#11283b'));
  const lessonSigns=new Map(numberSigns.map((m,i)=>[i+1,m]));
  function lessonSign(item){
    if(!lessonSigns.has(item))lessonSigns.set(item,label(item,1,1,'#ffcc31','#11283b'));
    return lessonSigns.get(item);
  }
  // Departure boards and junction speakers replay the prompt without showing the answer.
  const speakerSign=flat(0xffffff,{map:draw(192,192,c=>{
    c.fillStyle='#ffcc31';c.fillRect(0,0,192,192);
    c.fillStyle=c.strokeStyle='#11283b';c.lineWidth=5;c.strokeRect(7,7,178,178);
    c.beginPath();c.moveTo(34,75);c.lineTo(62,75);c.lineTo(94,45);
    c.lineTo(94,147);c.lineTo(62,117);c.lineTo(34,117);c.closePath();c.fill();
    c.lineWidth=11;c.lineCap='round';
    for(const r of [32,58]){
      c.beginPath();c.arc(97,96,r,-.78,.78);c.stroke();
    }
  })});
  function tappedSpeaker(board,x,y){
    const pointer=new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight);
    const ray=new T.Raycaster();ray.setFromCamera(pointer,camera);
    if(ray.intersectObject(board,false).length)return true;
    // Give distant signs a finger-sized target on phones.
    const p=board.getWorldPosition(new V()).project(camera);
    return Math.hypot((p.x-pointer.x)*innerWidth/2,(p.y-pointer.y)*innerHeight/2)<22;
  }
  // Boards keep the same lane colours in all three subjects.
  const laneColours=['#e8463c','#2f80e6','#26a955'],trackSigns=new Map();
  function trackSign(n,lane){
    const key=n+'/'+lane;
    if(!trackSigns.has(key))trackSigns.set(key,label(n,1,1,laneColours[lane],'#ffffff'));
    return trackSigns.get(key);
  }
  const pine=flat(0xffffff,{map:texture('spruce'),alphaTest:.48,side:T.DoubleSide});
  const verge=flat(0xdfd292,{map:texture('verge'),side:T.DoubleSide,alphaTest:.26});
  const water=alpineWater(T,window.RailKit.Water,length);
  const scenerySeed=seed;
  // crowd holds every passenger model. people is the line-up waiting at the current station.
  const crowd=[];let people=[];
  const badgeMaterials=new Map();
  function badgeFor(item){
    if(!badgeMaterials.has(item))badgeMaterials.set(item,new T.SpriteMaterial({map:lessonSign(item).map,depthTest:false,fog:false}));
    return badgeMaterials.get(item);
  }
  const fill=new T.DirectionalLight(0xfff6ee,.85);
  fill.position.set(-3,3,2);scene.add(fill);
  const faces=[0x7c4128,0xe0a677,0xffd2ad,0xb26b45].map(x=>paint(x));
  const clothes=[0xfaaa13,0x2e80bf,0xe54743,0x5c9c48,0x914980,0x23a892,0xee7738,0x6145bb,0x45adca];
  // Thirteen people and nine animals: enough for twenty passengers to count.
  for(let i=0;i<13;i++){
    const person=group(scene),body=group(person),skin=faces[(i+1)%faces.length],coat=paint(clothes[i%clothes.length]);
    const joints=[];
    for(const side of [-1,1]){
      const leg=group(body,side*.115,.76,0);joints.push(leg);
      mesh(leg,new T.CapsuleGeometry(.098,.49,4,10),navy,0,-.33,0);
      oval(leg,rubber,0,-.68,.04,.105,.09,.17);
      const arm=group(body,side*.243,1.23,0);arm.rotation.z=side*.16;
      mesh(arm,new T.CapsuleGeometry(.085,.314,4,10),coat,0,-.18,0);
      oval(arm,skin,0,-.43,0,.084,.111,.09);
    }
    mesh(body,new T.CapsuleGeometry(.236,.32,5,14),coat,0,1,0).scale.z=.79;
    oval(body,skin,0,1.535,0,.226,.265,.209);
    const hair=i%3?timber:dark;
    oval(body,hair,0,1.65,-.06,.24,.185,.21);
    for(const side of [-1,1]){
      oval(body,dark,side*.087,1.53,.194,.021,.03,.016);
      oval(body,skin,side*.217,1.524,0,.04,.061,.035);
    }
    mesh(body,new T.TorusGeometry(.065,.01,6,16,2.06),roof,0,1.48,.193).rotation.z=PI+.54;
    if(i%2===0){
      oval(body,coat,0,1.735,0,.245,.162,.219);
      oval(body,coat,0,1.69,.19,.202,.023,.151);
    }else oval(body,hair,0,1.75,-.157,.15);
    box(body,timber,0,1,-.195,.38,.52,.25,.09);
    person.scale.setScalar(.89+rand()*.18);
    const badge=new T.Sprite(badgeFor(1));person.add(badge);
    badge.position.y=2.18;badge.renderOrder=5;
    crowd.push({person,body,joints,badge,kind:'person',top:2.18});
  }
  // Animal passengers. Each faces +Z like the people and stands on y=0.
  function rider(kind,top,build,size=1.3){
    const person=group(scene),body=group(person),joints=[];
    build(body,joints);person.scale.setScalar(size);
    const badge=new T.Sprite(badgeFor(1));person.add(badge);
    badge.position.y=top;badge.renderOrder=5;person.visible=false;
    crowd.push({person,body,joints,badge,kind,top});
  }
  const fur=c=>paint(c,{roughness:.9}),nose=paint(0x221a1a),pinkEar=paint(0xf4a7b4),beak=paint(0xff9a1f);
  const eyes=(g,y,z,gap,r=.03)=>{for(const side of [-1,1])oval(g,nose,side*gap,y,z,r,r*1.2,r*.6)};
  const dog=(coat,patch)=>(g,joints)=>{
    oval(g,coat,0,.5,0,.2,.19,.36);
    const head=group(g,0,.74,.3);
    oval(head,coat,0,0,0,.17,.16,.17);
    oval(head,patch,0,-.05,.15,.09,.07,.1);
    oval(head,nose,0,-.02,.25,.035,.03,.025);
    eyes(head,.05,.14,.07);
    for(const side of [-1,1])oval(head,patch,side*.16,-.02,-.02,.05,.13,.08).rotation.z=side*.25;
    beam(g,coat,[0,.56,-.32],[0,.82,-.5],.05);
    legs(g,coat,joints,patch,.12,.22,.36,.05);
  };
  const cat=coat=>(g,joints)=>{
    oval(g,coat,0,.4,0,.15,.15,.27);
    const head=group(g,0,.6,.24);
    oval(head,coat,0,0,0,.15,.13,.13);
    for(const side of [-1,1]){
      mesh(head,new T.ConeGeometry(.055,.12,4),coat,side*.09,.12,0);
      oval(head,pinkEar,side*.03,-.04,.12,.018,.014,.01);
    }
    eyes(head,.02,.115,.055,.025);
    beam(g,coat,[0,.45,-.24],[0,.85,-.36],.04);
    legs(g,coat,joints,coat,.08,.16,.3,.04);
  };
  const bunny=coat=>(g,joints)=>{
    oval(g,coat,0,.32,0,.2,.25,.2);
    oval(g,coat,0,.27,-.2,.08);
    const head=group(g,0,.66,.05);
    oval(head,coat,0,0,0,.14,.13,.13);
    for(const side of [-1,1]){
      const ear=group(head,side*.06,.12,-.02);ear.rotation.z=-side*.12;
      oval(ear,coat,0,.14,0,.04,.15,.03);
      oval(ear,pinkEar,0,.14,.02,.022,.11,.012);
    }
    eyes(head,.03,.115,.05,.025);
    oval(head,pinkEar,0,-.03,.13,.025,.02,.015);
    for(const side of [-1,1]){
      const foot=group(g,side*.1,.1,.06);joints.push(foot);
      oval(foot,coat,0,-.04,.06,.07,.05,.12);
    }
  };
  const penguin=()=>(g,joints)=>{
    const black=fur(0x1e2430),white=fur(0xf6f6f2);
    oval(g,black,0,.42,0,.22,.36,.2);
    oval(g,white,0,.4,.07,.16,.3,.15);
    oval(g,black,0,.82,0,.15,.14,.14);
    oval(g,white,0,.8,.06,.11,.09,.1);
    eyes(g,.84,.13,.05,.022);
    mesh(g,new T.ConeGeometry(.04,.12,8),beak,0,.78,.17).rotation.x=PI/2;
    for(const side of [-1,1]){
      oval(g,black,side*.21,.48,0,.04,.2,.09).rotation.z=side*.25;
      const foot=group(g,side*.08,.06,.04);joints.push(foot);
      oval(foot,beak,0,-.03,.05,.06,.025,.1);
    }
  };
  const panda=()=>(g,joints)=>{
    const black=fur(0x1b1b1f),white=fur(0xf7f5ef);
    oval(g,white,0,.62,0,.27,.3,.24);
    oval(g,white,0,1.06,0,.22,.2,.2);
    for(const side of [-1,1]){
      oval(g,black,side*.15,1.24,0,.07,.07,.05);
      oval(g,black,side*.08,1.08,.17,.05,.06,.03);
      oval(g,white,side*.08,1.09,.195,.015,.018,.01);
      const arm=group(g,side*.27,.8,.05);arm.rotation.z=side*.3;
      oval(arm,black,0,-.15,0,.08,.17,.08);
    }
    oval(g,black,0,1.02,.2,.04,.03,.025);
    oval(g,black,0,.82,0,.28,.1,.25);
    for(const side of [-1,1]){
      const leg=group(g,side*.13,.42,0);joints.push(leg);
      oval(leg,black,0,-.21,.02,.11,.21,.12);
    }
  };
  rider('dog',1.25,dog(fur(0xc9873f),fur(0x6b3d1d)));
  rider('dog',1.25,dog(fur(0xf3eee4),fur(0x2b2522)));
  rider('cat',1.15,cat(fur(0xf29a3c)));
  rider('cat',1.15,cat(fur(0x8e9299)));
  rider('bunny',1.3,bunny(fur(0xfbfaf6)));
  rider('bunny',1.3,bunny(fur(0xb58a63)));
  rider('penguin',1.35,penguin());
  rider('penguin',1.35,penguin());
  rider('panda',1.75,panda(),1.05);
  // A fresh mix of people and animals waits at each station.
  function chooseRiders(n){
    const humans=crowd.filter(p=>p.kind==='person'),animals=crowd.filter(p=>p.kind!=='person');
    const take=list=>list.splice(Math.floor(Math.random()*list.length),1)[0];
    people=[];
    for(let i=0;i<n;i++)people.push(take(animals.length&&(Math.random()<.5||!humans.length)?animals:humans));
    // Make sure at least one animal rides whenever two or more passengers are waiting.
    if(n>1&&people.every(p=>p.kind==='person'))people[Math.floor(Math.random()*n)]=take(animals);
    for(const p of crowd)p.person.visible=false;
  }

  const ray=new T.Raycaster();
  function hitPassenger(x,y) {
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);
    const hits=ray.intersectObjects(people.filter(p=>p.person.visible).map(p=>p.person),true);
    if(hits.length){
      let node=hits[0].object;
      while(node.parent!==scene)node=node.parent;
      return people.findIndex(p=>p.person===node);
    }
    // Give small fingers some tolerance around each passenger.
    let closest=-1,dist=32;
    people.forEach(({person},i)=>{
      if(!person.visible)return;
      const q=person.position.clone();q.y+=people[i].top*.45;q.project(camera);
      const d=Math.hypot((q.x+1)*innerWidth/2-x,(1-q.y)*innerHeight/2-y);
      if(d<dist){closest=i;dist=d}
    });
    return closest;
  }
  // Day, sunset and night share the same scene with different light, fog and sky tint.
  const stars=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,fog:false,transparent:true,depthWrite:false}));
  {
    const pts=[];
    for(let i=0;i<900;i++){
      const a=rand()*PI*2,h=.08+rand()*.9;
      pts.push(cos(a)*800*(1-h*.5),120+h*700,sin(a)*800*(1-h*.5));
    }
    stars.geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  }
  stars.renderOrder=-9;stars.visible=false;scene.add(stars);
  const times=[
    {sun:0xffe6be,si:3.14,hemi:1.29,sky:0xffffff,fog:0xbad2df,bg:0x3186d6,elev:55,glow:0,tree:0xffffff},
    {sun:0xffa166,si:1.75,hemi:1.05,sky:0xffbf96,fog:0xd8a68c,bg:0xe2895c,elev:14,glow:.25,tree:0xe8c4a8},
    {sun:0x9fb7ff,si:.42,hemi:.34,sky:0x26365e,fog:0x0d1729,bg:0x091327,elev:42,glow:1,tree:0x3c4a66}
  ];
  let mood=times[0],night=0,snowing=false;
  const fogBase=new T.Color(),backgroundBase=new T.Color();let densityBase=.0039,starsBase=false;
  function setWeather(mode,snow){
    mood=times[mode]||times[0];night=mode===2?1:0;snowing=!!snow;
    // Santa's alpine meadows stay frosty even when the snowfall stops.
    surfaces.snow.value=snowing?.87:ride==='sleigh'?.68:0;
    verge.color.set(mood.tree).multiplyScalar(.46);
    sun.color.set(mood.sun);sun.intensity=mood.si;
    water.material.uniforms.sunColor.value.set(mood.sun).multiplyScalar(mood.si*.29);
    water.material.uniforms.waterColor.value.set(0x0e7288).multiplyScalar(mood.si*.33);
    sky_light.intensity=mood.hemi;sky.material.color.set(mood.sky);
    scene.background.set(mood.bg);
    scene.fog.color.set(snowing&&mode===0?0xd5e1ea:mood.fog);
    scene.fog.density=(snowing?.0062:.0039)*(mountain?.8:1)*(flying?.48:1);
    stars.visible=mode===2&&!snowing;
    warmWindows.emissive.set(0xffbf68);warmWindows.emissiveIntensity=mood.glow*.44;
    flakes.visible=snowing;
    // Trees use an unlit material, so they are tinted by hand to match the light.
    pine.color.set(mood.tree);
    fogBase.copy(scene.fog.color);backgroundBase.copy(scene.background);
    densityBase=scene.fog.density;starsBase=stars.visible;
  }
  // Snowflakes are kept in a box around the camera and wrap as the train moves.
  const flakeCount=1600,flakePos=new Float32Array(flakeCount*3);
  for(let i=0;i<flakeCount;i++){flakePos[i*3]=rand()*60-30;flakePos[i*3+1]=rand()*26-6;flakePos[i*3+2]=rand()*60-30}
  const flakeGeo=new T.BufferGeometry();flakeGeo.setAttribute('position',new T.BufferAttribute(flakePos,3));
  const flakeMap=draw(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#fff');g.addColorStop(.45,'#ffffffcc');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const flakes=new T.Points(flakeGeo,new T.PointsMaterial({size:.2,map:flakeMap,transparent:true,depthWrite:false}));
  flakes.visible=false;flakes.frustumCulled=false;scene.add(flakes);
  let lastTime=0;
  function snowfall(time){
    const dt=min(.1,max(0,time-lastTime));lastTime=time;
    if(!snowing)return;
    const c=camera.position,wrap=(v,center,size)=>center+((v-center+size*1.5)%size+size)%size-size/2;
    for(let i=0;i<flakeCount;i++){
      const k=i*3;
      flakePos[k]=wrap(flakePos[k]+sin(time*.7+i)*.5*dt,c.x,60);
      flakePos[k+1]-=(1.6+(i%7)*.18)*dt;
      if(flakePos[k+1]<c.y-8)flakePos[k+1]+=26;
      if(flakePos[k+1]>c.y+18)flakePos[k+1]-=26;
      flakePos[k+2]=wrap(flakePos[k+2],c.z,60);
    }
    flakeGeo.attributes.position.needsUpdate=true;
  }

  function placeRiders(state,time,x,y,z){
    const {s,leg,n,phase,elapsed,marked}=state;
    const boarding=phase==='boarding',counting=phase==='count'||boarding;
    // Up to ten wait in one line on a wide screen. Bigger groups, and any group
    // on a tall screen, stand in up to three rows seen from above. The platform
    // has room for three rows, so more passengers make the rows longer.
    const compact=n>10 || camera.aspect<.95 && n>3;
    const cols=compact?Math.ceil(n/Math.min(3,Math.ceil(n/3))):n;
    const rows=Math.ceil(n/cols);
    // How far the overhead camera backs away to fit the longest row.
    const far=max(1,.46*max(3,cols)/3/camera.aspect);
    const pace=state.pace||.32;
    fill.visible=counting;
    const order=[...marked];
    for(const p of crowd)if(!people.includes(p))p.person.visible=false;
    people.forEach(({person,body,joints,badge},i)=>{
      const t=boarding?smooth(elapsed,.32+i*pace,1.27+i*pace):0;
      person.visible=i<n && t<1 && (counting || !flying && s>(leg+1)*length-105);
      if(!person.visible)return;
      const row=Math.floor(i/cols);
      const column=i%cols-(min(cols,n-row*cols)-1)/2;
      const offset=column*(compact?1.26:1.03);
      const startX=compact?-3.12-row*2.15:-3.7;
      if(ride==='flight'){
        const climb=smooth(t,.46,1);
        person.position.set(x+startX+(-2.59-startX)*min(1,t/.46)+2.4*climb,
          y+1.6*climb,z+offset*max(0,1-t/.46));
      }else person.position.set(x+startX+(-1.42-startX)*t,y+.15*t,z+offset*(1-t));
      person.rotation.y=boarding ? PI/2+Math.atan(offset*.35) : -PI/2;
      badge.visible=phase==='count' && (!!state.riderLetters || marked.has(i));
      if(badge.visible){
        badge.material=badgeFor(state.riderLetters?.[i]??order.indexOf(i)+1);
        // Counteract the size of the passenger so every letter is equally prominent.
        badge.scale.setScalar(state.riderLetters ? .66/person.scale.x : compact ? .46*min(1.5,far) : .43);
      }
      body.position.y=.012*sin(time*2+i)+.045*abs(sin(5*PI*t));
      joints.forEach((leg,j)=>leg.rotation.x=sin(t*PI*6+j*PI)*.55);
    });
    return {compact,rows,far};
  }
  // Keep video in a native player so local files work even when WebGL cannot
  // sample them. Project its 16:9 opening onto the same plane as the marquee.
  let marquee;
  function buildMarquee(){
    const g=group(camera),gold=flat(0xffbf21),blue=flat(0x102a46),bulb=flat(0xfff6bd);
    box(g,blue,0,0,-.38,17.48,10.48,.62,.29);
    box(g,gold,0,0,-.18,17.26,10.26,.3,.15);
    box(g,blue,0,0,-.1,17.06,10.06,.2,.1);
    for(const sign of [-1,1]){
      for(let i=-14;i<=14;i++)oval(g,bulb,i*.57,sign*4.77,.01,.105,.105,.055);
      for(let i=-7;i<=7;i++)oval(g,bulb,sign*8.27,i*.59,.01,.105,.105,.055);
      const x=sign*6.86;
      if(flying){
        box(g,blue,x,-5.42,-.35,2.34,.62,.88,.18);
        box(g,flat(0x68faff),x,-5.74,-.34,1.74,.13,.52);
      }else{
        for(const edge of [-.45,.45])box(g,steel,x+edge,-14,-.4,.19,18,.34);
        for(let i=0;i<18;i++){
          const side=i%2?.45:-.45;
          beam(g,steel,[x+side,-5-i,-.4],[x-side,-6-i,-.4],.12);
        }
        box(g,gold,x,-5.48,-.29,1.34,.45,.65);
      }
    }
    batch(g);
    g.traverse(o=>{o.castShadow=false;o.receiveShadow=false});
    return g;
  }
  function showMarquee(phase){
    if(phase!=='cinema'){if(marquee)marquee.visible=false;return}
    marquee??=buildMarquee();
    marquee.visible=true;
    const {width,top,height}=document.getElementById('phonics').getBoundingClientRect();
    const distance=4,unit=2*distance*Math.tan(camera.fov*PI/360)/innerHeight;
    marquee.position.set(0,(innerHeight/2-top-height/2)*unit,-distance);
    marquee.scale.setScalar(width*unit/16);
  }
  if(flying){
    return flightWorld({T,scene,camera,renderer,sky,sun,stars,water,pine,warmWindows,ground,shadow,concrete,showMarquee,
      paint,flat,enamel,draw,group,box,mesh,beam,oval,batch,iron,steel,dark,rubber,glass,cream,red,chalk,navy,yellow,
      label,lessonSign,trackSign,speakerSign,tappedSpeaker,chooseRiders,placeRiders,hitPassenger,rand,snowfall,setWeather,dispose},names,length,route,ride);
  }
  seed=scenerySeed;
  // The same alignment drives the track mesh, rolling stock and all cameras.
  // Each loop has a straight approach, turnout and a return to the main line.
  // Each leg starts with a long winding run. The animal, signal and junction sit in the last 300 m before the next station.
  // Bends, the sea tube, viaduct and tunnel were laid out for a 6 km leg and
  // keep their proportions on a shorter one.
  const reach=length/6000;
  const lead=length-300;
  const localAt=s=>s-length*Math.floor(s/length);
  const featureAt=s=>localAt(s)-lead;
  const spread=s=>s<0?0:7.6*smooth(featureAt(s),153,182)*(1-smooth(featureAt(s),207,241));
  const laneWidth=3.04;
  // Begin changing lanes on the common pavement before the median opens.
  const laneCentre=s=>{
    const u=featureAt(s);
    return laneWidth+(s<0?0:(7.6-laneWidth)*smooth(u,164,182)*(1-smooth(u,207,226)));
  };
  const xAt=(s,lane=0)=>{
    const u=featureAt(s), side=Math.floor(s/length)%2 ? -1 : 1;
    const bend=s<0?0:side*27*smooth(u,30,120)*(1-smooth(u,184,242));
    const u0=localAt(s);
    // Leave long straightaways between the bends and ease back onto the
    // station alignment before the signal. Gentle curves suit the faster trains.
    const run=(a,b)=>smooth(u0,a,a+300)*(1-smooth(u0,b-300,b));
    const wind=s<0?0:-side*36*sin(2*PI*u0/1200)*(run(900*reach,3300*reach)+run(4400*reach,lead));
    if(driving&&lane){
      const merge=smooth(u,151,165)*(1-smooth(u,226,244));
      return bend+wind+lane*laneCentre(s)*merge;
    }
    return bend+wind+lane*spread(s);
  };
  const yaw=(s,lane=0)=>-Math.atan(xAt(s+.5,lane)-xAt(s-.5,lane));
  const curvature=(s,lane)=>(yaw(s+3,lane)-yaw(s-3,lane))*cos(yaw(s,lane))/6;
  // Sea mode dives into a glass tube on the seabed for the middle of every leg.
  const diveLo=700*reach,diveHi=3100*reach,depth=16,seaLevel=-.6;
  const coastAt=s=>!sea||s<0||s>=end?0:smooth(localAt(s),diveLo-260,diveLo+60)*(1-smooth(localAt(s),diveHi-60,diveHi+260));
  const tubeAt=s=>sea&&s>0&&s<end&&localAt(s)>diveLo-12&&localAt(s)<diveHi+12;
  // Mountain mode climbs between stations and stays level along every platform.
  const climb=45;
  const yAt=s=>{
    if(sea){
      if(s<=0||s>=end)return 0;
      const u=localAt(s);
      return -depth*smooth(u,diveLo,diveLo+380)*(1-smooth(u,diveHi-380,diveHi));
    }
    if(!mountain || s<=0) return 0;
    if(s>=end) return climb*(names.length-1);
    const leg=Math.floor(s/length);
    return climb*(leg+smooth(s-leg*length,22,length-64));
  };
  const pitch=s=>Math.atan(yAt(s+.5)-yAt(s-.5));
  function along(o,s,dx=0,y=0,lane=0,tilt=false) {
    const a=yaw(s,lane);
    o.position.set(xAt(s,lane)+dx*cos(a),y+yAt(s),-s-dx*sin(a));o.rotation.y=a;
    if(tilt){o.rotation.order='YXZ';o.rotation.x=pitch(s)}
    return o;
  }
  const lake = (s,x) => mountain||sea?0:smooth(s,length,length+100)*(1-smooth(s,2*length-66,2*length+12))*smooth(x,-52,-2);
  // The viaduct crosses the lake (or the mountain gorge) on the second leg.
  const bridgeLo=length+2100*reach,bridgeHi=bridgeLo+1200*reach;
  const bridge = s=>sea?0:smooth(s,bridgeLo,bridgeLo+31)*(1-smooth(s,bridgeHi-30,bridgeHi));
  const gorgeFloor=-32;
  const height=(s,x)=>{
    if(s<0 && x>0 && x<48)return -.36+smooth(x,13,48)*(3+2*cos(s*.037));
    const d=abs(x), roll=sin(.079*s+x*.17)*.42+sin(.22*s-x*.23)*.24;
    const hills=pow(max(d-12,0),.82)*(.39+.22*cos(s*.038+x*.067)+.2*sin(x*.03+s*.013));
    const shore=max(lake(s,x)*smooth(d,4,18),bridge(s)*lake(s,x));
    const edge=spread(s)*1.6;
    if(sea){
      // The coast falls away into a wide bay. Near the line the seabed carries the tube.
      const land=max(-.52,-.36+smooth(d,3+edge,12+edge)*(roll+hills));
      const c=coastAt(s)*(1-smooth(d,190,250));
      if(c<=0)return land;
      const bed=-depth-4+1.6*sin(.031*s+x*.045)+1.1*sin(.013*s-x*.07)+5*pow(max(0,sin(.0045*s+x*.013)),4);
      const floor=yAt(s)-.5+(bed-yAt(s)+.5)*smooth(d,6.5,24);
      return land+(min(floor,land)-land)*c;
    }
    if(!mountain) return -.36+smooth(d,3+edge,12+edge)*(roll+hills*(1-shore))-shore*12;
    // A rock wall rises on the left and the hillside falls away on the right. The viaduct crosses a gorge.
    const y=yAt(s), rugged=.8+.25*sin(s*.05+x*.09)+.15*sin(x*.21-s*.13);
    const cliff=x<0?120*(1-Math.exp(-max(-x-20-edge,0)/45))*rugged:0;
    const drop=x>0?smooth(x,9+edge,75)*(y+18):0;
    const gorge=bridge(s)*(y-gorgeFloor);
    return y-.36+smooth(d,3+edge,12+edge)*(roll+hills*.25*(1-bridge(s))+cliff*(1-bridge(s)))-drop*(1-bridge(s))-gorge;
  };
  function strip(g,mat,lo,hi,step,cross,point) {
    const positions=[],uv=[],indices=[];
    for(let s=lo,row=0;s<=hi;s+=step,row++) cross.forEach((v,k)=>{
      const [x,y,z,u,t]=point(s,v);
      positions.push(x,y,z);uv.push(u,t);
      if(row && k) {
        const a=row*cross.length+k,b=a-cross.length;
        indices.push(b-1,b,a,a,a-1,b-1);
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    return mesh(g,geo,mat,0,0,0,false);
  }

  const treePlane=new T.PlaneGeometry(1,1);treePlane.translate(0,.5,0);
  const treeTemp=new T.Object3D();
  const onTrack=(s,[x,y])=>[xAt(s)+x*cos(yaw(s)),y+yAt(s),-s-x*sin(yaw(s)),x/3,s/3];
  function rails(parent,lo,hi,lane){
    const pos=(s,[x,y])=>{
      const a=yaw(s,lane);
      return [xAt(s,lane)+x*cos(a),y+abs(lane)*.004+yAt(s),-s-x*sin(a),x/1.48,s/1.48];
    };
    strip(parent,ballast,lo,hi,1,[[-2.4,-.41],[-1.45,-.157],[1.45,-.157],[2.4,-.41]],pos);
    for(const x of [-.75,.75]){
      strip(parent,steel,lo,hi,1,[[x-.04,-.009],[x-.034,0],[x+.034,0],[x+.04,-.009]],pos);
      strip(parent,rust,lo,hi,1,[[x-.08,-.121],[x-.014,-.092],[x-.014,-.042],[x-.04,-.037],[x-.04,-.009],
        [x+.04,-.009],[x+.04,-.037],[x+.014,-.042],[x+.014,-.092],[x+.08,-.121]],pos);
    }
    for(let s=lo;s<hi-.001;s+=2/3){
      const tie=along(group(parent),s,0,.004*abs(lane),lane,true);
      box(tie,ties,0,-.186,0,2.65,.13,.245);
      for(const a of [-.75,.75]){
        box(tie,clip,a,-.114,0,.34,.022,.213);
        for(const side of [-1,1])box(tie,clip,a+.092*side,-.089,0,.059,.052,.09);
      }
    }
  }
  // Sweep three continuous ribbons. At a fork only the two outer lanes
  // move apart, leaving one driving line under each overhead sign.
  function buildRoad(){
    const surface=draw(384,1024,(c,w,h)=>{
      c.fillStyle='#55575a';c.fillRect(0,0,w,h);
      for(let i=0;i<94000;i++){
        c.fillStyle=rand()>.5?'#fff9ea22':'#0a11182c';
        c.fillRect(rand()*w,rand()*h,1+rand()*2,1+rand()*2);
      }
      for(const x of [.24,.76]){
        const wear=c.createLinearGradient((x-.165)*w,0,(x+.165)*w,0);
        wear.addColorStop(0,'#12191e00');wear.addColorStop(.5,'#12191e35');wear.addColorStop(1,'#12191e00');
        c.fillStyle=wear;c.fillRect((x-.165)*w,0,.33*w,h);
      }
    });
    surface.wrapS=surface.wrapT=T.RepeatWrapping;surface.anisotropy=8;
    const asphalt=paint(0xffffff,{map:surface,bumpMap:surface,bumpScale:.003,roughness:.87});
    const stripe=paint(0xfff6db,{roughness:.7});
    const dash=draw(8,256,(c,w,h)=>{c.fillStyle='#fff9e9';c.fillRect(0,0,w,h*.36)});
    dash.wrapT=T.RepeatWrapping;dash.anisotropy=8;
    const broken=paint(0xffffff,{map:dash,alphaTest:.48});
    const half=laneWidth/2;
    function lay(parent,lo,hi){
      for(const lane of [-1,0,1]){
        const pos=(s,[dx,y])=>{
          // Keep the fork cross sections at the same Z as the steering path.
          const a=yaw(s)*(1-smooth(spread(s),0,2)),x=dx+lane*laneCentre(s);
          return [xAt(s)+x*cos(a),yAt(s)+y,-s-x*sin(a),dx/laneWidth+.5,s/9];
        };
        strip(parent,asphalt,lo,hi,1,[[-half,0],[half,0]],pos);
        if(!lane){
          for(const d of [-1,1])strip(parent,broken,lo,hi,1,[[d*half-.065,.009],[d*half+.065,.009]],pos);
          continue;
        }
        const edge=lane*(half-.194);
        strip(parent,stripe,lo,hi,1,[[edge-.074,.008],[edge+.074,.008]],pos);
        strip(parent,ballast,lo,hi,1,lane<0?[[-half-.68,-.46],[-half,0]]:[[half,0],[half+.68,-.46]],pos);
        // A second solid line only where the lanes separate.
        const inner=-lane*(half-.16);
        if(featureAt(hi)>=153&&featureAt(lo)<=241){
          strip(parent,stripe,lo,hi,1,[[inner-.055,.008],[inner+.055,.008]],(s,[x,y])=>
            pos(s,[x,laneCentre(s)>laneWidth+.09?y:-.015]));
        }
      }
      for(let s=lo;s<hi;s+=9){
        const u=featureAt(s);
        if(s<0||inTunnel(s)||tubeAt(s)||bridge(s)>.01||u>119||localAt(s)<12)continue;
        for(const d of [-1,1]){
          const post=along(group(parent),s,d*5.03);
          box(post,concrete,0,.025,0,.12,1.29,.12);
          box(post,rubber,0,.49,0,.126,.22,.127);
          box(post,d<0?chalk:yellow,0,.49,.07,.083,.114,.02);
        }
      }
    }
    return {lay,asphalt};
  }
  const road=driving?buildRoad():null;
  const entrance=length*2+3400*reach,exit=entrance+800*reach;
  const inTunnel=s=>s>=entrance && s<=exit;
  const tunnel=group(scene);
  const blocks=draw(512,512,(c,w,h)=>{
    c.fillStyle='#414145';c.fillRect(0,0,w,h);
    for(let row=0;row<8;row++)for(let col=-1;col<5;col++){
      const x=col*128+row%2*64,y=row*64;
      c.fillStyle='hsl(35,6%,'+(42+rand()*15)+'%)';c.fillRect(x+2,y+2,125,61);
      c.fillStyle='#ffffff30';c.fillRect(x+4,y+3,119,3);
    }
    for(let i=0;i<20000;i++){
      c.fillStyle=rand()>.5?'#ffffff19':'#00000025';
      c.fillRect(rand()*w,rand()*h,rand()*7,rand()*4);
    }
  });
  blocks.wrapS=blocks.wrapT=T.RepeatWrapping;
  const stone=paint(0xffffff,{map:blocks,side:T.DoubleSide});
  const lining=paint(0x676572,{map:blocks,side:T.DoubleSide});
  // Sweep the vaulted lining and the hillside along the same curve as the rails.
  const vault=[[-4.65,-.45,0]];
  for(let i=0;i<=32;i++){
    const a=PI*i/32;
    vault.push([-4.65*cos(a),3.4+4.65*sin(a),3.85+4.65*a]);
  }
  vault.push([4.65,-.45,7.7+4.65*PI]);
  strip(tunnel,lining,entrance,exit,1,vault.slice().reverse(),(s,v)=>{
    const [x,y,z]=onTrack(s,v);
    return [x,y,z,v[2]/4,s/4];
  });
  strip(tunnel,ground,entrance,exit,1,[-31,-19,-11,-6,0,6,11,19,31],(s,x)=>{
    const rise=smooth(s,entrance,entrance+18)*smooth(exit-s,0,18);
    // On the mountain route the hillside also follows the ground where it falls away.
    const fall=mountain?min(0,height(s,x)-yAt(s)+.36):0;
    const y=(9.2+rise*(9+3*sin(s*.2+x*.07)))*(1-smooth(abs(x),6,31))-.5+fall;
    return onTrack(s,[x,y]);
  });
  for(const s of [entrance,exit]){
    const portal=along(group(tunnel),s);
    // Fill the rock face between the arch and the grass above it.
    strip(portal,stone,0,1,1,vault.slice(1,-1),(row,[x,y])=>{
      const h=row?9:y;
      return [x,h,0,x/4,h/4];
    });
    for(const side of [-1,1]){
      strip(portal,stone,0,1,1,[4.65,6,11,19,31],(row,d)=>{
        const fall=mountain?min(0,height(s,d*side)-yAt(s)+.36):0;
        const h=(row?9*(1-smooth(d,6,31)):-1-(fall?2:0))+fall;
        return [d*side,h,0,d/4,h/4];
      });
      box(portal,concrete,side*4.95,1.46,0,.6,3.94,1);
    }
    box(portal,concrete,0,9,0,13,.44,1.1);
    for(let i=0;i<24;i++){
      const a=(i+.5)*PI/24;
      box(portal,concrete,4.95*cos(a),3.4+4.95*sin(a),0,.6,.637,1).rotation.z=a;
    }
  }
  strip(tunnel,ballast,entrance,exit,1,[[-4.64,-.26],[4.64,-.26]],onTrack);
  for(let s=entrance+4;s<exit;s+=8){
    const fittings=along(group(tunnel),s);
    for(const side of [-1,1]){
      box(fittings,iron,side*4.44,3.66,0,.32,.29,1.96);
      box(fittings,chalk,side*4.24,3.66,0,.1,.16,1.74);
      box(fittings,iron,side*4.3,-.04,0,.85,.52,8.2);
    }
  }
  batch(tunnel);
  const headlights=new T.SpotLight(0xffedc4,0,38,.7,.75,1.5);
  scene.add(headlights,headlights.target);

  water.position.set(90,mountain?gorgeFloor+3.5:-6,-length*1.5);
  // On the sea route the same water covers the bay of whichever leg the camera is on.
  if(sea){water.scale.y=(diveHi-diveLo+760)/(length+80);water.position.x=0;water.position.y=seaLevel}
  scene.add(water);
  const catenary=group(scene);
  const rock=paint(0xd4cebc,{map:surfaces.rock,flatShading:true,roughness:.95});
  const boulder=new T.DodecahedronGeometry(1,0);
  const sections=new Map(),sectionSize=54;
  function buildSection(lo){
    const chunk=group(scene),hi=lo+sectionSize;
    // A section has the same scenery on replay, independent of the frame rate.
    let seed=(lo+1000)*7919;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    const sandy=sea&&max(coastAt(lo),coastAt(hi))>0;
    strip(chunk,sandy?sand:ground,lo,hi,2,[-340,-240,-190,-140,-100,-75,-58,-44,-34,-27,-21,-16,-12,-9,-7,-5,-3,0,3,5,7,9,12,16,21,27,34,44,58,75,100,140,190,240,340],
      (s,x)=>[xAt(s)+x,height(s,x),-s,x/5,s/5]);
    if(driving)road.lay(chunk,lo,hi);else rails(chunk,lo,hi,0);
    const trees=[];
    for(let i=0;i<167;i++){
      const s=lo+rand()*sectionSize,x=(i%2?1:-1)*(6+pow(rand(),1.55)*144);
      const y=height(s,x);
      const under=mountain?bridge(s)>.2:sea?y<seaLevel+.5||coastAt(s)>0&&y<2.5:y<-3;
      if(under || abs(x)<spread(s)*1.6+6 || x>0 && x<11 || abs(x)<19 && names.some((_,j)=>abs(s-j*length+18)<48))continue;
      if(s<0 && x>0 && x<15)continue;
      if(s>entrance-14 && s<exit+14 && abs(x)<25)continue;
      const h=min(1,abs(x)/15)*(7+rand()*13);
      trees.push([xAt(s)+x,y-.4,-s,h,.68+rand()*.48]);
    }
    const forest=new T.InstancedMesh(treePlane,pine,trees.length*2);
    trees.forEach(([x,y,z,h,b],i)=>{
      for(let j=0;j<2;j++){
        treeTemp.position.set(x,y,z);treeTemp.rotation.y=j*PI/2+.38;
        treeTemp.scale.set(h*.52,h,1);treeTemp.updateMatrix();forest.setMatrixAt(i*2+j,treeTemp.matrix);
        forest.setColorAt(i*2+j,new T.Color(b*.82,b,b*.9));
      }
    });
    forest.castShadow=forest.receiveShadow=true;chunk.add(forest);
    const shade=new T.InstancedMesh(shadePlane,shadow,trees.length);
    trees.forEach(([x,y,z,h],i)=>{
      treeTemp.position.set(x,y+.47,z);treeTemp.scale.set(h*.57,1,h*.49);
      treeTemp.updateMatrix();shade.setMatrixAt(i,treeTemp.matrix);
    });
    chunk.add(shade);
    const tufts=new T.InstancedMesh(treePlane,verge,590);
    let count=0;
    for(let i=0;i<590;i++){
      const s=lo+rand()*sectionSize,side=i%2?1:-1;
      if(bridge(s)>.01 || inTunnel(s) || side<0&&names.some((_,j)=>abs(s-j*length+24)<33))continue;
      const d=side*((driving?5.06:2.19)+spread(s)*1.6+pow(rand(),2.1)*8);
      const z=-s-d*sin(yaw(s)),x=xAt(s)+d*cos(yaw(s)),y=height(-z,x-xAt(-z));
      if(y<yAt(s)-1.6 || sea&&(tubeAt(s)||y<seaLevel+.3))continue;
      const h=.194+rand()*.35,b=.69+rand()*.56;
      treeTemp.position.set(x,y-.133,z);treeTemp.scale.set(h*(1.4+rand()*1.4),h,1);
      treeTemp.rotation.y=rand()*PI;
      treeTemp.updateMatrix();tufts.setMatrixAt(count,treeTemp.matrix);
      tufts.setColorAt(count++,new T.Color(b*.65,b,b*.88));
    }
    tufts.count=count;tufts.receiveShadow=true;chunk.add(tufts);
    const wires=new T.Group();
    if(driving)for(let s=lo+20;s<hi;s+=27){
      const side=Math.floor(s/27)%2?1:-1;
      if(s<0||featureAt(s)>118||localAt(s)<8||inTunnel(s)||coastAt(s)>0&&height(s,side*8)<seaLevel+.5||tubeAt(s))continue;
      const post=along(group(wires),s,side*(bridge(s)>.1?4.72:5.42));
      post.rotation.y+=side>0?0:PI;
      box(post,concrete,0,-.22,0,.43,.97,.43);
      box(post,iron,0,3.6,0,.16,7.2,.16);
      box(post,iron,-1.1,7.1,0,2.3,.12,.14);
      box(post,warmWindows,-2.1,6.95,0,.7,.12,.32);
    }
    for(let s=lo+13;s<hi&&!driving;s+=27){
      const inside=tubeAt(s);
      for(const y of inside?[5.42]:[5.42,6.08]){
        for(let j=0;j<3;j++){
          const a=s+j*9,b=a+9;
          beam(wires,dark,[xAt(a),y+yAt(a),-a],[xAt(b),y+yAt(b),-b],.028);
        }
      }
      if(inside){
        // The tunnel carries the contact wire from the roof instead of poles.
        const mount=along(group(wires),s,0,0,0,true);
        box(mount,iron,0,7.24,0,.084,2.12,.084);
        box(mount,rubber,0,6.02,0,.144,.48,.144);
        box(mount,steel,0,5.63,0,.051,.36,.051);
        continue;
      }
      // Keep poles clear of the view from the station platform.
      const offset=names.findIndex((_,i)=>Math.abs(s-length*i-4)<9);
      const wide=featureAt(s)>143 && featureAt(s)<246;
      const pole=along(group(wires),offset<0?s:offset*length+14,wide?12:0);
      if(!wide){
        // Keep supports outside the platform canopy. Mirrored instanced
        // geometry would flip face winding, so rotate the entire arm.
        pole.rotation.y+=PI;
        if(names.some((_,i)=>s>i*length-58 && s<i*length-1)){
          pole.position.x-=6;
          box(pole,iron,-3,6.05,0,6.25,.09,.12);
        }
      }
      if(wide)box(pole,iron,-6,6.05,0,16,.09,.12);
      box(pole,concrete,3.45,0,0,.55,.86,.55);
      box(pole,iron,3.45,3.2,0,.16,6.5,.18);
      box(pole,iron,1.63,6.05,0,4,.09,.12);
      beam(pole,iron,[3.45,5,0],[1.6,6.05,0],.085);
      for(let k=0;k<4;k++)box(pole,rubber,.15,5.92-k*.1,0,.21,.06,.21);
    }
    if(!sea && hi>bridgeLo-12 && lo<bridgeHi+10){
      for(let s=lo;s<hi;s+=2){
        if(s<bridgeLo-12||s>bridgeHi+10)continue;
        const deck=along(group(chunk),s,0,0,0,true);
        const half=(driving?4.85:3)+spread(s)*1.45;
        box(deck,concrete,0,-.78,0,half*2+.25,.94,2.6);
        if(!(s%18)){
          // Mountain piers reach the bottom of the gorge.
          const tall=mountain?yAt(s)-gorgeFloor+2:10;
          box(deck,concrete,0,-.6-tall/2,0,mountain?4.6:4,tall,mountain?3:2);
          if(mountain)for(let y=-8;y>-tall;y-=9)box(deck,concrete,0,y,0,half*2+.4,.9,2.4);
        }
        for(const side of [-half,half]){
          box(deck,iron,side,.26,0,.09,1.22,.09);
          for(const y of [.33,.84])box(deck,steel,side,y,0,.065,.07,2.15);
        }
      }
    }
    for(let k=0;k<(mountain?6:2);k++){
      const s=lo+rand()*sectionSize,side=k%2?1:-1;
      if(mountain){
        const x=side*(7+rand()*40);
        if(bridge(s)>.05 || abs(x)<spread(s)*1.6+8 || abs(x)<22 && names.some((_,j)=>abs(s-j*length+18)<48) || s>entrance-14 && s<exit+14 && abs(x)<25)continue;
        const r=.5+rand()*2;
        const b=mesh(chunk,boulder,rock,xAt(s)+x,height(s,x)+r*.3,-s);
        b.scale.set(r,r*(.6+rand()*.5),r*(.8+rand()*.4));b.rotation.set(rand()*3,rand()*3,0);
      }else{
        const x=side*(20+rand()*35);
        if(height(s,x)<0 || (s>entrance-20 && s<exit+20))continue;
        const village=group(chunk,xAt(s)+x,height(s,x)-1.5,-s);
        village.rotation.y=rand()*PI;house(village,0,0,0,1+rand()*.9);
      }
    }
    if(sandy)ocean.seabed(chunk,lo,hi,rand);
    batch(chunk);batch(wires);chunk.add(wires);
    return {chunk,tufts,shade,wires};
  }
  // Stream a short window around the train instead of building 18 km of
  // sleepers, planting and overhead wires before the first ride.
  function updateSections(s,fork){
    const center=Math.floor(s/sectionSize);
    for(const [i,{chunk}] of sections){
      if(abs(i-center)<=10)continue;
      chunk.removeFromParent();
      chunk.traverse(o=>{
        if(o.isInstancedMesh)o.dispose();
        else if(o.isMesh && o.geometry!==cube && o.geometry!==boulder)o.geometry.dispose();
      });
      sections.delete(i);ocean?.forget(i*sectionSize);
    }
    for(let i=center-10;i<=center+10;i++){
      const lo=i*sectionSize;
      if(lo<-270||lo>=end+218)continue;
      if(!sections.has(i))sections.set(i,buildSection(lo));
      const {chunk,tufts,shade,wires}=sections.get(i);
      const distance=abs(lo+sectionSize/2-s);
      tufts.visible=distance<124&&!snowing;
      shade.visible=distance<158;
      wires.visible=!fork;
      chunk.visible=distance<(ocean?.under>.5?113:480);
    }
  }
  const stations=[],signals=[],buildings=[],junctions=[],speakers=[];
  function junction(i){
    const g=group(scene),start=i*length+lead;
    if(!driving)for(const lane of [-1,1]){
      rails(g,start+153,start+241,lane);
      for(let u=153;u<241;u+=4){
        const a=start+u,b=a+4;
        beam(catenary,dark,[xAt(a,lane),5.42+yAt(a),-a],[xAt(b,lane),5.42+yAt(b),-b],.028);
      }
    }
    const gantry=along(group(g),start+182);
    for(const x of [-11,11]){
      box(gantry,iron,x,3.8,0,.3,8.5,.36);
      box(gantry,concrete,x,.5,0,.74,1.65,.74);
      for(let k=0;k<4;k++)box(gantry,yellow,x,1.7+.53*k,0,.34,.25,.39);
    }
    for(const y of [6.4,7.8])box(gantry,iron,0,y,0,22,.24,.37);
    for(let k=-11;k<11;k+=2)beam(gantry,steel,[k,6.4,0],[k+2,7.8,0],.11);
    box(gantry,navy,0,11.12,.4,3.48,3.48,.48,.12);
    box(gantry,iron,0,9.14,0,.26,1.2,.24);
    speakers.push(mesh(gantry,new T.PlaneGeometry(3.18,3.18),speakerSign,0,11.12,.66,false));
    const signs=[-1,0,1].map(lane=>{
      const x=lane*7.6;
      box(gantry,navy,x,7.24,.4,3.48,3.48,.48,.12);
      const board=mesh(gantry,new T.PlaneGeometry(3.18,3.18),numberSigns[lane+1],x,7.24,.66,false);
      const lamp=oval(gantry,flat(0xff3729),x+2.28,7.19,.53,.44,.44,.23);
      return {board,lamp};
    });
    batch(g);junctions.push(signs);
  }
  function house(g,x,y,z,scale){
    const home=group(g,x,y,z);home.scale.setScalar(scale);
    box(home,cream,0,2.5,0,8,5,6);
    box(home,concrete,0,.23,0,8.11,.49,6.13);
    box(home,timber,0,3.16,0,8.2,.16,6.2);
    box(home,timber,0,5.9,0,3.74,.94,6.05);
    for(const a of [-3.89,3.89])for(const b of [-2.94,2.94])box(home,timber,a,2.32,b,.35,4.54,.31);
    box(home,timber,0,4.6,0,8.08,1.6,6.1);
    for(const side of [-1,1]){
      box(home,roof,side*2.32,5.9,0,5.35,.31,7.8).rotation.z=-side*.39;
      for(const b of [-1.46,1.46]){
        box(home,timber,side*4.037,1.83,b,.19,1.85,1.35);
        box(home,warmWindows,side*4.156,1.83,b,.076,1.67,1.17);
        box(home,cream,side*4.2,1.83,b,.054,1.7,.082);
        box(home,cream,side*4.2,1.83,b,.054,.082,1.18);
      }
      for(const a of [-2,0,2]){
        for(const h of [1.65,3.89]){
          box(home,timber,a,h,side*3.1,1.28,1.65,.17);
          box(home,timber,a,h-.84,side*3.22,1.54,.094,.27);
          box(home,warmWindows,a,h,side*3.2,1,1.36,.1);
          box(home,cream,a,h,side*3.27,.07,1.36,.05);
          box(home,cream,a,h,side*3.27,1,.07,.05);
        }
      }
    }
    box(home,concrete,1.9,6,1,.8,2.9,.8);
    box(home,roof,1.9,7.45,1,.94,.15,.94);
  }
  const clockFace=flat(0xffffff,{map:draw(256,256,c=>{
    c.translate(128,128);c.fillStyle='#faf5e5';c.fillRect(-128,-128,256,256);
    c.fillStyle='#14212b';
    for(let j=0;j<60;j++){
      c.rotate(PI/30);
      if(j%5)c.fillRect(-2,-121,4,10);else c.fillRect(-5,-121,10,27);
    }
    c.save();c.rotate(-1.05);c.fillRect(-6,-68,12,84);c.restore();
    c.rotate(.95);c.fillRect(-4,-94,8,114);
    c.rotate(1.23);c.fillStyle='#df2713';c.fillRect(-2,-95,4,127);
  })});
  const seatWood=paint(0x9b552b);
  names.forEach((name,i)=>{
    const g=group(scene,driving?-3.06:0,yAt(length*i)-(driving?.55:0),-length*i);
    for(let k=-7;k<56;k+=2)box(g,concrete,-5.3,.18,k,6.9,1.04,2);
    const edge=box(g,paving,-5.3,.724,24,6.96,.098,64);
    edge.geometry=cube.clone();
    const uv=edge.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,uv.getY(i)*28);
    box(g,iron,-1.83,.63,24,.08,.067,64);
    box(g,yellow,-2.18,.783,24,.15,.022,64);
    box(g,cream,-1.91,.79,24,.12,.025,64);
    for(let k=-8;k<56;k+=.145)box(g,yellow,-2.39,.782,k,.22,.022,.074);
    const shelter=group(g); buildings.push(shelter);
    for(let k=-4;k<51;k+=9){
      box(shelter,iron,-6,2.95,k,.18,4.5,.18);
      beam(shelter,iron,[-6,4,k],[-3.5,5.26,k],.14);
      box(shelter,chalk,-4.8,5.02,k,1.5,.1,.24);
    }
    box(shelter,iron,-5.48,5.28,22,6.65,.26,56);
    box(shelter,red,-2.14,5.32,22,.08,.28,56);
    for(let k=0;k<4;k++){
      const hut=group(shelter,-12,.77,3+k*13);hut.rotation.y=PI/2;
      house(hut,0,0,0,1.35);
    }
    // Platform seats and lights are behind the counting area.
    for(let z=1;z<50;z+=8){
      for(const d of [-1,1]){
        box(shelter,iron,-6.69,1.013,z+d*.97,.57,.46,.081);
        box(shelter,iron,-6.986,1.454,z+d*.97,.064,.83,.072);
      }
      for(let j=0;j<4;j++){
        box(shelter,seatWood,-6.935+j*.145,1.268,z,.132,.063,2.71);
        box(shelter,seatWood,-6.932,1.357+j*.142,z,.064,.125,2.71);
      }
      box(shelter,iron,-5.51,5.07,z,6.38,.144,.107);
      box(shelter,iron,-5.51,4.88,z,.142,.52,.129);
    }
    for(const z of [-3.9,25.4]){
      box(shelter,iron,-6.92,4.408,z,.06,1.44,.06);
      mesh(shelter,new T.CylinderGeometry(.469,.469,.195,40),dark,-6.92,3.536,z).rotation.x=PI/2;
      for(const dir of [-1,1])mesh(shelter,new T.CircleGeometry(.417,48),clockFace,-6.92,3.536,z+dir*.101,false).rotation.y=dir===1?0:PI;
    }
    const text=label(name,5,1);
    for(const k of [-1,12,28,44]){
      box(shelter,navy,-5.11,3.73,k,5.6,1.16,.16);
      for(const dir of [-1,1]){
        const plate=mesh(shelter,new T.PlaneGeometry(5.42,1.04),text,-5.11,3.73,k+dir*.09,false);
        plate.rotation.y=dir>0?0:PI;
      }
      for(const x of [-3,-7])box(shelter,iron,x,4.6,k,.046,.94,.055);
    }
    const speaker=mesh(g,new T.PlaneGeometry(1.58,1.58),speakerSign,-3.6,2.28,-1.18);
    speaker.rotation.y=PI-.22;
    box(g,dark,-3.6,1.16,-1,.09,1.2,.09);
    stations.push(speaker);
    batch(shelter);shelter.userData.moving=true;batch(g);
    if(i===names.length-1)return;
    junction(i);
    const signal=along(group(scene),length*i+lead+134);
    const span=driving?5.04:3;
    if(driving){
      const stop=along(group(scene),length*i+lead+121);
      box(stop,chalk,0,.012,0,8.74,.012,.39);
    }
    for(const x of [-span,span]){
      box(signal,iron,x,3.4,0,.23,7.4,.23);
      box(signal,concrete,x,.1,0,.65,.95,.65);
      for(let y=1;y<3;y+=.6)box(signal,cream,x,y,0,.25,.3,.25);
    }
    box(signal,iron,0,6.44,0,span*2+.15,.3,.3);
    if(driving){
      box(signal,iron,-2.65,5.86,.12,.12,1,.15);
      box(signal,rubber,-.8,4.81,.16,.94,2.81,.54,.11);
      box(signal,iron,-.8,6.28,.12,.16,.4,.15);
      for(const y of [3.94,4.81,5.68]){
        oval(signal,dark,-.8,y,.45,.345,.345,.07);
        box(signal,rubber,-.8,y+.34,.53,.77,.066,.4);
      }
      box(signal,navy,-2.65,4.44,.2,2.14,2.14,.35,.075);
    }else box(signal,navy,-2.65,3.95,.2,2.2,3.35,.35,.13);
    const sign=mesh(signal,new T.PlaneGeometry(2,2),numberSigns[0],-2.65,4.44,.4);
    const lamp=driving?oval(signal,flat(0xff3322),-.8,5.68,.52,.32,.32,.06):oval(signal,flat(0xff3322),-2.65,2.91,.4,.39,.39,.12);
    signals.push({signal,sign,lamp});
    batch(signal);
  });
  batch(catenary);

  // Tapered shell. Each ring follows the rake of the windscreen and wraps around the cab.
  const cars=[],axles=[],doors=[];
  function shell(g,mat,profile) {
    const points=[],idx=[],count=48;
    const round=v=>Math.sign(v)*pow(abs(v),.46);
    profile.forEach(([y,w,front],j)=>{
      for(let i=0;i<count;i++){
        const a=2*PI*i/count;
        points.push(w*round(sin(a)),y,(6.9+front)*.5*round(cos(a))+(6.9-front)*.5);
        if(j){
          const a=(j-1)*count+i,b=(j-1)*count+(i+1)%count;
          idx.push(a,b,a+count,b,b+count,a+count);
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setIndex(idx);geo.computeVertexNormals();mesh(g,geo,mat);
  }
  const halo=draw(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'white');grad.addColorStop(.22,'#ffde9f99');grad.addColorStop(1,'#ffbc5700');
    c.fillStyle=grad;c.fillRect(0,0,128,128);
  });
  const glow=new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const coachPaints=Array.from({length:3},()=>enamel(red.clone())),coachTrim=cream.clone();
  const kit={T,enamel,group,box,mesh,beam,oval,paint,flat,label,shell,glow,batch,iron,steel,dark,rubber,glass,cream,red,chalk,draw};
  const christmas=driving?null:buildChristmas(kit);
  let original;
  for(let k=0;k<4;k++){
    const chassis=group(scene); cars.push(chassis);
    let g=chassis;
    if(!k){
      original=g=group(chassis);
      shell(g,red,[[.57,1.23,6.64],[.78,1.43,6.97],[1.08,1.52,7.1],[1.92,1.55,6.97],[2.14,1.53,6.87]]);
      shell(g,glass,[[2.14,1.53,6.87],[2.48,1.52,6.72],[3.64,1.44,6.06],[3.84,1.33,5.8]]);
      shell(g,iron,[[3.84,1.33,5.8],[4,1.14,5.56],[4.08,.85,5.25],[4.1,0,5.1]]);
      shell(g,rubber,[[2.096,1.54,6.91],[2.163,1.54,6.88]]);
      shell(g,red,[[3.715,1.44,6.015],[3.845,1.36,5.84]]);
      shell(g,iron,[[.55,1.235,6.65],[.82,1.462,7.027]]);
      expressFittings(kit,g);
      shell(g,cream,[[1.29,1.542,7.09],[1.345,1.546,7.084]]);
      shell(g,cream,[[1.39,1.547,7.073],[1.42,1.55,7.07]]);
      box(g,dark,0,3.89,-5.865,1,.31,.16,.06);
      box(g,chalk,0,3.895,-5.96,.65,.14,.025,.01);
      box(g,dark,0,.7,-6.93,2.43,.61,.5,.18);
      box(g,iron,0,.37,-6.95,2.68,.32,.35,.1);
      box(g,rubber,0,.84,-7.23,.87,.58,.33,.06);
      box(g,steel,0,.83,-7.42,.5,.39,.12,.04);
      box(g,dark,0,.84,-7.52,.34,.24,.29,.04);
      for(const side of [-1,1]){
        const lamps=group(g,side*.91,1.79,-6.916);lamps.rotation.y=-side*.29;
        box(lamps,rubber,0,0,0,.72,.31,.14,.095);
        for(const x of [-.18,0,.18]){
          oval(lamps,chalk,x,0,-.08,.071,.071,.026);
          const light=new T.Sprite(glow);lamps.add(light);light.position.set(x,0,-.14);light.scale.setScalar(.52);
        }
        for(let i=0;i<3;i++)oval(g,steel,side*(.56+i*.17),.75,-7.18,.054);
        beam(g,rubber,[side*.86,2.2,-6.86],[side*.52,2.76,-6.57],.042);
        beam(g,rubber,[side*.7,2.39,-6.79],[side*.26,3.4,-6.25],.046);
        box(g,red,side*1.529,2.42,-3.85,.055,2.58,1.68);
        box(g,rubber,side*1.565,2.44,-3.85,.04,2.37,1.1);
        box(g,red,side*1.592,2.44,-3.85,.036,2.3,1.01);
        box(g,glass,side*1.617,2.91,-3.85,.03,1.02,.82);
      }
      box(g,iron,0,4.13,1,1.7,.23,3.8,.08);
      for(const x of [-.51,.51]){
        beam(g,red,[x,4.16,1],[x,4.81,-.55],.072);
        beam(g,red,[x,4.81,-.55],[x,5.36,.82],.072);
      }
      box(g,dark,0,5.38,.82,2.36,.08,.26);
      batch(original);original.userData.moving=true;
    } else {
      const coachPaint=coachPaints[k-1];
      box(g,coachPaint,0,2.4,0,3.05,3.14,13.78,.26);
      box(g,coachTrim,0,2.59,0,3.08,1.72,13.46,.16);
      box(g,iron,0,3.96,0,2.65,.32,13.56,.15);
      box(g,rubber,0,2.36,-7.12,2.59,2.95,.67,.12);
      for(const side of [-1,1]){
        box(g,coachTrim,side*1.535,1.39,0,.02,.11,13.42);
        for(let j=-3;j<=3;j++){
          box(g,rubber,side*1.55,2.62,j*1.42,.062,1.29,1.35);
          box(g,warmWindows,side*1.563,2.62,j*1.42,.063,1.21,1.26,.031);
          box(g,iron,side*1.601,2.98,j*1.42,.025,.032,1.27);
        }
        for(let j=0;j<3;j++)box(g,iron,side*1.12,4.05,4-j*3.8,.16,.16,2.8);
        for(const z of [-5.86,5.86])box(g,steel,side*1.46,.85,z,.39,.07,1.47);
        for(const z of [-5.86,5.86]){
          box(g,rubber,side*1.56,2.22,z,.042,2.56,1.4);
          for(const dir of [-1,1]){
            const door=group(g,side*1.6,2.22,z+dir*.33);
            if(k===1 && side===-1 && z<0)door.userData.moving=true;
            box(door,coachPaint,0,0,0,.052,2.49,.63);
            box(door,glass,side*.034,.41,0,.04,1.12,.47);
            if(k===1 && side===-1 && z<0)doors.push({door,z:door.position.z,dir});
          }
        }
      }
    }
    g=chassis;
    runningGear(kit,g);
    for(const z of [-4.6,0,4.6]){
      const ao=mesh(g,shadePlane,shadow,0,-.056,z,false);
      ao.scale.set(5,1,8.9);
    }
    box(g,dark,0,.71,0,2.65,.49,12.5);
    box(g,iron,0,.48,0,2.4,.56,5.8,.1);
    for(const z of [-4.42,4.42]){
      box(g,iron,0,.64,z,2.24,.28,3.36);
      for(const dz of [-.95,.95]){
        const axle=group(g,0,.438,z+dz);axles.push(axle);
        for(const side of [-1,1]){
          mesh(axle,new T.CylinderGeometry(.435,.435,.185,32),steel,.76*side).rotation.z=PI/2;
          mesh(axle,new T.CylinderGeometry(.399,.399,.051,28),dark,.873*side).rotation.z=PI/2;
        }
      }
    }
    batch(g);
    if(k)christmas?.coach(g,k);
  }
  const animateEngine=buildEngines(kit,cars[0],original,coachPaints,coachTrim,christmas);
  const auto=group(scene),animateCar=driving?buildCars({...kit,shadow},auto):null;
  // Rest the car with its nose at s, rigid between its front and rear axle lines.
  function placeAuto(s,lane,length){
    const front=s,x=xAt(front,lane);
    let lo=front-length,hi=front;
    for(let i=0;i<10;i++){
      const mid=(lo+hi)*.5;
      if(Math.hypot(x-xAt(mid,lane),front-mid)>length)lo=mid;else hi=mid;
    }
    const rear=(lo+hi)*.5,angle=-Math.atan2(x-xAt(rear,lane),front-rear);
    auto.rotation.order='YXZ';auto.rotation.y=angle;auto.rotation.x=Math.atan2(yAt(front)-yAt(rear),length);
    auto.position.set(x+length/2*sin(angle),(yAt(front)+yAt(rear))*.5,-front+length/2*cos(angle));
  }
  const interior=createCab(kit,scene,camera);
  // Animals that wander onto the line. The child toots the horn to send them back to the meadow.
  const animalAt=lead+72, herds={};
  function legs(g,mat,list,hoof,spread=.34,front=.62,h=.72,r=.09){
    for(const z of [-front,front])for(const side of [-1,1]){
      const leg=group(g,side*spread,h,z);list.push(leg);
      mesh(leg,new T.CapsuleGeometry(r,h*.62,4,8),mat,0,-h*.5,0);
      oval(leg,hoof,0,-h+.04,0,r*1.15,.07,r*1.25);
    }
  }
  {
    // Black and white cow, standing across the rails.
    const cow=group(scene),body=group(cow),joints=[],white=paint(0xf7f3ea),black=paint(0x1d1b1e),pink=paint(0xf2a3a3);
    oval(body,white,0,1.25,0,.62,.55,1.05);
    for(const [x,y,z,w] of [[.45,1.42,.3,.32],[-.4,1.2,-.35,.36],[.2,1.65,-.5,.28],[-.5,1.5,.5,.25]])oval(body,black,x,y,z,w,w*.8,w);
    const head=group(body,0,1.55,-1.05);
    oval(head,white,0,0,0,.33,.34,.42);
    oval(head,pink,0,-.12,-.36,.28,.2,.16);
    for(const side of [-1,1]){
      oval(head,black,side*.16,.12,-.3,.05,.06,.04);
      oval(head,white,side*.36,.15,.05,.16,.06,.09);
      mesh(head,new T.ConeGeometry(.05,.24,8),cream,side*.18,.38,.05).rotation.z=-side*.4;
    }
    oval(body,pink,0,.72,.3,.18,.14,.18);
    const tail=group(body,0,1.5,1.02);tail.userData.moving=true;
    beam(tail,black,[0,0,0],[0,-.75,.12],.05);
    legs(body,white,joints,black,.36,.66,.82,.1);
    cow.visible=false;herds.cow={g:cow,body,head,joints,tail,sound:'moo'};
  }
  {
    // Three fluffy sheep.
    const flock=group(scene),body=group(flock),joints=[],wool=paint(0xfbf8f0,{roughness:.95}),face=paint(0x2a2426);
    const heads=[];
    [[-1.1,.25,.9],[0,-.3,1.05],[1.15,.3,.85]].forEach(([x,z,scale])=>{
      const sheep=group(body,x,0,z);sheep.scale.setScalar(scale);
      for(const [dx,dy,dz,r] of [[0,1.0,0,.55],[.25,1.15,.3,.38],[-.25,1.12,-.25,.4],[0,1.3,0,.42],[.2,1.0,-.4,.36],[-.2,1.0,.4,.38]])oval(sheep,wool,dx,dy,dz,r);
      const head=group(sheep,0,1.18,-.72);heads.push(head);
      oval(head,face,0,0,-.08,.2,.24,.28);
      for(const side of [-1,1]){
        oval(head,face,side*.24,.08,.04,.14,.05,.07);
        oval(head,cream,side*.09,.06,-.3,.04,.045,.03);
      }
      oval(head,wool,0,.2,0,.2,.12,.2);
      legs(sheep,face,joints,face,.24,.36,.62,.07);
    });
    flock.visible=false;herds.sheep={g:flock,body,heads,joints,sound:'baa'};
  }
  function placeAnimal(state,time){
    const visit=state.animal,{phase,leg,elapsed}=state;
    for(const [kind,herd] of Object.entries(herds)){
      const show=visit && visit.kind===kind && visit.leg===leg && !visit.gone;
      herd.g.visible=!!show;
      if(!show)continue;
      const s=leg*length+animalAt,away=phase==='shoo'?smooth(elapsed,.25,2.2):0;
      along(herd.g,s,away*8.5*visit.side,0);
      herd.g.rotation.y+=visit.side*PI/2;
      const walk=phase==='shoo'?elapsed*9:0;
      herd.joints.forEach((j,i)=>j.rotation.x=phase==='shoo'?sin(walk+i*PI/2)*.5:0);
      herd.body.position.y=phase==='shoo'?abs(sin(walk))*.05:0;
      const graze=phase==='shoo'?0:.35+.3*sin(time*1.7);
      if(herd.head)herd.head.rotation.x=graze;
      if(herd.heads)herd.heads.forEach((h,i)=>h.rotation.x=.3+.3*sin(time*1.5+i*2));
      if(herd.tail)herd.tail.rotation.z=sin(time*4)*.35;
    }
  }
  function hitAnimal(x,y){
    const herd=Object.values(herds).find(h=>h.g.visible);
    if(!herd)return false;
    const p=herd.g.getWorldPosition(new V());p.y+=1.1;p.project(camera);
    return Math.hypot((p.x+1)*innerWidth/2-x,(1-p.y)*innerHeight/2-y)<max(70,innerHeight*.14);
  }

  // Sea route: the reef, the glass tube and the sea life live in sea.js.
  const ocean=sea?createSea({T,scene,camera,draw,paint,flat,mesh,group,box,along,strip,onTrack,xAt,yAt,yaw,height,coastAt,localAt,
    length,names,diveLo,diveHi,seaLevel,sky,sun,sky_light,stars,water,surfaces,concrete,steel,
    weather:()=>({mood,night,times,fogBase,backgroundBase,densityBase,starsBase})}):null;
  const sand=ocean?.sand;
  if(ocean)ocean.seaMaterial(driving?road.asphalt:ballast);

  // The cab is mounted to the camera so the controls remain in reach on narrow screens.
  scene.add(camera);
  const cab=group(camera),wiper=group(cab,0,-.35,-.89);
  box(wiper,rubber,0,0,0,.015,.29,.018);
  box(wiper,dark,.14,.13,0,.53,.016,.018);
  wiper.rotation.z=-.21;
  const wheel=driving?buildDashboard(kit,camera):null;
  function setLesson({leg,n,signal,options}){
    junctions[leg].forEach(({board,lamp},index)=>{
      board.material=trackSign(options[index],index);
      lamp.material.color.set(0xff3729);
    });
    signals[leg].sign.material=lessonSign(signal);
    stations.forEach((o,i)=>o.visible=leg===i);
    chooseRiders(n);
  }
  function hitSpeaker({leg,phase},x,y){
    return tappedSpeaker(phase==='platform'?stations[leg]:speakers[leg],x,y);
  }
  function hitTrack(leg,x,y){
    const boards=junctions[leg].map(o=>o.board);
    const p=new V();
    return boards.findIndex(board=>{
      board.getWorldPosition(p).project(camera);
      const d=Math.hypot((p.x+1)*innerWidth/2-x,(1-p.y)*innerHeight/2-y);
      return d<max(26,innerHeight*.068);
    });
  }
  // Find each rear coupling on its own rail, one rigid car length behind the front.
  // Measuring down Z alone leaves gaps between coaches on curved branches.
  function placeCars(s,lane){
    let front=s;
    for(const car of cars){
      const x=xAt(front,lane);
      let lo=front-14.38,hi=front;
      for(let i=0;i<12;i++){
        const mid=(lo+hi)*.5;
        if(Math.hypot(x-xAt(mid,lane),front-mid)>14.38)lo=mid;
        else hi=mid;
      }
      const rear=(lo+hi)*.5,angle=-Math.atan2(x-xAt(rear,lane),front-rear);
      car.rotation.order='YXZ';
      car.rotation.y=angle;car.rotation.x=Math.atan2(yAt(front)-yAt(rear),14.38);
      car.position.set(x+6.97*sin(angle),(yAt(front)+yAt(rear))*.5,-front+6.97*cos(angle));
      front=rear;
    }
  }
  const look=new V(),from=new V();
  function render(state,time){
    const {s,phase,leg,n,speed,view,elapsed}=state;
    const atStation=phase==='platform'||phase==='depart',counting=phase==='count'||phase==='boarding';
    const depot=phase==='depot', fork=phase==='track'||phase==='switched';
    const herding=phase==='animal'||phase==='shoo';
    updateSections(s,fork);
    placeAnimal(state,time);
    catenary.visible=!fork&&phase!=='cinema';
    signals[leg].signal.visible=!fork;
    const lane=state.lane??0;
    const cabView=view===0&&!atStation&&!counting&&!fork&&!depot&&!herding&&!state.walking;
    const sideView=view===2&&!counting&&!atStation&&!herding&&!state.walking;
    const reefView=sideView&&sea?smooth(-yAt(s),4,13):0;
    // At speed, take in more of the reef ahead of the side window.
    const reefPace=reefView*smooth(state.speed,8,46);
    if(!driving)placeCars(s,lane);
    cars.forEach((car,k)=>{
      car.visible=!driving && k<=(state.coaches??3) && !((cabView||state.walking)&&k===0 || sideView&&k===1);
    });
    let carSpec=null;
    if(driving){
      carSpec=animateCar(state.car||0,s,time,speed,state.lights,curvature(s,lane),state.acceleration||0,state.reduced);
      placeAuto(s,lane,carSpec.length);
      auto.visible=!cabView&&!sideView;
    }else{auto.visible=false;animateEngine(state.train||0,s,time,speed,state.lights)}
    for(const axle of axles)axle.rotation.x=-s/.437;
    signals[leg].lamp.material.color.set(state.cleared?0x48ff72:0xff3926);
    if(driving)signals[leg].lamp.position.y=state.cleared?3.94:5.68;
    if(state.lane!=null)junctions[leg][lane+1].lamp.material.color.set(0x45ff78);
    const boarding=phase==='boarding';
    const doorTime=1.85+n*(state.pace||.32);
    for(const {door,z,dir} of doors)door.position.z=z+dir*.65*(boarding?smooth(elapsed,0,.42)*(1-smooth(elapsed,doorTime-.45,doorTime)):0);
    const curb=driving?-3.06:0;
    const {compact,rows,far}=placeRiders(state,time,curb,(driving?.24:.79)+yAt((leg+1)*length),-(leg+1)*length+15.49);
    const zoom=max(1,1.32/camera.aspect);
    const motion=state.reduced?0:min(speed/21,1);
    const bob=motion*(sin(s*.53)*.009+sin(time*4.8)*.012);
    buildings.forEach((o,i)=>o.visible=!(counting&&i===leg+1));
    if(depot&&driving){
      // Frame the whole vehicle between title and controls, including roof equipment.
      const {length:L,height:h}=carSpec;
      const gap=document.getElementById('selection').getBoundingClientRect().top-
        document.querySelector('#depot h2').getBoundingClientRect().bottom;
      const distance=max((h+.14*L)*innerHeight/max(80,gap)*1.4,
        (L*.86+1.8)*1.24/camera.aspect,L*.93+2.45);
      from.set(.755*distance,h*.5+.147*distance,-s+L*.5-.656*distance);
      look.set(0,h*.48,-s+L*.5);
    }else if(depot){
      const z=max(1,1.23/camera.aspect);
      from.set(9.25*z,1.37+z*.86,-s-8.05*z);
      look.set(0,.25-(z-1)*1.8,-s+4.55);
      if(camera.aspect<.92){
        from.set(9.8*z,2+z*.74,-s-7.7*z);
        look.set(0,2.27,-s+5.14);
      }
    }else if(phase==='cinema'){
      from.set(xAt(s+1),driving?1.75:3.1,-s-1);
      look.set(xAt(s+24),driving?2.6:3.65,-s-24);
    }else if(herding){
      const target=leg*length+animalAt,back=s-7;
      from.set(xAt(back)+2.6,6.4,-back);
      look.set(xAt(target),1.1,-target);
    }else if(fork){
      const d=max(0,25/camera.aspect-32);
      from.set(xAt(s),8.1+d*.48,-s+1+d);
      look.set(xAt(s),3.2,-s-26);
    }else if(counting){
      if(compact){
        const mid=-3.12-(rows-1)*1.075,scale=far;
        from.set(mid-6.4*scale,9.35*scale,-s+15.49);
        look.set(mid-.67,1.33,-s+15.49);
      }else{
        const dist=max(5.7,(n*1.04+1.28)/(camera.aspect*.99));
        from.set(-3.7-dist,2.65,-s+15.49);
        look.set(-3.7,1.12,-s+15.49);
      }
      from.x+=curb;look.x+=curb;
      if(driving){from.y-=.55;look.y-=.55}
    }else if(atStation){
      from.set(4.4*zoom,2.05+zoom*.55,-s-8.05*zoom);
      look.set((camera.aspect<1.15?-2.18:-1.38)+curb*.65,driving?1.06:1.28,-s+2.6);
    }else if(sideView&&driving){
      const a=auto.rotation.y;
      from.copy(auto.position);
      from.set(from.x+(.35+.46*reefView)*cos(a),carSpec.eye+bob,from.z-(.35+.46*reefView)*sin(a));
      const lead=7-4*reefView+4*reefPace;
      look.set(from.x+12*cos(a)-sin(a)*lead,carSpec.eye-.3+(2.68-carSpec.eye)*1.97*reefView,from.z-12*sin(a)-cos(a)*lead);
    }else if(sideView){
      const a=cars[1].rotation.y;
      from.copy(cars[1].position);
      from.set(from.x+1.45*cos(a),2.68+bob,from.z-1.45*sin(a));
      const lead=9-6*reefView+4*reefPace;
      look.set(from.x+12*cos(a)-sin(a)*lead,2.12+.37*reefView,from.z-12*sin(a)-cos(a)*lead);
    }else if(cabView&&driving){
      from.set(xAt(s+.3,lane),carSpec.eye+bob,-s-.3);
      const signalFocus=phase==='signal'||phase==='green';
      look.set(xAt(s+15,lane)-(signalFocus?1.66:0),signalFocus?2.5:carSpec.eye*.75,-s-15);
    }else if(cabView){
      from.set(xAt(s,lane),3.09+bob,-s);
      const focus=state.cleared && phase!=='green'?0:smooth(s-leg*length-lead,100,120)*(1-smooth(s-leg*length-lead,121,134));
      look.set(xAt(s+15,lane)-focus*1.4,2.28,-s-15);
    }else{
      const a=yaw(s,lane),wide=min(zoom,1.35);
      const inset=max(smooth(s,entrance-38,entrance-15)*(1-smooth(s,exit+7,exit+26)),
        sea&&s>0&&s<end?smooth(localAt(s),diveLo-45,diveLo-14)*(1-smooth(localAt(s),diveHi+14,diveHi+45)):0);
      if(driving){
        const size=carSpec.length*.5+1.18;
        const offset=min(4.15,size*1.04)-inset*.54;
        const ahead=s+size*(.98+.64*(zoom-1));
        from.set(xAt(ahead,lane)+cos(a)*offset,.96+carSpec.eye*.89+bob,-ahead-sin(a)*offset);
        look.set(auto.position.x,carSpec.height*(innerHeight<480?.46:.62),auto.position.z);
      }else{
        const ahead=s+8*wide,offset=5.8-3.34*inset;
        from.set(xAt(ahead,lane)+cos(a)*offset,2.79+wide-inset+bob,-ahead-sin(a)*offset);
        look.set(xAt(s-4*wide,lane),1.94,-s+4*wide);
      }
    }
    // Every view above is measured from the rails, so lift it to the track height at that point.
    from.y+=yAt(-from.z);look.y+=yAt(-look.z);
    cab.visible=cabView&&!driving;
    if(wheel){
      wheel.visible=cabView;
      wheel.rotation.z=T.MathUtils.clamp(curvature(s,lane)*carSpec.wheelbase*13,-2,2);
    }
    wiper.position.x=-camera.aspect*.24; wiper.position.y=-.47;
    wiper.scale.x=min(1,camera.aspect*.66);
    camera.fov=state.walking?79:depot?48:fork||herding?48:atStation?51:counting?58:sideView?69-27*reefView+13*reefPace:65;
    if(depot && (driving||camera.aspect<.92)){
      const selection=document.getElementById('selection').getBoundingClientRect();
      const header=document.querySelector('#depot h2').getBoundingClientRect();
      const mid=(header.bottom+selection.top)*.5;
      camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.5-mid,innerWidth,innerHeight);
    }else if(camera.view?.enabled)camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.position.copy(from);camera.lookAt(look);
    showMarquee(phase);
    interior.room.visible=state.walking;
    if(state.walking){
      const angle=cars[0].rotation.y;
      interior.room.rotation.order='YXZ';
      interior.room.rotation.y=angle;interior.room.rotation.x=cars[0].rotation.x;
      interior.room.position.set(xAt(s,lane)+3.64*sin(angle),1.23+yAt(s-3.64),-s+3.64*cos(angle));
      interior.render(state,time);
    }else if(phase==='move'){
      camera.rotateY(state.pan||0);
      camera.rotateX(state.tilt||0);
      const curve=yaw(s+6,lane)-yaw(s-6,lane);
      camera.rotateZ(motion*(T.MathUtils.clamp(curve*.12,-.022,.022)+sin(time*2.1)*.002));
    }
    sky.position.copy(camera.position);sky.position.y+=199;
    stars.position.set(camera.position.x,0,camera.position.z);
    snowfall(time);
    const center=xAt(s,lane);
    headlights.position.set(center,(driving?.8:1.85)+yAt(s),-s-.45);
    headlights.target.position.set(xAt(s+12,lane),.35+yAt(s+12),-s-12);
    const darkness=smooth(s,entrance-30,entrance)*(1-smooth(s,exit-4,exit+6));
    surfaces.exposure.value=1-darkness*.96;
    christmas?.twinkle(time,max(mood.glow,darkness));
    sky_light.intensity=mood.hemi*(1-darkness*.84);
    headlights.intensity=state.lights?38+170*night+342*darkness:0;
    sun.position.set(center+42,mood.elev+yAt(s),-s-36);sun.target.position.set(center,yAt(s),-s);
    if(!sea)water.visible=mountain ? s>bridgeLo-92&&s<bridgeHi+64 : s>length-105&&s<2*length+110;
    else {ocean.update(time);flakes.visible=snowing&&!tubeAt(s)}
    water.material.uniforms.time.value=time*.22;
    renderer.render(scene,camera);
  }
  function advance(s,metres,lane){
    const mid=s+metres*.5;
    return s+metres*cos(yaw(mid,lane??0))*(driving?cos(pitch(mid)):1);
  }
  const tunnelAt=entrance;
  // Release the GPU context when the other route is built.
  function dispose(){
    removeEventListener('resize',resize);
    renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }
  return {route,ride,dispose,lead,curvature,inTube:tubeAt,diveAt:sea?diveLo:null,grade:s=>yAt(s+1)-yAt(s),render,setLesson,hitPassenger,hitSpeaker,hitTrack,hitAnimal,inTunnel,advance,setWeather,tunnelAt,animalAt,
    hitControl:interior.hit};
}
