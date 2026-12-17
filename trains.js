// Top speeds in km/h. The coach coupling positions stay the same for every engine.
// model picks the body builder below, horn picks the sound and coaches optionally paints each coach.
const trains = [
  {name:'Alpine Express',type:'Electric',model:'electric',icon:'electric',color:0xd72024,trim:0xfff1d6,speed:450,tone:246,horn:'horn'},
  {name:'Pine Valley Flyer',type:'Steam',model:'steam',icon:'steam',color:0x136047,trim:0xffbd47,speed:450,tone:493,horn:'whistle',plate:'02'},
  {name:'Glacier Arrow',type:'Bullet',model:'bullet',icon:'bullet',color:0xe4eef6,trim:0x176add,speed:450,tone:370,horn:'horn'},
  {name:'Canyon Chief',type:'Diesel',model:'diesel',icon:'diesel',color:0x1f7a3a,trim:0xffc93c,speed:450,tone:174,horn:'horn'},
  {name:'Midnight Metro',type:'Metro',model:'metro',icon:'metro',color:0x1455a6,trim:0x83eaff,speed:450,tone:311,horn:'horn'},
  {name:'Golden Belle',type:'Tram',model:'tram',icon:'tram',color:0xffba24,trim:0x832d18,speed:450,tone:659,horn:'bell'},
  {name:'Snow Bear',type:'Snowplow',model:'plough',icon:'plough',color:0xffc61a,trim:0x1d232a,speed:450,tone:196,horn:'horn'},
  {name:'Comet Glide',type:'Maglev',model:'maglev',icon:'maglev',color:0xf3f5fb,trim:0x8a4dff,speed:450,tone:523,horn:'chime'},
  {name:'Rescue Ranger',type:'Rescue',model:'rescue',icon:'rescue',color:0xe3261d,trim:0xffffff,speed:450,tone:620,horn:'siren'},
  {name:'Summit Goat',type:'Cog rail',model:'rack',icon:'rack',color:0x2f9e4a,trim:0xfff3d2,speed:450,tone:220,horn:'horn'},
  {name:'Rainbow Puffer',type:'Toy',model:'steam',icon:'toy',color:0x8a3fd9,trim:0xffd43b,speed:450,tone:587,horn:'whistle',plate:'11',
    coaches:[0xff4b4b,0xffa81c,0x2fbf71]},
  {name:'Sky Double',type:'Double-deck',model:'double',icon:'double',color:0x0f8f9a,trim:0xfff08a,speed:450,tone:277,horn:'horn'}
];

// Scale the speedometer to the selected train or plane.
const dialMax=spec=>{
  const step=spec.speed>500?100:50;
  return Math.max(140,Math.ceil(spec.speed/step)*step);
};
// Scale acceleration and braking with v² on the open line so even the
// maglev has room to cruise before the next lesson. Use gentler yard speeds
// and the usual braking distance between the signal, points and platform.
function trainRates(top,openLine){
  const pull=1.8+top/13;
  return openLine ? {pull:Math.max(pull,top*top/510),brake:Math.max(8,top*top/720)}
    : {pull:Math.min(7,pull),brake:8};
}

function buildEngines(kit,engine,original,coaches,trim,christmas){
  const {T,group,box,mesh,beam,oval,paint,flat,label,shell,glow,batch,iron,steel,dark,rubber,glass,cream,red,chalk}=kit;
  const PI=Math.PI;
  const brass=kit.enamel(paint(0xf4b548,{metalness:.54,roughness:.25}),.29),wood=paint(0x67301b);
  const models=[original],animations=[null];
  const headlamp=flat(0xfff8df);
  const smoke=kit.draw(192,192,c=>{
    // Overlapping translucent wisps with feathered edges.
    for(let i=0;i<90;i++){
      const a=i*2.39996,r=54*Math.sqrt(i/90);
      const x=96+Math.cos(a)*r,y=96+Math.sin(a)*r;
      const w=19+14*Math.sin(i*1.20);
      const fade=c.createRadialGradient(x,y,0,x,y,w);
      fade.addColorStop(0,'#ffffff8c');fade.addColorStop(1,'#ffffff00');
      c.fillStyle=fade;c.fillRect(x-w,y-w,2*w,2*w);
    }
  });
  function cylinder(g,mat,x,y,z,r,h,axis='y',top=r){
    const m=mesh(g,new T.CylinderGeometry(top,r,h,32),mat,x,y,z);
    if(axis==='x')m.rotation.z=PI/2;
    if(axis==='z')m.rotation.x=PI/2;
    return m;
  }
  function lamp(g,x,y,z,r=.15){
    cylinder(g,iron,x,y,z,r*1.38,.18,'z');
    cylinder(g,headlamp,x,y,z-.1,r,.04,'z');
    const light=new T.Sprite(glow);light.position.set(x,y,z-.14);light.scale.setScalar(r*5);g.add(light);
  }
  function plate(g,text,x,y,z,w,h){
    const sign=mesh(g,new T.PlaneGeometry(w,h),label(text,w,h,'#101b28','#ffdc7e'),x,y,z,false);
    sign.rotation.y=PI;
  }
  // Puffs of smoke or snow that loop from a start point. place(t,i) positions each puff.
  function particles(g,color,count,opacity){
    const list=[];
    for(let i=0;i<count;i++){
      const puff=new T.Sprite(new T.SpriteMaterial({map:smoke,color,transparent:true,depthWrite:false,rotation:i*1.7}));
      g.add(puff);
      puff.userData.opacity=opacity;list.push(puff);
    }
    return list;
  }
  // Flashing roof beacons. Each entry is [mesh,phase].
  function beacon(g,color,x,y,z,r=.16){
    const m=oval(g,flat(color),x,y,z,r,r*.8,r);
    const light=new T.Sprite(new T.SpriteMaterial({map:glow.map,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    light.position.set(x,y,z);light.scale.setScalar(r*7);g.add(light);
    return {m,light,color:new T.Color(color)};
  }
  function windowRow(g,y,h,count=10,from=-5.73,step=1.26,w=1.07){
    for(const side of [-1,1])for(let j=0;j<count;j++){
      const z=from+step*j;
      box(g,rubber,side*1.55,y,z,.075,h+.084,w+.084);
      box(g,glass,side*1.56,y,z,.08,h,w,.04);
      box(g,steel,side*1.601,y+h*.24,z,.023,.024,w);
    }
  }

  const builders={
    steam(g,spec,body,band){
      const drivers=[],rods=[];
      box(g,red,0,1.03,0,2.89,.28,13.4);
      cylinder(g,body,0,2.22,-1.41,1.08,8.4,'z');
      cylinder(g,rubber,0,2.22,-5.65,1.1,1.85,'z');
      for(const z of [-6.56,-4.78,-2.7,-.6,1.6])cylinder(g,brass,0,2.22,z,1.114,.079,'z');
      cylinder(g,iron,0,2.22,-6.62,.88,.18,'z');
      cylinder(g,brass,0,2.22,-6.72,.41,.08,'z');
      for(let k=0;k<16;k++){
        const a=k*PI/8;
        box(g,steel,.783*Math.cos(a),2.22+.783*Math.sin(a),-6.747,.075,.075,.085).rotation.z=a;
      }
      for(const y of [1.85,2.59])box(g,iron,.69,y,-6.761,.51,.083,.098);
      plate(g,spec.plate||'02',0,2.22,-6.78,.53,.32);
      cylinder(g,dark,0,3.65,-5.4,.35,1.24,'y',.47);
      cylinder(g,brass,0,4.25,-5.4,.51,.16);
      cylinder(g,rubber,0,4.34,-5.4,.41,.035);
      for(const z of [-2.54,.42]){
        cylinder(g,brass,0,3.32,z,.38,.55);
        oval(g,brass,0,3.59,z,.38,.23,.38);
      }
      box(g,body,0,2.53,4.63,3.03,3.1,4.3,.16);
      box(g,dark,0,4.13,4.63,3.3,.32,4.86,.15);
      for(const side of [-1,1]){
        lamp(g,side*1.12,1.48,-6.58,.18);
        for(const y of [1.69,1.88])box(g,brass,side*1.104,y,-1.55,.072,.061,7.98);
        for(let k=0;k<8;k++)box(g,iron,side*1.12,1.82,-5.15+k*1.03,.085,.42,.064);
        for(let k=0;k<4;k++)box(g,steel,side*1.47,.46+.195*k,5.2,.24,.033,.83);
        box(g,brass,side*1.15,2.22,-.98,.064,.064,7.55);
        box(g,wood,side*1.53,3.06,4.47,.11,1.44,2.38);
        for(const z of [3.9,5.04])box(g,glass,side*1.6,3.06,z,.05,1.2,1.01);
        box(g,band,side*1.534,1.88,4.55,.045,.08,4);
        for(const z of [-3.3,-1.43,.44,2.31]){
          const wheel=group(g,side*1.31,.835,z);wheel.userData.moving=true;drivers.push(wheel);
          cylinder(wheel,rubber,0,0,0,.83,.15,'x');
          cylinder(wheel,spec.coaches?band:red,side*.09,0,0,.727,.07,'x');
          for(let j=0;j<7;j++)box(wheel,dark,side*.13,0,0,.044,.105,1.28).rotation.x=PI*j/7;
          cylinder(wheel,brass,side*.15,0,0,.21,.12,'x');
        }
        const rod=group(g,side*1.54,.835,-.48);
        rod.userData.moving=true;rods.push(rod);
        box(rod,steel,0,0,0,.084,.144,6.05);
        for(const z of [-2.82,-.95,.92,2.79])cylinder(rod,brass,side*.065,0,z,.105,.09,'x');
      }
      const puffs=particles(g,0xfff8ef,18,.51);
      return (s,time,speed)=>{
        for(const wheel of drivers)wheel.rotation.x=-s/.83;
        for(const rod of rods){
          rod.position.y=.835+.35*Math.cos(s/.83);
          rod.position.z=-.48-.35*Math.sin(s/.83);
        }
        puffs.forEach((p,i)=>{
          const t=(time*.57+i/puffs.length)%1;
          p.position.set(Math.sin(i*14+t*2)*t*.67,4.34+3.9*t,-5.4+t*(1.3+Math.min(speed,15)*.64));
          p.scale.setScalar(.59+3.02*t);p.material.rotation=i*2+t;p.material.opacity=p.userData.opacity*(1-t);
        });
      };
    },
    bullet(g,spec,body,band){
      // Low, raked driving nose with a continuous belt.
      shell(g,body,[[.72,1.29,6.44],[1,1.5,7],[1.32,1.54,7.08],[1.55,1.54,6.77],[2.24,1.53,4.3]]);
      shell(g,band,[[1.31,1.55,7.12],[1.43,1.56,6.98]]);
      shell(g,glass,[[2.24,1.53,4.3],[2.62,1.5,3.42],[3.36,1.37,2.01]]);
      shell(g,body,[[3.36,1.37,2.01],[3.65,1.14,1.38],[3.8,.7,.98],[3.81,0,.95]]);
      for(const side of [-1,1]){
        lamp(g,side*.84,1.62,-6.38,.118);lamp(g,side*.55,1.62,-6.51,.106);
        for(let j=0;j<5;j++)box(g,body,side*1.476,2.77,.38+1.34*j,.1,1.12,.12);
        box(g,band,side*1.54,1.98,2.55,.037,.16,7.9);
      }
    },
    maglev(g,spec,body,band){
      // A longer, lower nose. Skirts hide the wheels and a glowing strip makes it look like it floats.
      shell(g,body,[[.5,1.32,6.3],[.78,1.52,7.5],[1.2,1.57,7.7],[1.72,1.57,6.7],[2.3,1.52,4.1]]);
      shell(g,band,[[1.22,1.58,7.72],[1.4,1.59,7.6]]);
      shell(g,glass,[[2.3,1.52,4.1],[2.78,1.44,2.9],[3.22,1.26,1.5]]);
      shell(g,body,[[3.22,1.26,1.5],[3.46,1.02,.85],[3.56,.52,.45],[3.57,0,.4]]);
      const neon=flat(spec.trim);
      for(const side of [-1,1]){
        box(g,body,side*1.46,.6,.4,.14,.72,12.6,.05);
        box(g,neon,side*1.54,.27,.4,.05,.07,12.4);
        box(g,band,side*1.585,1.95,1.6,.04,.22,9.4);
        box(g,band,side*1.585,2.3,3.1,.04,.08,6.4);
        lamp(g,side*.95,1.55,-6.45,.1);
        for(let j=0;j<4;j++)box(g,glass,side*1.53,2.72,1.8+1.25*j,.06,.82,.98,.04);
      }
      const glowStrip=[...Array(2)].map((_,i)=>{
        const sprite=new T.Sprite(new T.SpriteMaterial({map:glow.map,color:spec.trim,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
        sprite.position.set(i?1.55:-1.55,.27,-2);sprite.scale.set(2.2,.9,1);g.add(sprite);return sprite;
      });
      return (s,time)=>{
        for(const sprite of glowStrip)sprite.material.opacity=.55+.3*Math.sin(time*5);
      };
    },
    diesel(g,spec,body,band){
      box(g,band,0,1.16,0,3.12,.5,13.46,.08);
      box(g,body,0,2.1,-5.01,2.28,1.61,3.26,.23);
      box(g,body,0,2.66,-2.01,3.04,3,3.25,.18);
      box(g,band,0,4.19,-2.01,3.16,.27,3.66,.1);
      box(g,body,0,2.42,3.1,2.52,2.37,7.16,.1);
      box(g,band,0,2.55,-6.64,2.08,.4,.09);
      plate(g,'04',0,2.56,-6.71,.74,.32);
      for(const side of [-1,1]){
        box(g,glass,.7*side,3.42,-3.66,1.21,.95,.07,.035);
        box(g,glass,1.523*side,3.39,-2.18,.07,.95,2.24);
        for(let j=0;j<24;j++)box(g,iron,side*1.27,2.68,.33+j*.229,.06,1.16,.105);
        for(let z=-6;z<7;z+=2)box(g,band,side*1.52,1.81,z,.053,.94,.053);
        box(g,band,side*1.52,2.24,0,.065,.063,12.3);
        lamp(g,.76*side,1.84,-6.65,.19);
        cylinder(g,dark,side*.55,3.82,1.24,.23,.52);
      }
    },
    plough(g,spec,body,band){
      // Long hood, rear cab and a V-shaped snow plough. Snow sprays off the blade while moving.
      box(g,band,0,1.16,0,3.12,.42,13.46,.08);
      box(g,body,0,2.05,-1.6,2.4,1.78,7.6,.16);
      box(g,body,0,2.75,4.0,3.04,3.3,4.9,.18);
      box(g,band,0,4.47,4.0,3.14,.24,5.1,.1);
      for(let j=0;j<6;j++)box(g,band,0,2.97,-4.6+j*1.2,2.44,.06,.5);
      for(const side of [-1,1]){
        box(g,glass,.72*side,3.55,1.53,1.15,.95,.07,.035);
        box(g,glass,1.53*side,3.55,3.4,.07,.95,1.6);
        box(g,glass,1.53*side,3.55,5.2,.07,.95,1.1);
        lamp(g,.8*side,2.4,-5.42,.16);
        lamp(g,.9*side,1.62,-6.75,.13);
        // Two halves of the plough meet at a point in front of the buffers.
        beam(g,red,[0,.8,-8.25],[side*1.62,.8,-6.6],.16,1.0);
        for(let k=0;k<3;k++){
          const f=.18+k*.28;
          beam(g,band,[side*1.62*f,.8,-8.25+1.65*f],[side*1.62*(f+.12),.8,-8.25+1.65*(f+.12)],.18,1.02);
        }
      }
      box(g,iron,0,.55,-8.15,.2,.25,.25);
      const light=beacon(g,0xff9a1a,0,4.75,4.0,.2);
      const snow=particles(g,0xffffff,14,.8);
      return (s,time,speed)=>{
        const on=Math.sin(time*9)>0;
        light.m.material.color.copy(light.color).multiplyScalar(on?1:.35);light.light.visible=on;
        const amount=Math.min(1,speed/8);
        snow.forEach((p,i)=>{
          const t=(time*1.4+i/snow.length)%1,side=i%2?1:-1;
          p.visible=amount>.05;
          p.position.set(side*(1.4+t*3.2),.9+2.4*t-2.2*t*t,-7.6+t*2.6);
          p.scale.setScalar((.18+.55*t)*amount);p.material.opacity=p.userData.opacity*(1-t);
        });
      };
    },
    rescue(g,spec,body,band){
      // Bright rescue train with a roof ladder and flashing red and blue beacons.
      box(g,body,0,2.36,0,3.09,2.97,13.42,.31);
      box(g,band,0,1.95,0,3.13,.36,13.5,.07);
      box(g,paint(0xffd21a),0,1.68,0,3.12,.1,13.48,.04);
      box(g,steel,0,3.92,0,3.0,.3,13.4,.15);
      plate(g,'RESCUE',0,3.4,-6.798,2.1,.42);
      windowRow(g,2.85,1.0,9,-5.4,1.32,1.02);
      for(const side of [-1,1]){
        box(g,glass,side*.685,2.82,-6.77,1.23,1.0,.088,.04);
        lamp(g,side,1.48,-6.72,.165);
        beam(g,steel,[side*.5,4.15,-2.6],[side*.5,4.15,4.6],.07);
      }
      for(let z=-2.4;z<4.6;z+=.6)box(g,steel,0,4.15,z,1,.05,.07);
      box(g,dark,0,4.12,-5.2,2.0,.16,.62,.06);
      const lights=[beacon(g,0xff2a2a,-.6,4.32,-5.2),beacon(g,0x2a6bff,.6,4.32,-5.2),
        beacon(g,0xff2a2a,-1.2,1.48,-6.8,.1),beacon(g,0x2a6bff,1.2,1.48,-6.8,.1)];
      return (s,time)=>{
        const flip=Math.floor(time*6)%2;
        lights.forEach((l,i)=>{
          const on=(i%2)===flip;
          l.m.material.color.copy(l.color).multiplyScalar(on?1.2:.25);l.light.visible=on;
        });
      };
    },
    rack(g,spec,body,band){
      // A short, upright mountain railcar with big windows and a turning cog on its nose.
      box(g,body,0,2.25,0,3.0,2.7,13.3,.25);
      box(g,band,0,3.1,0,3.04,1.25,13.36,.2);
      box(g,steel,0,4.0,0,2.8,.28,13.1,.12);
      box(g,glass,0,3.12,-6.68,2.5,1.08,.08,.05);
      windowRow(g,3.12,.98,9,-5.3,1.3,1.1);
      box(g,band,0,1.4,-6.67,2.2,.12,.06);
      lamp(g,0,3.92,-6.62,.15);
      for(const side of [-1,1]){
        lamp(g,side*.95,1.75,-6.7,.15);
        box(g,brass,side*1.53,1.75,0,.04,.1,12.8);
      }
      plate(g,'COG 09',0,2.43,-6.7,1.1,.3);
      const cogs=[];
      for(const z of [-6.7]){
        const cog=group(g,0,1.72,z-.06);cog.userData.moving=true;cogs.push(cog);
        cylinder(cog,brass,0,0,0,.36,.08,'z');
        for(let j=0;j<10;j++)box(cog,brass,0,0,0,.1,.92,.08).rotation.z=PI*j/10;
        cylinder(cog,dark,0,0,-.05,.12,.06,'z');
      }
      return s=>{for(const cog of cogs)cog.rotation.z=s/.36};
    },
    double(g,spec,body,band){
      // Two passenger decks. The roof stays below the overhead wire.
      box(g,body,0,2.62,0,3.09,3.5,13.42,.3);
      box(g,band,0,1.18,0,3.13,.18,13.49,.07);
      box(g,band,0,4.28,0,3.0,.22,13.3,.1);
      box(g,dark,0,2.62,0,3.12,.12,13.46);
      windowRow(g,1.95,.92,10,-5.73,1.26,1.07);
      windowRow(g,3.38,.92,10,-5.73,1.26,1.07);
      for(const side of [-1,1]){
        box(g,glass,side*.68,1.98,-6.77,1.2,.95,.088,.04);
        box(g,glass,side*.68,3.4,-6.77,1.2,.95,.088,.04);
        lamp(g,side,1.32,-6.72,.15);
      }
      plate(g,'12',0,2.62,-6.8,.6,.3);
    },
    metro(g,spec,body,band){return builders.tram(g,spec,body,band,false)},
    tram(g,spec,body,band,tram=true){
      box(g,tram?wood:body,0,2.36,0,3.09,2.97,13.42,.31);
      box(g,tram?body:dark,0,2.87,0,3.13,1.87,13.55,.27);
      box(g,tram?wood:steel,0,3.92,0,3.23,.36,13.69,.17);
      box(g,tram?cream:band,0,1.87,0,3.13,.15,13.49,.07);
      windowRow(g,2.74,1.29);
      plate(g,tram?'06  VALLEY':'05  SUMMIT',0,3.55,-6.798,2.15,.35);
      for(const side of [-1,1]){
        box(g,glass,side*.685,2.73,-6.77,1.23,1.12,.088,.04);

        box(g,tram?brass:band,side*1.56,1.21,0,.036,.079,12.95);
        if(!tram)lamp(g,side,1.48,-6.72,.165);
      }
      if(tram){
        lamp(g,0,1.47,-6.77,.274);
        cylinder(g,brass,0,4.35,-5.35,.28,.5,'y',.135);
        beam(g,iron,[0,4.09,-.85],[0,5.36,4.68],.07);
        box(g,dark,0,5.37,4.68,1.41,.09,.17);
        for(let j=-5;j<=5;j++)box(g,brass,.192*j,.49,-6.65,.066,.57,.09).rotation.x=.39;
      }else{
        for(const z of [-3,2.6])box(g,steel,0,4.2,z,1.9,.36,3.2,.13);
        for(const x of [-1.59,1.59])for(const z of [-4.46,3.08]){
          box(g,steel,x,2.31,z,.06,2.53,1.61);
          box(g,glass,x*1.026,2.68,z,.05,1.12,1.28);
          box(g,dark,x*1.05,2.33,z,.06,2.52,.043);
        }
      }
    }
  };

  // Windscreen sweep arms and the front panel seams follow each cab's rake.
  function fittings(g,model,band){
    const face={
      rack:[2.62,3.6,-6.75],metro:[2.21,3.25,-6.84],tram:[2.21,3.25,-6.84],
      rescue:[2.36,3.23,-6.84],double:[2.98,3.83,-6.84],
      plough:[3.13,3.96,1.45],diesel:[3,3.84,-3.74],
      bullet:[2.3,3.31,-4.2,-2.16],maglev:[2.34,3.18,-4.07,-1.63]
    }[model];
    if(!face)return;
    const [base,top,z,rake=z]=face;
    const streamlined=rake!==z;
    const industrial=model==='plough'||model==='diesel';
    for(const side of [-1,1]){
      beam(g,rubber,[.97*side,base,z],[.54*side,base+(top-base)*.51,(z+rake)/2],.037);
      beam(g,dark,[.69*side,base+(top-base)*.17,z+.17*(rake-z)],[.28*side,top,rake],.035);
      if(industrial){
        const end=model==='plough'?1.33:-.4;
        for(let k=0;k<5;k++)box(g,steel,1.44*side,.46+.19*k,end,.27,.043,.82);
        box(g,steel,1.55*side,2.15,end,.047,1.84,.047);
        if(model==='plough'){
          box(g,rubber,1.21*side,2.06,-1,.05,1.12,3.96);
          for(let i=0;i<11;i++)box(g,iron,1.25*side,1.6+i*.094,-1,.061,.042,3.88);
          for(const a of [-4.7,-3,-1,1])box(g,steel,side*1.41,1.78,a,.044,1.07,.044);
          box(g,steel,side*1.41,2.3,-1.85,.049,.049,5.75);
        }
      }else if(!streamlined){
        box(g,steel,1.625*side,1.09,0,.044,.046,12.7);
        box(g,rubber,1.33*side,base-.06,z+.03,.09,.12,.083);
        beam(g,steel,[side*1.42,top,-6.21],[side*1.8,top,-6.14],.046);
        box(g,dark,1.78*side,top-.186,-6.14,.2,.37,.128,.047);
        for(const z of [-4.57,4.54])box(g,steel,side*1.439,.845,z,.33,.091,1.42);
        if(model==='double'||model==='rescue'){
          box(g,rubber,1.604*side,2.218,4.4,.041,2.63,1.499);
          for(const dir of [-1,1]){
            box(g,steel,1.632*side,2.218,4.4+dir*.351,.041,2.55,.68);
            box(g,glass,1.66*side,2.7,4.4+dir*.351,.034,1.12,.47);
          }
        }
      }else{
        for(let k=0;k<2;k++){
          box(g,rubber,1.543*side,1.05,k*4,.061,.27,2.08);
          for(let j=0;j<3;j++)box(g,iron,1.579*side,.968+j*.082,k*4,.044,.033,2.02);
        }
        box(g,band,1.555*side,2.123,2.53,.038,.032,7.65);
      }
    }
    if(!streamlined&&!industrial&&model!=='tram'){
      for(const a of [-2.1,2.1]){
        const y=model==='double'?4.45:model==='metro'?4.37:4.18;
        box(g,iron,0,y,a,1.67,.18,2.27,.08);
        for(let k=-7;k<=7;k++)box(g,steel,0,y+.1,a+k*.133,1.47,.038,.055);
      }
    }
  }

  function build(index){
    const spec=trains[index],g=group(engine);
    const body=kit.enamel(paint(spec.color,{roughness:.32,metalness:.11})),band=paint(spec.trim);
    models.push(g);
    // Buffers, coupler and footsteps shared by every added engine.
    box(g,rubber,0,.74,-6.67,2.8,.38,.51,.09);
    box(g,iron,0,.76,-7,.62,.43,.42,.055);
    for(const side of [-1,1]){
      cylinder(g,dark,.91*side,.8,-6.99,.175,.26,'z');
      box(g,steel,side*1.19,.62,0,.07,.1,11);
    }
    animations.push(builders[spec.model](g,spec,body,band)||null);
    fittings(g,spec.model,band);
    batch(g);christmas?.engine(g,spec.model);g.visible=false;
  }
  christmas?.engine(original,trains[0].model);
  for(let i=1;i<trains.length;i++)build(i);
  const lights=[];
  for(const g of models)g.traverse(o=>{
    if(o.isSprite && o.material===glow)lights.push(o);
    if(o.material===chalk)o.material=headlamp;
  });
  let selected=-1;
  return (index,s,time,speed,on)=>{
    if(index!==selected){
      selected=index;
      const spec=trains[index];
      models.forEach((g,i)=>g.visible=i===index);
      christmas?.board(engine,spec.model);
      coaches.forEach((m,k)=>m.color.set(spec.coaches?.[k]??spec.color));
      trim.color.set(index===0?0xfff3d7:spec.trim);
    }
    headlamp.color.set(on?0xfffbe5:0x66717a);
    for(const l of lights)l.visible=on;
    animations[index]?.(s,time,speed);
  };
}
