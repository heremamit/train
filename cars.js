// Road vehicles for the car ride. Top speeds in km/h, lengths in metres.
// eye is the driver's eye height. Each model faces -Z, like the trains.
const autos=[
  {name:'Sunny Hatch',type:'Family',model:'hatch',icon:'hatch',color:0x2f7fe0,speed:260,tone:420,horn:'beep',length:4.1,eye:1.3},
  {name:'Red Rocket',type:'Sports',model:'sport',icon:'sport',color:0xe0201c,speed:350,tone:520,horn:'beep',length:4.5,eye:1.05},
  {name:'City Cab',type:'Taxi',model:'taxi',icon:'taxi',color:0xffc21a,speed:240,tone:400,horn:'beep',length:4.6,eye:1.3},
  {name:'Patrol One',type:'Police',model:'police',icon:'police',color:0xf4f6f8,speed:300,tone:760,horn:'siren',length:4.7,eye:1.3},
  {name:'Trail Jeep',type:'Jeep',model:'jeep',icon:'jeep',color:0x4a7d3a,speed:220,tone:300,horn:'beep',length:4.3,eye:1.7},
  {name:'School Bus',type:'Bus',model:'bus',icon:'bus',color:0xffb000,speed:200,tone:210,horn:'horn',length:9.5,eye:2.4},
  {name:'Fire Engine',type:'Fire',model:'fire',icon:'fire',color:0xd61f1f,speed:220,tone:640,horn:'siren',length:8.4,eye:2.4},
  {name:'Scoops Van',type:'Ice cream',model:'van',icon:'van',color:0xff9ccf,speed:180,tone:660,horn:'chime',length:5.4,eye:2.1},
  {name:'Lightning',type:'Race car',model:'racer',icon:'racer',color:0x13a36a,speed:420,tone:560,horn:'beep',length:4.8,eye:.95}
];

function buildCars(kit,root){
  const {T,group,box,mesh,oval,beam,paint,flat,label,glow,enamel,steel,dark,glass}=kit;
  const PI=Math.PI;
  const wheelGeo=new T.CylinderGeometry(1,1,1,28).rotateZ(PI/2);
  const tread=paint(0x16191b,{roughness:.86}),rim=enamel(paint(0xcfd5d8,{metalness:.8,roughness:.24}),.4);
  const tail=flat(0xff2a1f),lampLens=flat(0xfff6dc),amber=flat(0xffa21a),white=paint(0xf6f6f2);
  const chrome=enamel(paint(0xe6ebee,{metalness:.9,roughness:.18}),.5);
  const models=autos.map(spec=>{
    const g=group(root);g.visible=false;
    const L=spec.length,zf=-L/2,zb=L/2;
    const body=enamel(paint(spec.color,{metalness:.35,roughness:.27}),.34);
    const wheels=[],steer=[],lamps=[],flashers=[];
    function wheel(x,z,r,w,front){
      const pivot=group(g,x,r,z),spin=group(pivot),out=Math.sign(x);
      // Keep the wheels out of the static batch so they can spin and steer.
      pivot.userData.moving=spin.userData.moving=true;
      mesh(spin,wheelGeo,tread).scale.set(w,r,r);
      mesh(spin,wheelGeo,rim,out*w*.1).scale.set(w*.85,r*.6,r*.6);
      for(let k=0;k<5;k++)box(spin,rim,out*w*.47,0,0,.02,r*1.02,.07).rotation.x=k*PI*2/5;
      wheels.push({spin,r});if(front)steer.push(pivot);
    }
    function headlamp(x,y,z,r=.12){
      oval(g,lampLens,x,y,z,r,r*.72,.05);
      const s=new T.Sprite(glow);s.position.set(x,y,z-.09);s.scale.setScalar(r*5.5);s.visible=false;g.add(s);lamps.push(s);
    }
    const taillamp=(x,y,z,w=.3,h=.13)=>box(g,tail,x,y,z,w,h,.05);
    function flasher(x,y,z,colour,phase,w=.32){
      const m=flat(colour);box(g,m,x,y,z,w,.12,.22,.04);flashers.push({m,colour,phase});
    }
    // Bodies are side outlines (u runs towards the nose, y up) extruded across the car,
    // with the wheel arches cut into the lower edge.
    function side(points,width,mat,bevel=.06){
      const shape=new T.Shape(points.map(([u,y])=>new T.Vector2(u,y)));
      const geo=new T.ExtrudeGeometry(shape,{depth:Math.max(.01,width-2*bevel),bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:6});
      geo.translate(0,0,-(width-2*bevel)/2);geo.rotateY(PI/2);
      return mesh(g,geo,mat);
    }
    function arch(u,r,lift,pad=.07){
      const R=r+pad,a=Math.asin(Math.max(-1,Math.min(1,(lift-r)/R))),pts=[];
      for(let k=0;k<=12;k++){const t=PI-a-(PI-2*a)*k/12;pts.push([u+R*Math.cos(t),r+R*Math.sin(t)])}
      return pts;
    }
    function saloon({w=1.8,lift=.3,belt=.92,roof=1.42,r=.34,hood=.85,screen=1.3,back=-1.05,rear=-1.6,trunk=.12,nose=.2}){
      const H=L/2,wu=H-.88,pts=[[-H+.12,lift],...arch(-wu,r,lift),...arch(wu,r,lift),[H-.1,lift],[H,lift+.14],[H,belt-.16],[H-nose,belt],
        [hood,belt+.05],[rear,belt+.05],[-H+trunk,belt+(trunk>.3?.02:-.02)],[-H,belt-.14],[-H,lift+.14]];
      side(pts,w,body);
      const front=hood-screen*(roof-belt),top=back;
      side([[hood+.02,belt+.02],[front,roof-.02],[top,roof-.02],[rear-.02,belt+.02]],w*.82,glass,.05);
      side([[front+.04,roof-.06],[front-.04,roof+.02],[top+.06,roof+.02],[top-.02,roof-.06]],w*.84,body,.04);
      for(const sx of [-1,1]){
        const x=sx*w*.415;
        beam(g,body,[x,belt+.02,-hood],[x,roof-.02,-front],.075);
        beam(g,body,[x,belt+.02,-rear],[x,roof-.02,-top],.09);
        box(g,body,x,(belt+roof)/2,-(front+top)/2+.1,.07,roof-belt,.1);
        box(g,body,sx*(w/2+.07),belt+.1,-hood+.25,.16,.1,.08);
        box(g,dark,sx*(w/2+.004),(lift+belt)/2+.05,-(front+top)/2,.01,.022,(front-top)*1.1);
        box(g,chrome,sx*(w/2+.008),belt-.12,-(front+top)/2+.2,.02,.035,.16);
        headlamp(sx*w*.33,(lift+belt)/2+.1,-H-.07);
        taillamp(sx*w*.35,(lift+belt)/2+.14,H+.07);
      }
      box(g,dark,0,lift+.07,-H-.05,w*.98,.2,.18,.07);
      box(g,dark,0,lift+.07,H+.05,w*.98,.2,.18,.07);
      box(g,dark,0,(lift+belt)/2,-H-.065,w*.4,.14,.04);
      box(g,white,0,lift+.24,H+.15,.5,.12,.02);
      for(const z of [-wu,wu])for(const sx of [-1,1])wheel(sx*(w/2-.15),z,r,.25,z<0);
      return roof;
    }
    // Tall vehicles: a rounded box outline with arches at the given axles.
    function boxy({w,lift,h,r,axles,step=null}){
      const H=L/2,pts=[[-H+.15,lift]];
      for(const u of [...axles].sort((a,b)=>a-b))pts.push(...arch(u,r,lift,.08));
      pts.push([H-.12,lift],[H,lift+.2]);
      if(step){pts.push([H,lift+step.h-.2],[H-.2,lift+step.h],[step.u,lift+step.h],[step.u-.15,lift+h])}
      else pts.push([H,lift+h-.22],[H-.22,lift+h]);
      pts.push([-H+.22,lift+h],[-H,lift+h-.22],[-H,lift+.2]);
      side(pts,w,body,.08);
      for(const u of axles)for(const sx of [-1,1])wheel(sx*(w/2-.17),-u,r,.32,u>0);
    }
    switch(spec.model){
      case 'hatch':saloon({hood:.75,screen:1.2,back:-1.55,rear:-1.85,trunk:.06,roof:1.48});break;
      case 'sport':{
        const roof=saloon({w:1.9,lift:.2,belt:.72,roof:1.12,r:.33,hood:.45,screen:2,back:-.75,rear:-1.55,trunk:.2,nose:.3});
        for(const side of [-1,1])box(g,dark,side*.6,.75,zb-.25,.06,.32,.08);
        box(g,body,0,.92,zb-.25,1.8,.05,.34,.02);
        box(g,dark,0,.42,zb+.02,1.2,.1,.08);
        void roof;break;
      }
      case 'taxi':{
        const roof=saloon({});
        box(g,amber,0,roof+.12,.3,.7,.2,.3,.05);
        const sign=mesh(g,new T.PlaneGeometry(.6,.17),label('TAXI',3.5,1,'#ffb000','#1b1b1b'),0,roof+.12,.14,false);
        sign.rotation.y=PI;
        for(const side of [-1,1])box(g,dark,side*.905,.62,.25,.01,.12,2.6);
        break;
      }
      case 'police':{
        const roof=saloon({});
        for(const side of [-1,1])box(g,flat(0x1446b8),side*.903,.6,.1,.01,.2,3.3);
        box(g,dark,0,roof+.04,.25,1.1,.06,.3);
        flasher(-.3,roof+.12,.25,0xff2020,0);flasher(.3,roof+.12,.25,0x2060ff,PI);
        break;
      }
      case 'jeep':{
        const roof=saloon({w:1.9,lift:.46,belt:1.22,roof:1.9,r:.44,hood:.95,screen:.35,back:-1.9,rear:-2.05,trunk:.02,nose:.1});
        for(const z of [-.4,.4,1.2])box(g,dark,0,roof+.06,z,1.6,.05,.06);
        for(const side of [-1,1])box(g,dark,side*.7,roof+.03,.4,.06,.08,2.2);
        const spare=group(g,0,1.02,zb+.18);mesh(spare,wheelGeo,tread).scale.set(.24,.4,.4);spare.rotation.y=PI/2;
        mesh(spare,wheelGeo,rim,.03).scale.set(.2,.24,.24);
        box(g,dark,0,.52,zf-.12,1.9,.18,.22,.05);
        break;
      }
      case 'bus':{
        const w=2.5,lift=.42,h=2.3;
        boxy({w,lift,h,r:.5,axles:[L/2-1.8,-(L/2-2.1)]});
        for(const side of [-1,1]){
          box(g,glass,side*(w/2+.004),lift+1.62,.5,.01,.78,L-2.4);
          for(let z=-L/2+1.6;z<L/2-.6;z+=1.05)box(g,body,side*(w/2+.008),lift+1.62,z,.012,.8,.09);
          box(g,dark,side*(w/2+.006),lift+1.1,0,.01,.09,L-.4);
          box(g,dark,side*(w/2+.006),lift+.72,0,.01,.06,L-.4);
        }
        box(g,glass,0,lift+1.6,zf-.09,w*.9,1,.02,.05);
        box(g,glass,-w/2-.005,lift+1.2,zf+1,.01,1.7,.8);
        const sign=mesh(g,new T.PlaneGeometry(1.4,.28),label('SCHOOL BUS',5,1,'#1b1b1b','#ffcc33'),0,lift+2.2,zf-.1,false);sign.rotation.y=PI;
        box(g,dark,0,lift+.1,zf-.08,w,.28,.2,.06);box(g,dark,0,lift+.1,zb+.08,w,.28,.2,.06);
        for(const side of [-1,1]){headlamp(side*.9,lift+.5,zf-.09,.15);taillamp(side*1.05,lift+.6,zb+.09,.2,.3);
          flasher(side*.9,lift+2.2,zf-.09,0xff3b1f,side>0?0:PI,.22)}
        break;
      }
      case 'fire':{
        const w=2.45,lift=.45;
        boxy({w,lift,h:2,r:.5,axles:[L/2-1.5,-(L/2-1.3),-(L/2-2.4)],step:{u:L/2-2.5,h:2.15}});
        box(g,glass,0,lift+1.55,zf-.09,w*.88,.8,.02,.05);
        for(const side of [-1,1])box(g,glass,side*(w/2+.004),lift+1.55,zf+1,.01,.75,1.3);
        for(const side of [-1,1]){
          for(let z=-.4;z<L/2-.6;z+=1.2)box(g,steel,side*(w/2+.006),lift+1.05,z,.012,1.3,1.05);
          box(g,white,side*(w/2+.008),lift+.35,0,.012,.12,L-.3);
        }
        for(const side of [-1,1]){box(g,steel,side*.45,lift+2.24,.7,.08,.1,L-1.6);for(const z of [-.6,2.4])box(g,steel,side*.45,lift+2.14,z,.1,.18,.1)}
        for(let z=-L/2+1.5;z<L/2-.2;z+=.45)box(g,steel,0,lift+2.24,z,.9,.06,.06);
        box(g,dark,0,lift+.1,zf-.08,w,.3,.2,.06);
        for(const side of [-1,1]){headlamp(side*.85,lift+.5,zf-.09,.15);taillamp(side*1,lift+.55,zb+.09,.25,.25)}
        flasher(-.45,lift+2.32,zf+.9,0xff2020,0,.4);flasher(.45,lift+2.32,zf+.9,0x2060ff,PI,.4);
        break;
      }
      case 'van':{
        const w=2.2,lift=.4;
        boxy({w,lift,h:2.25,r:.4,axles:[L/2-1.1,-(L/2-1.1)],step:{u:L/2-.95,h:1}});
        for(const sx of [-1,1])box(g,white,sx*(w/2+.005),lift+.45,0,.01,.5,L-.3);
        box(g,glass,0,lift+1.62,zf+.92,w*.84,.95,.04,.03);
        box(g,glass,w/2+.005,lift+1.35,.6,.01,.7,1.6);
        for(let i=0;i<6;i++)box(g,i%2?white:flat(0xff5aa5),w/2+.25,lift+1.85,.6-.8+i*.27+.13,.5,.04,.27);
        const cone=group(g,0,lift+2.65,.6);
        mesh(cone,new T.ConeGeometry(.32,.9,16),paint(0xd99a4e),0,0,0).rotation.x=PI;
        oval(cone,paint(0xff8fc8),0,.5,0,.4);oval(cone,paint(0xfff2d6),0,.85,0,.3);oval(cone,flat(0xd8102a),0,1.15,0,.09);
        box(g,dark,0,lift+.08,zf-.05,w,.24,.18,.06);
        for(const side of [-1,1]){headlamp(side*.75,lift+.55,zf-.09);taillamp(side*.95,lift+.7,zb+.09,.2,.3)}
        break;
      }
      case 'racer':{
        const accent=paint(0xffd21f);
        box(g,body,0,.42,.35,.82,.42,2.6,.16);
        mesh(g,new T.ConeGeometry(.3,1.9,4),body,0,.36,zf+1.05).rotation.set(-PI/2,PI/4,0);
        for(const side of [-1,1])box(g,body,side*.55,.38,.65,.42,.36,1.6,.12);
        box(g,dark,0,.66,.15,.5,.1,.8,.05);
        oval(g,accent,0,.82,.08,.17,.18,.19);
        box(g,dark,0,.84,-.04,.3,.06,.05);
        box(g,body,0,.85,.75,.32,.38,.8,.1);
        box(g,dark,0,.14,zf+.25,1.9,.04,.42);
        for(const side of [-1,1])box(g,body,side*.95,.22,zf+.25,.04,.2,.5);
        box(g,dark,0,1.02,zb-.25,1.05,.05,.4);
        for(const side of [-1,1])box(g,body,side*.53,.85,zb-.25,.04,.42,.5);
        box(g,dark,0,.75,zb-.38,.08,.5,.08);
        const number=mesh(g,new T.PlaneGeometry(.3,.3),label('7',1,1,'#ffffff','#13a36a'),0,.52,zf+.9,false);
        number.rotation.set(-PI/2+.2,0,PI);
        headlamp(0,.3,zf+.05,.06);taillamp(0,.6,zb-.05,.18,.08);
        wheel(.82,zf+.85,.34,.36,true);wheel(-.82,zf+.85,.34,.36,true);
        wheel(.82,zb-.75,.36,.42,false);wheel(-.82,zb-.75,.36,.42,false);
        break;
      }
    }
    // A soft contact shadow keeps the car planted on the road.
    const shade=mesh(g,new T.PlaneGeometry(1,1).rotateX(-PI/2),kit.shadow,0,.012,0,false);
    shade.scale.set(spec.model==='bus'||spec.model==='fire'?3.2:2.4,1,L*1.05);
    kit.batch(g);g.userData.moving=true;
    return {g,wheels,steer,lamps,flashers,spec};
  });
  return (index,s,time,speed,on,turn)=>{
    models.forEach((m,i)=>m.g.visible=i===index);
    const m=models[index];
    for(const w of m.wheels)w.spin.rotation.x=-s/w.r;
    for(const p of m.steer)p.rotation.y=turn;
    for(const l of m.lamps)l.visible=on;
    for(const f of m.flashers){
      const lit=Math.sin(time*11+f.phase)>0;
      f.m.color.set(lit?f.colour:0x1a1a1a);
    }
    return m.spec;
  };
}
