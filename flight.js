// Scenic flights share the lesson items, passengers and weather with the railway.
const aircraft=[
  {name:'Alpine Air',type:'Airliner',color:0xe6232b,speed:850,span:11.8},
  {name:'Valley Hopper',type:'Twin prop',color:0xf79d12,speed:540,span:10.2,prop:true},
  {name:'Silver Swift',type:'Sky jet',color:0x1263cc,speed:960,span:9.3,rear:true}
];
const flightTypes={
  flight:{slot:'plane',fleet:aircraft,build:buildPlane},
  broom:{slot:'broom',fleet:broomRiders,build:buildBroom},
  sleigh:{slot:'sleigh',fleet:sleighs,build:buildSleigh}
};
// Distances in metres from the departure gate. Anchor the approach to the
// destination so changing cruise length never moves touchdown off the runway.
const flightLength=9000;
const flightStops={takeoff:117,climb:470,signal:flightLength/2,approach:flightLength-2000,track:flightLength-515,touchdown:flightLength-140};
function flightHeight(d,route,ride='flight',approachHeight=null){
  const smooth=RailKit.THREE.MathUtils.smoothstep;
  const mountain=route==='mountain';
  const approach=ride==='flight'?(mountain?115:84):(mountain?65:42);
  const climb=smooth(d,flightStops.takeoff,flightStops.climb)*(1-smooth(d,flightLength-585,flightStops.touchdown));
  const cruise=smooth(d,flightStops.climb,1800)*(1-smooth(d,flightStops.approach,flightLength-585));
  const extra=ride==='flight'?(mountain?110:75):27+16*Math.sin(d*.006);
  return approach*climb+(approachHeight===null?extra:approachHeight-approach)*cruise;
}

// Keep the standard takeoff. Limit a manual climb or descent by distance flown,
// then start the automatic approach from the height the player actually reached.
function advanceAltitude(state,route,ride,d,next,dt){
  const {climb,approach}=flightStops;
  const {altitude,altitudeTarget}=state;
  const ds=next-d;
  if(ds<=0)return;
  const normal=flightHeight(next,route,ride);
  let height=normal;
  if(next>=approach){
    if(d<approach&&(altitudeTarget!==null||Math.abs(altitude-flightHeight(d,route,ride))>.1)){
      state.approachHeight=altitude;
    }
    height=flightHeight(next,route,ride,state.approachHeight);
  }else if(next>climb){
    const auto=altitudeTarget===null;
    const start=altitude+(auto?normal-flightHeight(d,route,ride):0);
    const error=(altitudeTarget??normal)-start;
    const change=error*(1-Math.exp(-ds/68));
    height=start+Math.max(-ds*.32,Math.min(ds*.32,change));
  }
  const slope=(height-altitude)/ds;
  state.flightSlope+=(slope-state.flightSlope)*(1-Math.exp(-dt*6));
  state.altitude=height;
}

function buildPlane(kit,spec){
  const {T,scene,group,mesh,box,oval,beam,paint,flat,enamel,draw,glass,steel,iron,dark,rubber,chalk,batch}=kit;
  const {PI,cos,sin}=Math;
  const plane=group(scene),gear=group(plane),fans=[],door=group(plane);
  door.userData.moving=true;
  gear.userData.moving=true;
  const white=enamel(paint(0xf5f8ff,{roughness:.3,metalness:.11}),.16);
  const colour=enamel(paint(spec.color,{roughness:.26,metalness:.15}),.16);
  const {prop,rear,span}=spec,wingY=prop?3.61:1.93;
  const light=flat(0xfff5ce);
  const chrome=enamel(paint(0xbfc9d3,{metalness:.65,roughness:.24}),.28);
  // Cross sections taper from the radome to the tail cone. Each panel follows
  // the curved hull, including the flight deck windows and lower paint bands.
  const rings=[[-10,.035,2.25],[-9.78,.49,2.29],[-9.25,.82,2.36],[-9,.939,2.39],[-8.1,1.22,2.54],
    [-7.39,1.326,2.61],[-6.4,1.36,2.62],[4.5,1.36,2.62],[5.7,1.29,2.65],[7.35,1,2.8],[9.83,.32,3.2],[10.32,.05,3.23]];
  const point=([z,r,y],a)=>[sin(a)*r,y+cos(a)*r,z];
  const panels=[[],[],[],[]];
  for(let i=1;i<rings.length;i++)for(let j=-40;j<40;j++){
    const a=j*PI/40,b=(j+1)*PI/40,k=Math.abs(j+.5);
    const wind=(i===4&&k<13||i===5&&k>=10&&k<18)&&k>1&&k!==7.5;
    const face=panels[wind?2:k>=26?1:k>=24&&k<25?3:0];
    const p=point(rings[i-1],a),q=point(rings[i-1],b),r=point(rings[i],b),t=point(rings[i],a);
    face.push(...p,...r,...q,...p,...t,...r);
  }
  // Smooth normals follow each circular section and the changing radius.
  const hull=[white,colour,glass,iron];
  panels.forEach((vertices,k)=>{
    const geo=new T.BufferGeometry(),normals=[];
    for(let i=0;i<vertices.length;i+=3){
      const [x,y,z]=vertices.slice(i,i+3),j=rings.findIndex(r=>r[0]===z);
      const a=rings[Math.max(0,j-1)],b=rings[Math.min(j+1,rings.length-1)],h=(y-rings[j][2])/rings[j][1];
      normals.push(...new T.Vector3(x/rings[j][1],h,-(b[1]-a[1]+h*(b[2]-a[2]))/(b[0]-a[0])).normalize());
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    mesh(plane,geo,hull[k]);
  });
  // Loft tapered airfoils. Front and trailing edges have different sweep.
  function foil(rows,mat){
    const pts=[],idx=[];
    for(const [i,[x,y,z,chord,h]] of rows.entries()){
      for(const [u,v] of [[0,0],[.08,.72],[.31,1],[.71,.52],[1,0],[.3,-.52],[.08,-.42]]){
        pts.push(x,y+h*v,z+chord*u);
      }
      if(i)for(let j=0;j<7;j++){
        const a=(i-1)*7+j,b=(i-1)*7+(j+1)%7;
        idx.push(a,b,b+7,b+7,a+7,a);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();
    mat.side=T.DoubleSide;mesh(plane,geo,mat);
  }
  const fin=new T.Shape();
  fin.moveTo(4.2,3.29);fin.lineTo(8.35,7.06);fin.lineTo(9.94,7.06);fin.lineTo(9.46,3.09);
  const tail=mesh(plane,new T.ExtrudeGeometry(fin,{depth:.15,bevelThickness:.05,bevelSize:.07,bevelSegments:2}),colour,-.075);
  tail.rotation.y=-PI/2;tail.position.x=.075;
  const wordmark=draw(768,100,c=>{
    c.fillStyle='#163962';c.font='italic 900 84px Arial';c.textAlign='center';c.fillText(spec.name.toUpperCase(),384,81,740);
  });
  const logo=paint(0xffffff,{map:wordmark,alphaTest:.4});
  function cylinder(g,mat,x,y,z,r,len){
    const m=mesh(g,new T.CylinderGeometry(r,r,len,36),mat,x,y,z);m.rotation.x=PI/2;return m;
  }
  for(const side of [-1,1]){
    const sweep=prop?-.44:rear?4.6:3.38;
    foil([[side*.86,wingY,-2,5.7,.38],[side*4,wingY+.1,prop?-1.45:-.46,3.65,.255],
      [side*span,wingY+.67,sweep,1.04,.07],[side*(span+.03),wingY+.67,sweep+.1,.9,.001]],white);
    if(!prop)foil([[side*span,wingY+.66,sweep,1.04,.07],[side*(span+.5),wingY+2,sweep+.83,.37,.02]],colour);
    const tailH=rear?6.8:3.32;
    foil([[0,tailH,6.6,3,.16],[side*4.31,tailH+.39,8.84,.89,.044]],white);
    for(const [x,y,z] of [[7.26,4.91,8.16],[8.16,4.91,9.1]]){
      beam(plane,white,[side*.144,y,x],[side*.144,y+.88,z],.052,.18);
    }
    const nav=flat(side===1?0x00fc8e:0xff3029);
    oval(plane,nav,side*span,wingY+.7,sweep+.11,.105);
    oval(plane,light,side*2.17,wingY,-1.4,.19,.086,.11);
    for(let j=0;j<(rear?10:14);j++){
      const z=-4.82+j*.682;
      oval(plane,steel,side*1.296,2.99,z,.048,.275,.204);
      oval(plane,glass,side*1.316,2.99,z,.048,.24,.176);
    }
    box(plane,iron,side*1.332,2.52,-5.85,.044,1.9,.966,.02);
    const panel=side<0?door:plane;
    box(panel,white,side*1.36,2.52,-5.85,.035,1.83,.89);
    oval(panel,glass,side*1.39,2.99,-5.85,.035,.225,.17);
    box(panel,steel,side*1.392,2.47,-6.08,.048,.044,.195);
    mesh(plane,new T.PlaneGeometry(3.97,.47),logo,side*1.375,2.39,-2.54,false).rotation.y=side*PI/2;
    const ex=side*(rear?1.95:4.08),ey=rear?3.34:prop?2.85:1.32,ez=rear?5.29:prop?-1.1:-1.01;
    const radius=rear?.61:prop?.67:.9;
    box(plane,iron,ex*.895,ey+(rear?-.39:.59),ez+.41,rear?1:.28,.8,1.8,.09);
    cylinder(plane,colour,ex,ey,ez,radius,2.55);
    cylinder(plane,iron,ex,ey,ez+1.44,radius*.79,.42);
    cylinder(plane,dark,ex,ey,ez+1.665,radius*.68,.035);
    cylinder(plane,rubber,ex,ey,ez-1.29,radius*.94,.11);
    mesh(plane,new T.TorusGeometry(radius*.931,.073,10,42),chrome,ex,ey,ez-1.31);
    const fan=group(plane,ex,ey,ez-1.365);fan.userData.moving=true;fans.push(fan);
    for(let j=0;j<(prop?3:11);j++){
      const blade=box(fan,prop?rubber:iron,0,0,0,prop?.15:.058,prop?4:radius*1.68,.046);
      blade.rotation.z=j*PI/(prop?3:11);
    }
    oval(plane,chrome,ex,ey,ez-1.43,.21,.21,prop?.55:.24);
  }
  for(const [x,z] of [[0,-6.47],[-2.28,1.53],[2.28,1.53]]){
    const h=x&&prop?3.57:1.93;
    box(gear,steel,x,h/2,z,.15,h-.32,.17);
    beam(gear,iron,[x,.61,z],[x,h-.19,z+.72],.093);
    for(const dx of [-.17,.17]){
      const tire=mesh(gear,new T.CylinderGeometry(.39,.39,.21,24),rubber,x+dx,.39,z);tire.rotation.z=PI/2;
      const hub=mesh(gear,new T.CylinderGeometry(.217,.217,.22,18),steel,x+dx,.39,z);hub.rotation.z=PI/2;
    }
  }
  batch(plane);
  plane.visible=false;
  let last=0;
  return {root:plane,update(d,time,{speed,lights,phase}){
    const dt=Math.min(.1,time-last);last=time;
    door.position.z=phase==='boarding'?.985:0;
    light.color.set(lights?0xfff9be:0x8996a2);
    const lift=T.MathUtils.smoothstep(d,139,195)*(1-T.MathUtils.smoothstep(d,flightLength-350,flightLength-210));
    gear.visible=lift<1;gear.position.y=lift*1.63;
    if(speed>0)for(const fan of fans)fan.rotation.z+=dt*(prop?9:4)+dt*speed*.6;
  }};
}

// Three grass runways end in illuminated landing circles. Passengers leave
// through a portal at the same spot where the plane would have its stairs.
function magicFields(kit,names,length,spacing,boardingArea){
  const {T,scene,group,mesh,box,paint,flat,navy,oval,batch}=kit;
  const gold=flat(0xffdb68),stone=paint(0x726780),teal=flat(0x82fff2);
  const disc=new T.CylinderGeometry(12,12,.32,64);
  const ring=new T.TorusGeometry(9.6,.082,8,80);
  for(let i=0;i<names.length;i++){
    const field=group(scene,0,0,-i*length);
    for(const lane of [-1,0,1]){
      const strip=group(field,lane*spacing);
      mesh(strip,disc,stone,0,-.16,0);
      for(const radius of [11.6,11,2.3]){
        const trim=mesh(strip,ring,gold);
        trim.rotation.x=Math.PI/2;trim.scale.setScalar(radius/9.6);
      }
      for(const side of [-1,1]){
        for(let j=-18;j<=18;j++){
          const x=side*12.5,z=j*12;
          box(strip,navy,x,.29,z,.23,1.2,.23);
          box(strip,j%3?gold:teal,x,1.12,z,.38,.52,.38);
          box(strip,navy,x,1.41,z,.45,.12,.45);
        }
      }
    }
    batch(field);
  }
  const portal=group(boardingArea,-2.6,1.12,-5.84);
  mesh(portal,new T.TorusGeometry(1.26,.074,12,48),gold);
  mesh(portal,new T.CircleGeometry(1.24,48),flat(0x8553ea,{transparent:true,opacity:.66,side:T.DoubleSide}));
  for(let i=0;i<12;i++)oval(portal,teal,1.26*Math.cos(i*Math.PI/6),1.26*Math.sin(i*Math.PI/6),0,.1);
  portal.rotation.y=-Math.PI/2;
}

function flightWorld(kit,names,length,route,ride){
  const {T,scene,camera,renderer,sky,sun,stars,water,pine,warmWindows,ground,shadow,concrete,paint,flat,draw,
    group,box,mesh,beam,oval,batch,steel,dark,rubber,cream,chalk,navy,yellow,label,lessonSign,trackSign,speakerSign,tappedSpeaker,
    chooseRiders,placeRiders,hitPassenger,rand,snowfall,setWeather,dispose,showMarquee}=kit;
  const {PI,sin,cos,min,max,abs}=Math, smooth=T.MathUtils.smoothstep,V=T.Vector3;
  const mountain=route==='mountain',end=length*(names.length-1),spacing=46;
  const magic=ride!=='flight',sleigh=ride==='sleigh';
  const {slot,fleet:specs,build}=flightTypes[ride];
  const fleet=specs.map(spec=>build(kit,spec));
  // Fade the upper edge of the panorama into the open sky on steep climbs.
  sky.material.onBeforeCompile=shader=>{
    shader.uniforms.zenith={value:scene.background};
    shader.fragmentShader='uniform vec3 zenith;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,zenith,smoothstep(.86,.999,vMapUv.y));');
  };
  const lamp=flat(0xffefaf),orange=paint(0xe8491c);
  const light=new T.SpotLight(0xffefcc,0,80,.61,.6,1.45);scene.add(light,light.target);
  const riderLight=magic?new T.PointLight(0xffe3c4,0,6):null;
  if(riderLight)scene.add(riderLight);
  const boardingArea=group(scene);
  if(magic)magicFields(kit,names,length,spacing,boardingArea);
  else buildAirports();
  function buildAirports(){
    const stairs=group(boardingArea);
    for(let i=0;i<8;i++)box(stairs,steel,-3.61+i*.281,.14+i*.199,-5.84,.288,.111,1.12);
    for(const dz of [-.57,.57]){
      beam(stairs,navy,[-3.74,.063,-5.84+dz],[-1.46,1.5,-5.84+dz],.081);
      beam(stairs,steel,[-3.74,.92,-5.84+dz],[-1.46,2.39,-5.84+dz],.052);
      for(let j=0;j<3;j++)box(stairs,steel,-3.74+j*1.14,.49+j*.735,-5.84+dz,.052,.88,.052);
    }
    batch(stairs);
    const asphalt=draw(512,512,(ctx,w,h)=>{
      ctx.fillStyle='#464c51';ctx.fillRect(0,0,w,h);
      for(let j=0;j<52000;j++){
        ctx.fillStyle=j%2?'#060a1021':'#ffffff1b';ctx.fillRect(rand()*w,rand()*h,2,2);
      }
      ctx.fillStyle='#131d263d';ctx.fillRect(0,0,2,h);ctx.fillRect(0,0,w,2);
    });
    asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.set(3,37);asphalt.anisotropy=8;
    const pavement=paint(0xffffff,{map:asphalt}),line=paint(0xf9f9ed);
    const green=flat(0x47ffb8);
    const apronMap=asphalt.clone();apronMap.repeat.set(18,11);
    const apron=paint(0xbac3c9,{map:apronMap});
    const airports=group(scene);
    // Parallel landing strips connect to a midfield terminal and control tower.
    names.forEach((name,i)=>{
      const terminal=group(airports,0,0,-i*length);
      for(const side of [-1,0,1]){
        const strip=group(terminal,side*spacing);
        mesh(strip,new T.PlaneGeometry(31,464),pavement,0,-.012,8,false).rotation.x=-PI/2;
        for(let z=-207;z<240;z+=15){
          box(strip,line,0,0,z,.44,.018,7);
          for(const x of [-15.5,15.5]){
            box(strip,dark,x,.14,z,.22,.3,.25);
            box(strip,lamp,x,.35,z,.28,.17,.28);
          }
        }
        for(const dir of [-1,1]){
          box(strip,line,14.31*dir,.001,8,.25,.015,462);
          for(let j=0;j<6;j++)box(strip,line,dir*(2.4+j*2.07),.008,223,1.21,.02,22);
          for(let j=1;j<=6;j++)box(strip,green,dir*j*2.44,.15,238,.39,.29,.38);
          for(let k=0;k<4;k++)box(strip,line,dir*7,.009,105+k*24,2.51,.018,13);
        }
      }
      mesh(terminal,new T.PlaneGeometry(179,107),apron,-4,-.062,0,false).rotation.x=-PI/2;
      for(const side of [-1,1]){
        box(terminal,yellow,0,-.043,side*41,165,.018,.18);
        for(let j=-3;j<=3;j++){
          box(terminal,line,j*23,-.04,side*35,.14,.016,9.2);
          box(terminal,line,j*23,-.04,side*30.5,6.8,.016,.14);
        }
      }
      box(terminal,cream,-93,4.7,0,21,9.6,109);
      box(terminal,warmWindows,-82.3,5.1,0,.53,8.1,108);
      for(let j=-54;j<=54;j+=3)box(terminal,steel,-81.94,5.1,j,.21,8.4,.1);
      box(terminal,navy,-88,9.66,0,23,.54,111);
      for(let j=-42;j<50;j+=21){
        box(terminal,steel,-74,3.91,j,16,3.18,4.3);
        box(terminal,navy,-66,3.88,j,2,3.64,4.86);
        box(terminal,concrete,-69,1.16,j,1,2.4,1);
      }
      for(const dir of [-1,1]){
        const x=dir*82,z=dir*81;
        box(terminal,cream,x,12,z,6.6,24,6.6);
        box(terminal,navy,x,24,z,13,.8,13);
        box(terminal,warmWindows,x,26.2,z,11.8,4.1,11.8);
        box(terminal,cream,x,28.49,z,13,.7,13);
        box(terminal,steel,x,32,z,.2,7,.2);box(terminal,orange,x,35.5,z,.55,.5,.55);
        for(const dx of [-5.94,0,5.94])for(const dz of [-5.94,5.94])box(terminal,steel,x+dx,26.2,z+dz,.24,4,.2);
      }
      const sign=mesh(terminal,new T.PlaneGeometry(28,5),label(name,5.6,1),-81.8,11.3,0,false);
      sign.rotation.y=PI/2;
      batch(terminal);
    });
  }
  // Contoured valley floor and forest belts leave a clear approach to each airport.
  const terrain=(x,s)=>{
    const d=abs(s-length*Math.round(s/length));
    const ridge=1+.48*sin(.004*s+.005*x)+.23*sin(.011*s-.009*x);
    const hills=smooth(abs(x),105,335)*(mountain?170:86)*(ridge+.24*sin(.029*s+.036*x)+.12*sin(.06*s-.051*x));
    return -.28+hills+smooth(d,245,400)*(sin(s*.039)*3+sin(x*.057)*2-14);
  };
  // Only draw nearby terrain, woods and villages, including in lake reflections.
  const sections=[];
  for(let base=-600;base<end+600;base+=300){
    const section=group(scene);
    sections.push({section,center:base+150});
    const geo=new T.PlaneGeometry(1650,300,160,40).rotateX(-PI/2);
    const pos=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),s=base+150-pos.getZ(i);
      pos.setY(i,terrain(x,s));pos.setZ(i,-s);uv.setXY(i,x/10,s/10);
    }
    geo.computeVertexNormals();mesh(section,geo,ground,0,0,0,false);
    const spruce=new T.PlaneGeometry(1,1).translate(0,.5,0),obj=new T.Object3D();
    const woods=new T.InstancedMesh(spruce,pine,1800);
    let count=0;
    for(let j=0;j<900;j++){
      const s=base+300*rand(),x=(rand()-.5)*760,y=terrain(x,s);
      if(abs(x)<(abs(s-length*Math.round(s/length))<290?114:13)|| (base>=length&&base<length*2&&y<-6))continue;
      const h=7+rand()*19;
      obj.position.set(x,y-1.4,-s);obj.scale.set(h*.6,h,1);
      for(let k=0;k<2;k++){
        obj.rotation.y=.28+PI*k/2;obj.updateMatrix();woods.setMatrixAt(count,obj.matrix);
        woods.setColorAt(count++,new T.Color().setScalar(.58+rand()*.55));
      }
    }
    woods.count=count;section.add(woods);
    const village=group(section);
    for(let j=0;j<28;j++){
      const x=(j%2?1:-1)*(115+rand()*56),s=base+300*rand(),y=terrain(x,s);
      if(y<-6&&base>=length&&base<length*2)continue;
      box(village,cream,x,y+1,-s,8,8,6);
      for(const side of [-1,1]){
        for(const dx of [-2.4,0,2.4])box(village,warmWindows,x+dx,y+3,-s+side*3.04,1.23,1.66,.1);
        for(const dz of [-1.5,1.5])box(village,warmWindows,x+side*4.04,y+3,-s+dz,.1,1.66,1.2);
      }
      for(const side of [-1,1])box(village,orange,x+side*2,y+5.61,-s,4.76,.3,7.2).rotation.z=-side*.39;
    }
    batch(village);
  }
  water.position.set(0,-6,-length*1.5);scene.add(water);
  const contact=mesh(scene,new T.PlaneGeometry(24,24),shadow,0,.027,0,false);contact.rotation.x=-PI/2;
  const gate=group(scene),tower=group(scene);
  if(magic){contact.scale.set(sleigh?.23:.14,.23,1);gate.scale.setScalar(sleigh?.51:.38)}
  box(gate,navy,0,3,0,4.52,4.52,.21);
  box(gate,steel,0,1,0,.24,2,.25);
  const gateBoard=mesh(gate,new T.PlaneGeometry(4.17,4.17),speakerSign,0,3,.15,false);
  const airportLabels=names.map(name=>label(name,5,1));
  const gateName=mesh(gate,new T.PlaneGeometry(6.48,1.32),airportLabels[0],0,6,0,false);
  const beacon=mesh(tower,new T.PlaneGeometry(12,12),lessonSign(1),0,11,1,false);
  mesh(tower,new T.TorusGeometry(16,.215,8,64),lamp,0,-1,0,false);
  const approaches=group(scene);
  const runwaySpeaker=mesh(approaches,new T.PlaneGeometry(19,19),speakerSign,0,25,0,false);
  const boards=[-1,0,1].map((side,i)=>{
    const g=group(approaches,side*spacing,0,0);
    const board=mesh(g,new T.PlaneGeometry(24,24),trackSign(i+1,i),0,0,0,false);
    for(let j=0;j<2;j++)beam(g,chalk,[0,-21,0],[(j?1:-1)*5,-16,0],1.3);
    return board;
  });
  function setLesson({leg,n,signal,options}){
    gateName.material=airportLabels[leg];
    beacon.material=lessonSign(signal);
    boards.forEach((board,i)=>board.material=trackSign(options[i],i));
    chooseRiders(n);
  }
  function hitSpeaker({phase},x,y){
    return tappedSpeaker(phase==='platform'?gateBoard:runwaySpeaker,x,y);
  }
  function hitTrack(leg,x,y){
    const ray=new T.Raycaster();
    ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera);
    return boards.indexOf(ray.intersectObjects(boards,false)[0]?.object);
  }
  // Mount the flight deck to the pilot's view. The attitude display moves
  // with pitch and bank, independent of looking around with a drag.
  scene.add(camera);
  const flightDeck=magic?null:buildDeck();
  function buildDeck(){
    const deck=group(camera);
    const trim=flat(0x465765),panel=flat(0x162330),liner=flat(0x0b131d);
    box(deck,panel,0,-.50,-.79,2.7,.4,.14,.05);
    box(deck,liner,0,-.328,-.706,.28,.29,.025,.012);
    box(deck,trim,0,-.301,-.8,2.62,.035,.11);
    for(const side of [-1,1]){
      beam(deck,liner,[side*1.18,-.43,-.89],[side*.76,.58,-.89],.1);
      beam(deck,trim,[side*1.12,-.44,-.88],[side*.7,.58,-.88],.032);
      box(deck,liner,side*.449,-.346,-.699,.258,.183,.023,.01);
      for(let i=0;i<4;i++)box(deck,i===2?lamp:trim,side*(.614+i*.041),-.33,-.71,.03,.025,.03);
    }
    box(deck,panel,0,.575,-.83,2.86,.19,.1);
    const horizon=draw(256,256,ctx=>{
      ctx.fillStyle='#2887bf';ctx.fillRect(0,0,256,128);
      ctx.fillStyle='#9e622d';ctx.fillRect(0,128,256,128);
      ctx.fillStyle='#fafafa';ctx.fillRect(0,126,256,4);
      for(let j=-4;j<=4;j++)if(j)ctx.fillRect(99,127+j*17,58,2);
    });
    horizon.wrapT=T.ClampToEdgeWrapping;
    const roll=mesh(deck,new T.CircleGeometry(.077,48),flat(0xffffff,{map:horizon}),0,-.259,-.686,false);
    for(const side of [-1,1])box(deck,lamp,side*.037,-.255,-.68,.046,.004,.004);
    const readouts=[-1,1].map(side=>{
      const map=draw(256,160,()=>{});
      mesh(deck,new T.PlaneGeometry(.235,.147),flat(0xffffff,{map}),.446*side,-.342,-.684,false);
      return map;
    });
    return function flightDeck(state,body,y){
      deck.visible=state.phase==='move'&&state.view===0;
      if(!deck.visible)return;
      roll.rotation.z=-body.rotation.z;horizon.offset.y=body.rotation.x*.76;
      readouts.forEach((map,i)=>{
        const val=Math.round(i?y:state.speed*3.6);
        if(map.userData.previous===val)return;
        map.userData.previous=val;
        const c=map.image.getContext('2d');
        c.fillStyle='#06121e';c.fillRect(0,0,256,160);c.textAlign='center';
        c.fillStyle='#90d9ff';c.font='bold 24px Arial';c.fillText(i?'ALTITUDE   M':'SPEED   KM/H',128,38);
        c.fillStyle='#5bf4a6';c.font='bold 84px monospace';c.fillText(val,128,128);map.needsUpdate=true;
      });
    }
  }
  const look=new V(),eye=new V(),up=new V(0,1,0);
  function render(state,time){
    const {s,phase,leg,view,n,lane,lights}=state;
    const depot=phase==='depot',parked=phase==='platform'||phase==='depart',boarding=phase==='count'||phase==='boarding';
    const scan=phase==='signal'||phase==='green',fork=phase==='track'||phase==='switched';
    const d=depot?0:s-leg*length,startZ=-leg*length;
    // Two broad S-turns, straightening at the sky sign and on final approach.
    const path=t=>{
      const u=smooth(t,540,flightStops.signal-240)-smooth(t,flightStops.signal+240,length-850);
      const bend=(leg===1?-105:95)*sin(2*PI*u);
      const depart=(state.departureLane||0)*(1-smooth(t,175,480));
      const land=(lane||0)*smooth(t,flightStops.track+17,length-254);
      return bend+spacing*(depart+land);
    };
    const x=path(d),y=depot?0:state.altitude,z=startZ-d;
    const slope=depot||scan?0:state.flightSlope;
    const index=state[slot];
    const team=sleigh&&specs[index].model==='classic';
    const body=fleet[index].root;
    // Leave the reindeer out of the passenger counting scene.
    const visible=sleigh?!boarding:phase!=='move'||view!==0;
    fleet.forEach(({root},i)=>root.visible=visible&&i===index);
    fleet[index].update(d,time,state);
    boardingArea.visible=boarding;boardingArea.position.set(x,0,z);
    body.position.set(x,y,z);body.rotation.order='YXZ';
    body.rotation.y=-Math.atan((path(d+2)-path(d-2))/4);
    body.rotation.x=Math.atan(slope)*.71+.086*smooth(d,99,119)*(1-smooth(d,121,185));
    body.rotation.z=state.reduced?0:Math.max(-.37,min(.37,(path(d)*2-path(d+12)-path(d-12))*.48));
    contact.position.set(x,.026,z);contact.visible=y<6;contact.material.opacity=.62*(1-y/6);
    gate.visible=parked;
    if(sleigh){
      gate.position.set(x-3.1,0,z-(team?5.76:3.72));gate.rotation.y=PI-.98;
    }else if(magic){
      gate.position.set(x-2.09,0,z-1.94);gate.rotation.y=PI-.94;
    }else{
      gate.position.set(x-9,0,z-7);gate.rotation.y=PI-.42;
    }
    const marker=flightStops.signal+35;
    tower.position.set(path(marker),y+(magic?0:3.5),startZ-marker);
    tower.visible=d>marker-750&&d<marker&&!state.cleared;
    approaches.visible=fork;approaches.position.set(0,y+2,z-126);
    const {compact,rows}=placeRiders(state,time,x-1.17,.018,z-5.84);
    const aspect=camera.aspect;
    camera.fov=54;
    if(sleigh&&depot){
      look.set(0,1.72,team?-1.15:0);
      eye.set(1.6,2.25,look.z-1.12);
    }else if(sleigh&&parked){
      const distance=max(1.12,(team?1.37:1.19)/aspect);
      eye.set(x+6.65*distance,2.1+distance*1.45,z-1.4-4.1*distance);
      look.set(x-1.07,1.08,z-(team?2.84:1.46));
    }else if(magic&&depot){
      eye.set(1.6,1.88,-1.04);look.set(0,1.79,.03);
    }else if(magic&&parked){
      const distance=max(1.12,1.13/aspect);
      eye.set(x+4.3*distance,2.1+distance,z-3.1*distance);
      look.set(x-.93,1.08,z-.72);
    }else if(depot||parked){
      const distance=depot?max(.82,1.01/aspect):max(.94,1.21/aspect);
      eye.set(x+16*distance,5.4*distance,z-21*distance);
      look.set(x-(parked?3:0),parked?.62:2.76,z);
    }else if(boarding){
      const mid=compact?-3.12-(rows-1)*1.075:-3.7,scale=max(1,.46/aspect);
      const dist=compact?6.4*scale:max(5.7,(n*1.04+1.28)/(aspect*.99));
      eye.set(x-1.17+mid-dist,compact?9.35*scale:1.86,z-5.84);
      look.set(x-1.17+mid-(compact?.67:0),compact?.54:.33,z-5.84);
      camera.fov=58;
    }else if(phase==='cinema'){
      // Keep the whole aircraft or rider below the screen, including on phones.
      const back=(sleigh?18:magic?10:54)*max(1,.64/aspect);
      const rise=min(.365,.18+.18*aspect);
      eye.set(path(d-back),y+back*rise+(magic?1.5:1),z+back);
      look.set(path(d),eye.y,z);
    }else if(fork){
      const back=max(40,139/aspect-126);
      eye.set(0,y+back*.2+9,z+back);look.set(0,y-31,z-126);
    }else if(scan){
      const back=24*max(1,.7/aspect);
      eye.set(0,y+7,z+back);look.set(0,y+2,z-35);
    }else if(sleigh){
      if(view===0){
        eye.set(x,y+(team?3.04:2.42),z-.58);
        look.set(path(d+32),y+32*slope,z-32);
        camera.fov=70;
      }else{
        const side=view===2,scale=max(1,(side?(team?1.22:1.05):.76)/aspect);
        eye.set(side?(team?7.1:6.1):3.8,side?1.2:2.45,side?-2.84:6.8)
          .multiplyScalar(scale).applyAxisAngle(up,body.rotation.y).add(body.position);
        eye.y+=1.55;
        look.set(0,1.55,team?-1.04:0).applyAxisAngle(up,body.rotation.y).add(body.position);
      }
    }else if(magic){
      // Keep the camera close enough to see the rider bank through a turn.
      if(view===0){
        eye.set(x,y+2.04,z-.43);
        look.set(path(d+32),y+32*slope+.25,z-32);
        camera.fov=70;
      }else{
        const scale=max(1,(view===2?.99:.65)/aspect);
        eye.set(view===2?5.2:2.18,view===2?.62:1.65,view===2?-1.48:5.35)
          .multiplyScalar(scale).applyAxisAngle(up,body.rotation.y).add(body.position);
        eye.y+=1.45;
        look.set(x,y+1.6,z);
      }
    }else if(view===0){
      eye.set(x,y+3.25,z-8);
      look.set(path(d+55),y+55*slope+1,z-55);
      camera.fov=67;
    }else if(view===2){
      eye.set(1.46,3.12,-4.54).applyQuaternion(body.quaternion).add(body.position);
      look.set(14,1.1,1.58).applyQuaternion(body.quaternion).add(body.position);
      camera.fov=76;
    }else{
      const back=26*max(1,1.08/aspect);
      eye.set(path(d-back)+7,y+back*.3+2,z+back);
      look.set(path(d+13),y+1,z-13);
      camera.fov=58;
    }
    if(depot){
      const top=document.querySelector('#depot h2').getBoundingClientRect().bottom;
      const bottom=document.getElementById('selection').getBoundingClientRect().top;
      if(magic){
        const room=max(1,bottom-top);
        const distance=sleigh?max(4.23*innerHeight/room,(team?6.75:5.25)/aspect):max(3.46*innerHeight/room,3.98/aspect);
        eye.sub(look).setLength(distance).add(look);
      }
      camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.5-(top+bottom)*.5,innerWidth,innerHeight);
    }else if(camera.view?.enabled)camera.clearViewOffset();
    camera.updateProjectionMatrix();camera.position.copy(eye);camera.lookAt(look);
    showMarquee(phase);
    if(phase==='move'){
      camera.rotateY(state.pan||0);camera.rotateX(state.tilt||0);
      if(view!==1)camera.rotateZ(body.rotation.z);
    }
    flightDeck?.(state,body,y);
    sky.position.copy(camera.position);sky.position.y+=165;
    stars.position.copy(camera.position);snowfall(time);
    const h=stars.visible?42:sky.material.color.g<.75?14:55;
    sun.position.set(x+40,h+y,z-40);sun.target.position.copy(body.position);
    if(riderLight){
      riderLight.position.copy(camera.position).sub(body.position).setLength(2.8).add(body.position);
      riderLight.position.y+=1.6;
      riderLight.intensity=sun.intensity<1?10:0;
    }
    light.position.set(x,y+(magic?1.24:2),z-(magic?1.56:9.9));light.target.position.set(x,0,z-40);
    light.intensity=lights?(magic?100:620):0;
    water.visible=leg===1&&!depot;water.material.uniforms.time.value=time*.24;
    for(const {section,center} of sections)section.visible=abs(center+camera.position.z)<1650;
    renderer.render(scene,camera);
  }
  return {route,ride,dispose,render,setWeather,setLesson,hitPassenger,hitSpeaker,hitTrack};
}
