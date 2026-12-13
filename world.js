// Coordinates are in metres. The line runs towards -Z, with a level approach at each platform.
function alpineWorld(host, names, length) {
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
    const q=box(g,m,...mid,w,d,start.distanceTo(stop)); q.lookAt(stop); return q;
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
  sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:150});
  sun.shadow.normalBias=.023; sun.shadow.bias=-.00016;
  scene.add(sun,sun.target,new T.HemisphereLight(0xe4f2ff,0x97866b,1.65));

  const iron=paint(0x414b52,{metalness:.32}), dark=paint(0x172128), rubber=paint(0x0f141a),
    cream=paint(0xfff3d7), steel=paint(0xa5acac,{metalness:.24}), yellow=paint(0xffbf1d),
    concrete=paint(0xa39d92), timber=paint(0x71432d), roof=paint(0x65372a), chalk=flat(0xfff8df),
    navy=paint(0x16314c),red=paint(0xe92021,{roughness:.27,metalness:.18}),
    glass=paint(0x142532,{roughness:.16,metalness:.25});
  const reflection=panorama.clone();
  reflection.mapping=T.EquirectangularReflectionMapping;
  // Share one loaded panorama between the horizon and the glazing.
  const reflect = () => {
    if(!panorama.image) return;
    reflection.needsUpdate=true;
    for(const m of [glass,red,steel,iron]) {
      m.envMap=reflection; m.envMapIntensity=m===glass?1.8:.66; m.needsUpdate=true;
    }
  };
  if(panorama.image) reflect();
  else panorama.onUpdate=()=>{panorama.onUpdate=null;reflect()};

  // A batch per material per section allows culling the scenery behind the cab.
  function batch(root) {
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert(), types=new Map();
    root.traverse(o=>{
      if(!o.isMesh || o.geometry!==cube) return;
      if(!types.has(o.material)) types.set(o.material,[]);
      types.get(o.material).push(o);
    });
    for(const [mat,list] of types) {
      if(list.length<3) continue;
      const b=new T.InstancedMesh(cube,mat,list.length);
      list.forEach((o,i)=>{b.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));o.removeFromParent()});
      b.castShadow=b.receiveShadow=true;root.add(b);
    }
  }
  const xAt = s => {
    const local=s-length*Math.floor(s/length);
    const t=max(0,min(1,(local-34)/(length-100)));
    return sin(t*PI)**2 * (Math.floor(s/length)%2 ? -32 : 32);
  };
  const yaw = s => -Math.atan((xAt(s+.5)-xAt(s-.5)));
  function along(o,s,dx=0,y=0) {
    const a=yaw(s);
    o.position.set(xAt(s)+dx*cos(a),y,-s-dx*sin(a));o.rotation.y=a;return o;
  }
  const lake = (s,x) => smooth(s,300,400)*(1-smooth(s,534,612))*smooth(x,-52,-2);
  const bridge = s=>smooth(s,394,425)*(1-smooth(s,505,535));
  const height=(s,x)=>{
    const d=abs(x), roll=sin(.079*s+x*.17)*.42+sin(.22*s-x*.23)*.24;
    const hills=pow(max(d-12,0),.82)*(.39+.22*cos(s*.038+x*.067)+.2*sin(x*.03+s*.013));
    const shore=max(lake(s,x)*smooth(d,4,18),bridge(s)*lake(s,x));
    return -.36+smooth(d,3,12)*roll+hills*(1-shore)-shore*12;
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
  const grass=texture('meadow'); grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.anisotropy=8;
  const ground=paint(0xc6b78b,{map:grass});
  const gravel=draw(512,512,(c,w,h)=>{
    c.fillStyle='#534b44'; c.fillRect(0,0,w,h);
    for(let i=0;i<14500;i++){
      const l=27+rand()*42;
      c.fillStyle='hsl(27,10%,'+l+'%)';
      c.fillRect(rand()*w,rand()*h,rand()*8+2,rand()*7+2);
    }
  });
  gravel.wrapS=gravel.wrapT=T.RepeatWrapping;gravel.anisotropy=8;
  const ballast=paint(0xffffff,{map:gravel}),ties=paint(0x574335);
  const pine=flat(0xffffff,{map:texture('spruce'),alphaTest:.48,side:T.DoubleSide});
  const treePlane=new T.PlaneGeometry(1,1);treePlane.translate(0,.5,0);
  const treeTemp=new T.Object3D();
  const onTrack=(s,[x,y])=>[xAt(s)+x*cos(yaw(s)),y,-s-x*sin(yaw(s)),x/3,s/3];
  const entrance=length*2+48,exit=length*2+116;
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
    const y=(9.2+rise*(9+3*sin(s*.2+x*.07)))*(1-smooth(abs(x),6,31))-.5;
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
        const h=row?9*(1-smooth(d,6,31)):-1;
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
  const water=mesh(scene,new T.PlaneGeometry(360,370,100,110),paint(0x299ab0,{roughness:.32,flatShading:true}),60,-6,-454,false);
  water.rotation.x=-PI/2;
  const wp=water.geometry.attributes.position;
  for(let i=0;i<wp.count;i++)wp.setZ(i,rand()*.32);
  water.geometry.computeVertexNormals();
  for(let lo=-162;lo<end+180;lo+=54){
    const chunk=group(scene),hi=lo+54;
    strip(chunk,ground,lo,hi,2,[-340,-190,-140,-100,-75,-58,-44,-34,-27,-21,-16,-12,-9,-7,-5,-3,0,3,5,7,9,12,16,21,27,34,44,58,75,100,140,190,340],
      (s,x)=>[xAt(s)+x,height(s,x),-s,x/7,s/7]);
    strip(chunk,ballast,lo,hi,1,[[-2.35,-.4],[-1.46,-.19],[1.46,-.19],[2.35,-.4]],onTrack);
    for(const x of [-.75,.75]){
      strip(chunk,steel,lo,hi,1,[[x-.055,0],[x+.055,0]],onTrack);
      strip(chunk,iron,lo,hi,1,[[x-.041,-.14],[x-.041,-.01],[x+.041,-.01],[x+.041,-.14]],onTrack);
    }
    for(let s=lo;s<hi;s+=.666666666667){
      const tie=along(group(chunk),s);
      box(tie,ties,0,-.14,0,2.65,.13,.24);
      for(const a of [-.75,.75])box(tie,iron,a,-.066,0,.35,.035,.2);
    }
    const trees=[];
    for(let i=0;i<167;i++){
      const s=lo+rand()*54,x=(i%2?1:-1)*(6+pow(rand(),1.55)*144);
      const y=height(s,x);
      if(y<-3 || x>0 && x<11 || abs(x)<19 && names.some((_,j)=>abs(s-j*length+18)<48))continue;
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
    forest.castShadow=true;chunk.add(forest);
    for(let s=lo+13;s<hi;s+=27){
      // Keep poles clear of the view from the station platform.
      const offset=names.findIndex((_,i)=>Math.abs(s-length*i-6)<8);
      const pole=along(group(chunk),offset<0?s:offset*length+14);
      box(pole,concrete,3.45,0,0,.55,.86,.55);
      box(pole,iron,3.45,3.2,0,.16,6.5,.18);
      box(pole,iron,1.63,6.05,0,4,.09,.12);
      beam(pole,iron,[3.45,5,0],[1.6,6.05,0],.085);
      for(let k=0;k<4;k++)box(pole,rubber,.15,5.92-k*.1,0,.21,.06,.21);
      for(const y of [5.42,6.08]){
        for(let j=0;j<3;j++){
          const a=s+j*9,b=a+9;
          beam(chunk,dark,[xAt(a),y,-a],[xAt(b),y,-b],.028);
        }
      }
    }
    if(hi>382 && lo<544){
      for(let s=lo;s<hi;s+=2){
        const deck=along(group(chunk),s);
        box(deck,concrete,0,-.78,0,6.25,.94,2.3);
        if(!(s%18))box(deck,concrete,0,-5.6,0,4,10,2);
        for(const side of [-3,3]){
          box(deck,iron,side,.26,0,.09,1.22,.09);
          for(const y of [.33,.84])box(deck,steel,side,y,0,.065,.07,2.15);
        }
      }
    }
    batch(chunk);
  }
  function label(text,w,h,bg='#123351',fg='#ffffff'){
    const map=draw(Math.round(192*w/h),192,(ctx,W,H)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
      ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(7,7,W-14,H-14);
      ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='900 138px Arial'; ctx.fillText(text,W/2,H*.54,W*.9);
    });
    return flat(0xffffff,{map});
  }
  const numberSigns=Array.from({length:9},(_,i)=>label(i+1,1,1,'#ffcc31','#11283b'));
  const stations=[],signals=[],buildings=[];
  function house(g,x,y,z,scale){
    const home=group(g,x,y,z);home.scale.setScalar(scale);
    box(home,cream,0,2.5,0,8,5,6);
    box(home,timber,0,4.6,0,8.08,1.6,6.1);
    for(const side of [-1,1]){
      box(home,roof,side*2.32,5.9,0,5.35,.31,7.8).rotation.z=-side*.39;
      for(const a of [-2,0,2]){
        for(const h of [1.65,3.89]){
          box(home,timber,a,h,side*3.1,1.28,1.65,.17);
          box(home,glass,a,h,side*3.2,1,1.36,.1);
          box(home,cream,a,h,side*3.27,.07,1.36,.05);
          box(home,cream,a,h,side*3.27,1,.07,.05);
        }
      }
    }
    box(home,concrete,1.9,6,1,.8,2.9,.8);
  }
  names.forEach((name,i)=>{
    const g=group(scene,0,0,-length*i);
    box(g,concrete,-5.3,.22,24,6.9,1.1,64);
    box(g,yellow,-2.18,.783,24,.15,.022,64);
    box(g,cream,-1.91,.79,24,.12,.025,64);
    for(let k=-8;k<56;k+=2)box(g,iron,-5.35,.777,k,6.9,.01,.014);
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
    const text=label(name,5,1);
    for(const k of [-1,12,28,44]){
      box(shelter,navy,-5.11,3.73,k,5.6,1.16,.16);
      for(const dir of [-1,1]){
        const plate=mesh(shelter,new T.PlaneGeometry(5.42,1.04),text,-5.11,3.73,k+dir*.09,false);
        plate.rotation.y=dir>0?0:PI;
      }
      for(const x of [-3,-7])box(shelter,iron,x,4.6,k,.046,.94,.055);
    }
    const number=mesh(g,new T.PlaneGeometry(1.58,1.58),numberSigns[0],-3.6,2.28,-1.18);
    number.rotation.y=PI-.22;
    box(g,dark,-3.6,1.16,-1,.09,1.2,.09);
    stations.push(number);
    batch(shelter);batch(g);
    if(i===names.length-1)return;
    const signal=along(group(scene),length*i+length*.5+14);
    for(const x of [-3,3]){
      box(signal,iron,x,3.4,0,.23,7.4,.23);
      box(signal,concrete,x,.1,0,.65,.95,.65);
      for(let y=1;y<3;y+=.6)box(signal,cream,x,y,0,.25,.3,.25);
    }
    box(signal,iron,0,6.44,0,6.15,.3,.3);
    box(signal,navy,-2.65,3.95,.2,2.2,3.35,.35,.13);
    const sign=mesh(signal,new T.PlaneGeometry(2,2),numberSigns[0],-2.65,4.44,.4);
    const lamp=oval(signal,flat(0xff3322),-2.65,2.91,.4,.39,.39,.12);
    signals.push({sign,lamp});
    batch(signal);
  });
  for(let k=0;k<22;k++){
    const s=rand()*end,x=(k%2?1:-1)*(20+rand()*35);
    if(height(s,x)<0 || (s>entrance-20 && s<exit+20))continue;
    const village=group(scene,xAt(s)+x,height(s,x)-1.5,-s);
    village.rotation.y=rand()*PI;house(village,0,0,0,1+rand()*.9);batch(village);
  }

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
  for(let k=0;k<4;k++){
    const g=group(scene); cars.push(g);
    if(!k){
      shell(g,red,[[.57,1.23,6.64],[.78,1.43,6.97],[1.08,1.52,7.1],[1.92,1.55,6.97],[2.14,1.53,6.87]]);
      shell(g,glass,[[2.14,1.53,6.87],[2.48,1.52,6.72],[3.64,1.44,6.06],[3.84,1.33,5.8]]);
      shell(g,iron,[[3.84,1.33,5.8],[4,1.14,5.56],[4.08,.85,5.25],[4.1,0,5.1]]);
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
        for(let j=0;j<6;j++)box(g,iron,side*1.54,2.9,-2+j*1.35,.06,1.57,.09);
      }
      box(g,iron,0,4.13,1,1.7,.23,3.8,.08);
      for(const x of [-.51,.51]){
        beam(g,red,[x,4.16,1],[x,4.81,-.55],.072);
        beam(g,red,[x,4.81,-.55],[x,5.36,.82],.072);
      }
      box(g,dark,0,5.38,.82,2.36,.08,.26);
    } else {
      box(g,red,0,2.4,0,3.05,3.14,13.78,.26);
      box(g,cream,0,2.59,0,3.08,1.72,13.46,.16);
      box(g,iron,0,3.96,0,2.65,.32,13.56,.15);
      box(g,rubber,0,2.36,-7.12,2.59,2.95,.67,.12);
      for(const side of [-1,1]){
        box(g,cream,side*1.535,1.39,0,.02,.11,13.42);
        for(let j=-3;j<=3;j++)box(g,glass,side*1.55,2.62,j*1.42,.08,1.22,1.26,.04);
        for(const z of [-5.86,5.86]){
          box(g,rubber,side*1.56,2.22,z,.042,2.56,1.4);
          for(const dir of [-1,1]){
            const door=group(g,side*1.6,2.22,z+dir*.33);
            box(door,red,0,0,0,.052,2.49,.63);
            box(door,glass,side*.034,.41,0,.04,1.12,.47);
            if(k===1 && side===-1 && z<0)doors.push({door,z:door.position.z,dir});
          }
        }
      }
    }
    box(g,dark,0,.71,0,2.65,.49,12.5);
    box(g,iron,0,.48,0,2.4,.56,5.8,.1);
    for(const z of [-4.42,4.42]){
      box(g,iron,0,.64,z,2.24,.28,3.36);
      for(const dz of [-.95,.95]){
        const axle=group(g,0,.438,z+dz);axles.push(axle);
        for(const side of [-1,1]){
          mesh(axle,new T.CylinderGeometry(.435,.435,.2,24),rubber,.76*side).rotation.z=PI/2;
          oval(g,steel,1.13*side,.44,z+dz,.085,.175,.175);
        }
      }
    }
    batch(g);
  }
  const people=[];
  const badges=numberSigns.map(m=>new T.SpriteMaterial({map:m.map,depthTest:false,fog:false}));
  const fill=new T.DirectionalLight(0xfff6ee,.85);
  fill.position.set(-3,3,2);scene.add(fill);
  const faces=[0x7c4128,0xe0a677,0xffd2ad,0xb26b45].map(x=>paint(x));
  const clothes=[0xfaaa13,0x2e80bf,0xe54743,0x5c9c48,0x914980,0x23a892,0xee7738,0x6145bb,0x45adca];
  for(let i=0;i<9;i++){
    const person=group(scene),body=group(person),skin=faces[(i+1)%faces.length],coat=paint(clothes[i]);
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
    const badge=new T.Sprite(badges[0]);person.add(badge);
    badge.position.y=2.18;badge.renderOrder=5;
    people.push({person,body,joints,badge});
  }

  // The cab is mounted to the camera so the controls remain in reach on narrow screens.
  scene.add(camera);
  const cab=group(camera),wiper=group(cab,0,-.35,-.89);
  box(wiper,rubber,0,0,0,.015,.29,.018);
  box(wiper,dark,.14,.13,0,.53,.016,.018);
  wiper.rotation.z=-.21;
  const ray=new T.Raycaster();
  function hitPassenger(x,y) {
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);
    const hits=ray.intersectObjects(people.filter(p=>p.person.visible).map(p=>p.person));
    if(hits.length){
      let node=hits[0].object;
      while(node.parent!==scene)node=node.parent;
      return people.findIndex(p=>p.person===node);
    }
    // Give small fingers some tolerance around each passenger.
    let closest=-1,dist=32;
    people.forEach(({person},i)=>{
      if(!person.visible)return;
      const q=person.position.clone();q.y+=1;q.project(camera);
      const d=Math.hypot((q.x+1)*innerWidth/2-x,(1-q.y)*innerHeight/2-y);
      if(d<dist){closest=i;dist=d}
    });
    return closest;
  }
  function setNumber(leg,n,signal){
    stations[leg].material=numberSigns[n-1];
    signals[leg].sign.material=numberSigns[signal-1];
    stations.forEach((o,i)=>o.visible=leg===i);
  }
  const look=new V(),from=new V();
  function render(state,time){
    const {s,phase,leg,n,speed,view,elapsed,marked}=state;
    const atStation=phase==='platform'||phase==='depart',counting=phase==='count'||phase==='boarding';
    const cabView=view===0&&!atStation&&!counting;
    const sideView=view===2&&!counting&&!atStation;
    cars.forEach((car,k)=>{
      along(car,s-6.97-14.38*k);
      car.visible=!(cabView&&k===0 || sideView&&k===1);
    });
    for(const axle of axles)axle.rotation.x=-s/.437;
    signals[leg].lamp.material.color.set(state.cleared?0x48ff72:0xff3926);
    const boarding=phase==='boarding';
    const doorTime=1.85+n*.32;
    for(const {door,z,dir} of doors)door.position.z=z+dir*.65*(boarding?smooth(elapsed,0,.42)*(1-smooth(elapsed,doorTime-.45,doorTime)):0);
    const compact=camera.aspect<.95 && n>3;
    const cols=compact?Math.ceil(n/Math.ceil(n/3)):n;
    const rows=Math.ceil(n/cols);
    fill.visible=counting;
    const order=[...marked];
    people.forEach(({person,body,joints,badge},i)=>{
      const t=boarding?smooth(elapsed,.32+i*.32,1.27+i*.32):0;
      person.visible=i<n && t<1 && (counting || s>(leg+1)*length-105);
      if(!person.visible)return;
      const row=Math.floor(i/cols);
      const column=i%cols-(min(cols,n-row*cols)-1)/2;
      const offset=column*(compact?1.26:1.03);
      const startX=compact?-3.12-row*2.15:-3.7;
      person.position.set(startX+(-1.42-startX)*t,.79+.15*t,-(leg+1)*length+15.49+offset*(1-t));
      person.rotation.y=boarding ? PI/2+Math.atan(offset*.35) : -PI/2;
      badge.visible=!boarding && marked.has(i);
      if(badge.visible){
        badge.material=badges[order.indexOf(i)];
        badge.scale.setScalar(compact ? .46 : .43);
      }
      body.position.y=.012*sin(time*2+i)+.045*abs(sin(5*PI*t));
      joints.forEach((leg,j)=>leg.rotation.x=sin(t*PI*6+j*PI)*.55);
    });
    const zoom=max(1,1.32/camera.aspect);
    const bob=state.reduced?0:sin(time*13)*.009*speed/17;
    buildings.forEach((o,i)=>o.visible=!(counting&&i===leg+1));
    if(counting){
      if(compact){
        const mid=-3.12-(rows-1)*1.075,scale=max(1,.46/camera.aspect);
        from.set(mid-6.4*scale,9.35*scale,-s+15.49);
        look.set(mid-.67,1.33,-s+15.49);
      }else{
        const dist=max(5.7,(n*1.04+1.28)/(camera.aspect*.99));
        from.set(-3.7-dist,2.65,-s+15.49);
        look.set(-3.7,1.12,-s+15.49);
      }
    }else if(atStation){
      from.set(4.4*zoom,2.05+zoom*.55,-s-8.05*zoom);
      look.set(camera.aspect<1.15?-2.18:-1.38,1.28,-s+2.6);
    }else if(sideView){
      const q=s-21,a=yaw(q);
      from.set(xAt(q)+1.45*cos(a),2.68+bob,-q-1.45*sin(a));
      look.set(from.x+12*cos(a)-sin(a)*9,2.12,from.z-12*sin(a)-cos(a)*9);
    }else if(cabView){
      from.set(xAt(s),3.09+bob,-s);
      const focus=state.cleared && phase!=='green'?0:smooth(s-leg*length,126,150)*(1-smooth(s-leg*length,151,162));
      look.set(xAt(s+15)-focus*1.4,2.28,-s-15);
    }else{
      const a=yaw(s), wide=min(zoom,1.35);
      const inset=smooth(s,entrance-38,entrance-15)*(1-smooth(s,exit+7,exit+26));
      const ahead=s+8*wide, offset=5.8-3.34*inset;
      from.set(xAt(ahead)+cos(a)*offset,3.6+wide-inset,-ahead-sin(a)*offset);
      look.set(xAt(s-4),1.94,-s+4);
    }
    cab.visible=cabView;
    wiper.position.x=-camera.aspect*.24; wiper.position.y=-.47;
    wiper.scale.x=min(1,camera.aspect*.66);
    camera.fov=atStation?51:counting?58:sideView?69:65;
    camera.updateProjectionMatrix();
    camera.position.copy(from);camera.lookAt(look);
    if(phase==='move'){
      camera.rotateY(state.pan||0);
      camera.rotateX(state.tilt||0);
    }
    sky.position.copy(from);sky.position.y+=245;
    const center=xAt(s);
    headlights.position.set(center,1.85,-s-.45);
    headlights.target.position.set(xAt(s+12),.35,-s-12);
    headlights.intensity=380*smooth(s,entrance-30,entrance)*(1-smooth(s,exit-4,exit+6));
    sun.position.set(center+42,55,-s-36);sun.target.position.set(center,0,-s);
    renderer.render(scene,camera);
  }
  return {render,setNumber,hitPassenger,inTunnel};
}
