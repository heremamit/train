// Road vehicles for the car ride. Top speeds in km/h, lengths in metres.
// pull is launch acceleration in m/s². eye is the driver's eye height. Each model faces -Z, like the trains.
const autos=[
  {name:'Sunny Hatch',type:'Family',model:'hatch',icon:'hatch',color:0x2f7fe0,speed:190,pull:3.55,tone:420,horn:'beep',length:4.1,eye:1.3},
  {name:'Red Rocket',type:'Sports',model:'sport',icon:'sport',color:0xe0201c,speed:310,pull:8.2,tone:520,horn:'beep',length:4.5,eye:1.05},
  {name:'City Cab',type:'Taxi',model:'taxi',icon:'taxi',color:0xffc21a,speed:185,pull:3.15,tone:400,horn:'beep',length:4.6,eye:1.3},
  {name:'Patrol One',type:'Police',model:'police',icon:'police',color:0xf4f6f8,speed:255,pull:5.8,tone:760,horn:'siren',length:4.7,eye:1.3},
  {name:'Trail Jeep',type:'Jeep',model:'jeep',icon:'jeep',color:0x4a7d3a,speed:170,pull:3.4,tone:300,horn:'beep',length:4.3,eye:1.7},
  {name:'School Bus',type:'Bus',model:'bus',icon:'bus',color:0xffb000,speed:110,pull:1.72,tone:210,horn:'horn',length:9.5,eye:2.4},
  {name:'Fire Engine',type:'Fire',model:'fire',icon:'fire',color:0xd61f1f,speed:125,pull:2.06,tone:640,horn:'siren',length:8.4,eye:2.4},
  {name:'Scoops Van',type:'Ice cream',model:'van',icon:'van',color:0xff9ccf,speed:135,pull:2.28,tone:660,horn:'chime',length:5.4,eye:2.1},
  {name:'Lightning',type:'Race car',model:'racer',icon:'racer',color:0x13a36a,speed:350,pull:11.5,tone:560,horn:'beep',length:4.8,eye:.95}
];

function buildCars(kit,root){
  const {T,group,box,mesh,oval,beam,paint,flat,label,glow,enamel,steel,dark,glass}=kit;
  const PI=Math.PI;
  const {sin,cos,abs,sqrt,max}=Math;
  const rubber=paint(0x13171c,{roughness:.84}),trim=paint(0x242b32,{roughness:.52});
  const alloy=enamel(paint(0xe3e6ea,{metalness:.65,roughness:.26}),.24);
  const tail=flat(0xb91517),amber=flat(0xffa21a),white=paint(0xf6f6f2);
  const chrome=enamel(paint(0xe6ebee,{metalness:.72,roughness:.18}),.4);
  const hub=new T.CylinderGeometry(1,1,1,32).rotateZ(PI/2);
  // Lathe the tyre section, including the rolled shoulders and rain grooves.
  const tyre=new T.LatheGeometry([
    [.58,-.42],[.74,-.51],[.88,-.5],[.97,-.42],[1,-.36],
    ...[-.23,0,.23].flatMap(x=>[[1,x-.023],[.966,x-.018],[.966,x+.018],[1,x+.023]]),
    [1,.36],[.97,.42],[.88,.5],[.74,.51],[.58,.42]
  ].map(p=>new T.Vector2(...p)),40).rotateZ(-PI/2);
  const lip=new T.TorusGeometry(.61,.035,8,40).rotateY(PI/2);
  const plate=label('ALPINE',4,1,'#f7f9f1','#152638');
  const models=[];
  function makeModel(spec){
    const chassis=group(root),g=group(chassis);
    chassis.visible=false;
    const L=spec.length,zf=-L/2,zb=L/2;
    const body=enamel(paint(spec.color,{metalness:.23,roughness:.24}),.18);
    const wheels=[],steer=[],lamps=[],flashers=[];
    const lens=paint(0xd4e4ef,{metalness:.35,roughness:.19,emissive:0xfff5d7});
    const sport=spec.model==='sport',jeep=spec.model==='jeep',race=spec.model==='racer';
    function wheel(x,z,r,w,front){
      const pivot=group(chassis,x,r,z),spin=group(pivot),out=Math.sign(x);
      pivot.userData.moving=true;
      mesh(spin,tyre,rubber).scale.set(w,r,r);
      const disk=(mat,offset,radius,depth)=>mesh(spin,hub,mat,out*w*offset).scale.set(depth*w,r*radius,r*radius);
      disk(trim,0,.61,.84);disk(steel,.423,.49,.02);
      mesh(spin,lip,alloy,out*w*.45).scale.setScalar(r);
      const spokes=jeep?6:race?10:5;
      for(let i=0;i<spokes;i++){
        const a=i*2*PI/spokes;
        for(const d of [-1,1]){
          const t=a+d*.15;
          box(spin,alloy,out*w*.465,r*.36*cos(t),r*.36*sin(t),w*.12,r*.52,r*(sport?.066:.102)).rotation.x=t+d*.21;
        }
      }
      disk(alloy,.47,.21,.15);disk(trim,.553,.12,.02);
      kit.batch(spin);spin.userData.moving=true;
      wheels.push({spin,r});if(front)steer.push(pivot);
    }
    function headlamp(x,y,z,r=.12){
      oval(g,trim,x,y,z,r*1.26,r*1.23,.061);
      oval(g,chrome,x,y,z-.024,r*1.08,r*1.08,.055);
      oval(g,lens,x,y,z-.044,r*.91,r*.91,.05);
      const s=new T.Sprite(glow);s.position.set(x,y,z-.115);s.scale.setScalar(r*5.5);s.visible=false;g.add(s);lamps.push(s);
    }
    function taillamp(x,y,z,w=.3,h=.13){
      box(g,trim,x,y,z,w+.04,h+.04,.056,.022);
      box(g,tail,x,y,z+.025,w,h,.048,.021);
      box(g,amber,x,y+.23*h,z+.051,w*.82,h*.14,.01);
    }
    function flasher(x,y,z,colour,phase,w=.32){
      const m=flat(colour);box(g,m,x,y,z,w,.12,.22,.04);flashers.push({m,colour,phase});
    }
    function badge(text,w,h,x,y,z,angle,bg,fg){
      mesh(g,new T.PlaneGeometry(w,h),label(text,w,h,bg,fg),x,y,z,false).rotation.y=angle;
    }
    function grille(w,h,y,z){
      box(g,rubber,0,y,z,w,h,.055,.025);
      for(let i=1;i<h/.044;i++)box(g,trim,0,y-h/2+i*.044,z-.034,w*.95,.013,.014);
    }
    // Each row follows a contour across the body. Shared vertices keep highlights
    // continuous over the fenders, bonnet and curved windscreen.
    function skin(rows,material){
      const pos=[],idx=[],n=rows[0].length;
      rows.forEach((row,j)=>row.forEach((p,i)=>{
        const a=j*n+i;
        pos.push(...p);
        if(i&&j)idx.push(a-n-1,a-1,a,a-n-1,a,a-n);
      }));
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setIndex(idx);geo.computeVertexNormals();
      mesh(g,geo,material);
    }
    const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
    function saloon({w=1.8,lift=.19,belt=.94,roof=1.46,r=.34,hood=1,screen=1.24,back=-.97,rear=-1.65}){
      const W=w/2,H=L/2,axle=H-(jeep?.76:sport?.87:.8),archR=r+.047;
      const front=hood-screen*(roof-belt),bPost=sport?-.34:-.16;
      const doorEnd=jeep?-1.16:sport?-.84:-1.08;
      const shape=z=>{
        const nose=T.MathUtils.smoothstep(-z,hood,H);
        const end=T.MathUtils.smoothstep(abs(z),H-.52,H);
        const arch=abs(z)-axle;
        const top=belt-(jeep?.035:sport?.15:.145)*nose-.025*end;
        const base=abs(arch)<archR?r+sqrt(archR**2-arch**2):lift;
        const width=W-(jeep?.034:.11)*end+.018*Math.exp(-arch*arch*12);
        return {top,base,width};
      };
      // Build the wheel cutouts into the body, with a recessed black inner liner.
      const spans=[zf,zf+.028,...samples(82,t=>zf+.065+(L-.13)*t),zb-.028,zb];
      for(const z of [-axle,axle]){
        for(const d of [-1,1])spans.push(z+d*archR,z+d*(archR+.002));
        for(const t of samples(26,t=>PI*t))spans.push(z+cos(t)*archR);
      }
      const sections=[...new Set(spans)].sort((a,b)=>a-b);
      const cross=sections.map(z=>{
        const {top,base,width}=shape(z);
        const flank=s=>[[width-.038,base],[width-.015,base+.022],[width-.009,base*.69+top*.31],
          [width,base*.3+top*.7],[width,max(top-.093,base*.25+top*.75)],[width-.012,max(top-.053,base*.13+top*.87)],[width-.042,top-.018],
          [width-.083,top],[width*.73,top+.018],[width*.4,top+.031]].map(([x,y])=>[s*x,y,z]);
        return [...flank(-1),[0,top+.036,z],...flank(1).reverse()];
      });
      skin(cross,body);
      for(const z of [zf,zb]){
        const end=z<0?cross[0]:cross[cross.length-1];
        const centre=end.map(([x])=>[x*.88,lift+.08,z+Math.sign(z)*.035]);
        // Close the ends with a convex fascia and a short return below the bumper.
        const mid=end.map(([x,y])=>[x*.99,y*.7+lift*.3,z+Math.sign(z)*.04]);
        skin(z<0?[centre,mid,end]:[end,mid,centre],body);
      }
      box(g,trim,0,lift+.06,0,w-.48,.16,L-.18,.058);
      for(const z of [-axle,axle])for(const s of [-1,1]){
        wheel(s*(W-.126),z,r,jeep?.295:.245,z<0);
        const arc=samples(30,t=>[s*(W+.018),r+archR*sin(t*PI),z+archR*cos(t*PI)]);
        const inner=arc.map(([,y,z])=>[s*(W-.32),y,z]);
        skin(s>0?[arc,inner]:[inner,arc],rubber);
        const lip=arc.map(([x,y,p])=>[x+s*.007,y+(y-r)*.085,p+(p-z)*.085]);
        skin(s>0?[lip,arc]:[arc,lip],jeep?trim:body);
      }
      // Wrap tinted glazing around the cabin. The roof is narrower than the belt.
      const base=belt+.014,R=W-(jeep?.088:.199);
      const cabin=(side,t,u)=>{
        const width=W-.082+(R-W+.082)*t+.014*sin(t*PI);
        const y=base+(roof-base-.065)*t;
        const a=hood+(front-hood)*t, b=rear+(back-rear)*t;
        return [side*width,y,-a+(a-b)*u];
      };
      for(const s of [-1,1]){
        const panel=(a,b,mat)=>{
          const rows=samples(7,t=>[cabin(s,t,a(t)),cabin(s,t,b(t))]);
          skin(s>0?rows:rows.reverse(),mat);
        };
        const post=t=>(hood+(front-hood)*t-bPost)/(hood-rear+(front-hood-back+rear)*t);
        panel(()=>0,()=>.043,body);panel(()=>.043,t=>post(t)-.026,glass);
        panel(t=>post(t)-.026,t=>post(t)+.026,trim);
        panel(t=>post(t)+.026,()=>.86,glass);panel(()=>.86,()=>1,body);
        beam(g,chrome,cabin(s,0,0),cabin(s,0,1),.024);
        beam(g,body,cabin(s,1,0),cabin(s,1,1),.057);
        const mx=s*(W+.084);
        beam(g,trim,[s*(W-.08),belt,-hood+.22],[mx,belt+.12,-hood+.28],.052);
        oval(g,trim,mx,belt+.12,-hood+.28,.155,.078,.094);
        oval(g,body,mx,belt+.14,-hood+.302,.157,.072,.085);
        oval(g,steel,mx,belt+.12,-hood+.203,.119,.053,.019);
        box(g,jeep?trim:body,s*(W-.01),lift+.022,0,.086,.102,2*(axle-archR),.03);
        for(const u of sport?[hood,doorEnd]:[hood,bPost,doorEnd]){
          const y0=max(lift+.055,shape(-u).base+.03);
          beam(g,trim,[s*(W-.004),y0,-u],[s*W,belt-.084,-u],.009);
          if(u!==hood)box(g,chrome,s*(W+.009),belt-.115,-u-.14,.038,.038,.175,.018);
        }
        taillamp(s*W*.73,belt-.16,zb+.03,.38,.135);
      }
      for(const u of [0,1]){
        const rows=samples(8,t=>samples(20,v=>{
          const [w,y,z]=cabin(1,t,u),x=v*2-1;
          return [w*x,y+.024*(1-x*x),z+(u?1:-1)*(.095-.05*t)*(1-x*x)];
        }));
        skin(u?rows.reverse():rows,glass);
        if(!u){
          for(const d of [-1,1]){
            const x=d*(W-.14);
            beam(g,rubber,[x,base+.025,-hood-.027],[d*.125,base+.038,-hood-.112],.017);
          }
        }
        const [x,y,z]=cabin(1,1,u);
        beam(g,body,[-x,y,z],[x,y,z],.066);
      }
      skin(samples(12,t=>samples(18,v=>{
        const x=2*v-1;
        return [x*(R+.025),roof-.052*x**6-.02*(2*t-1)**4,-front-.042+t*(front-back+.084)];
      })),body);
      const fy=shape(zf).top;
      box(g,trim,0,lift+.035,zf-.015,w-.17,.113,.16,.05);
      box(g,trim,0,lift+.035,zb+.015,w-.17,.113,.16,.05);
      mesh(g,new T.PlaneGeometry(.44,.115),plate,0,lift+.21,zb+.082);
      if(jeep){
        for(let i=-3;i<=3;i++)box(g,rubber,i*.122,.89,zf-.057,.076,.36,.042,.02);
        for(const s of [-1,1])headlamp(s*.655,.92,zf-.048,.153);
      }else{
        grille(sport?1.06:.89,sport?.124:.166,lift+.144,zf-.049);
        grille(.76,.1,fy-.106,zf-.044);
        for(const s of [-1,1]){
          const x=s*W*.668,y=fy-.105;
          const pod=group(g,x,y,zf-.05);pod.rotation.z=s*(sport?.23:.094);
          box(pod,rubber,0,0,0,.418,.138,.072,.035);
          box(pod,chrome,0,0,-.026,.384,.113,.049,.024);
          box(pod,glass,0,0,-.044,.356,.096,.026,.012);
          box(pod,lens,0,-.031,-.06,.336,.023,.016);
          box(pod,amber,s*.171,.012,-.057,.021,.061,.023);
          for(const d of [-1,1])headlamp(x+d*.078,y+.009+d*s*.012,zf-.09,.043);
          box(g,rubber,s*W*.729,lift+.15,zf-.034,.2,.104,.065,.03);
          box(g,lens,s*W*.729,lift+.15,zf-.071,.127,.018,.017);
        }
        beam(g,chrome,[-.39,fy-.146,zf-.086],[.39,fy-.146,zf-.086],.018);
        oval(g,chrome,0,fy-.099,zf-.095,.067,.046,.013);
        oval(g,trim,0,fy-.099,zf-.108,.042,.028,.008);
      }
      mesh(g,new T.PlaneGeometry(.448,.112),plate,0,jeep?.594:(fy+lift)*.5,jeep?zf-.236:zf-.092).rotation.y=PI;
      return roof;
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
    // Tall vehicles: a rounded box outline with arches at the given axles.
    function boxy({w,lift,h,r,axles,step=null}){
      const H=L/2,pts=[[-H+.15,lift]];
      for(const u of [...axles].sort((a,b)=>a-b))pts.push(...arch(u,r,lift,.08));
      pts.push([H-.12,lift],[H,lift+.2]);
      if(step){pts.push([H,lift+step.h-.2],[H-.2,lift+step.h],[step.u,lift+step.h],[step.u-.15,lift+h])}
      else pts.push([H,lift+h-.22],[H-.22,lift+h]);
      pts.push([-H+.22,lift+h],[-H,lift+h-.22],[-H,lift+.2]);
      side(pts,w,body,.072);
      box(g,trim,0,lift+.11,0,w-.72,.31,L-.37);
      const van=spec.model==='van',fire=spec.model==='fire';
      const wind=zf+(van?.9:-.092),bottom=van?1.55:fire?1.6:1.52;
      grille(van?.87:1.23,van?.29:.42,van?.91:1.04,zf-.099);
      mesh(g,new T.PlaneGeometry(.5,.126),plate,0,lift+.1,zf-.2).rotation.y=PI;
      box(g,trim,0,bottom+.44,wind-.012,.045,.92,.029);
      for(const d of [-1,1]){
        const x=d*(w/2+.21);
        beam(g,trim,[d*(w/2-.03),2.24,wind+.32],[x,2.2,wind+.18],.046);
        box(g,rubber,x,2.04,wind+.18,.18,.34,.115,.046);
        beam(g,rubber,[d*.78,bottom+.05,wind-.055],[d*.14,bottom+.22,wind-.055],.029);
        box(g,amber,d*(w/2-.2),1.205,zf-.1,.173,.064,.034);
        for(let z=zf+(van?1.33:.32);z<zb;z+=1.5)box(g,amber,d*(w/2+.015),lift+h-.1,z,.04,.064,.124);
      }
      for(const u of axles)for(const sx of [-1,1])wheel(sx*(w/2-.17),-u,r,.32,u>0);
    }
    switch(spec.model){
      case 'hatch':saloon({hood:.92,screen:1.2,back:-1.42,rear:-1.855,roof:1.48});break;
      case 'sport':{
        saloon({w:1.92,lift:.137,belt:.854,roof:1.21,r:.345,hood:.93,screen:2.27,back:-.69,rear:-1.69});
        for(const side of [-1,1])box(g,dark,side*.6,.91,zb-.25,.06,.32,.08);
        box(g,body,0,1.04,zb-.25,1.8,.05,.34,.02);
        box(g,dark,0,.42,zb+.02,1.2,.1,.08);
        break;
      }
      case 'taxi':{
        const roof=saloon({});
        box(g,amber,0,roof+.12,.3,.7,.2,.3,.05);
        const sign=mesh(g,new T.PlaneGeometry(.6,.17),label('TAXI',3.5,1,'#ffb000','#1b1b1b'),0,roof+.12,.14,false);
        sign.rotation.y=PI;
        for(const d of [-1,1]){
          box(g,white,d*.908,.627,0,.014,.16,2.12);
          for(let j=0;j<26;j++)box(g,trim,d*.918,.588+(j%2)*.078,j*.08-1,.012,.079,.081);
        }
        break;
      }
      case 'police':{
        const roof=saloon({}),stripe=paint(0x153f86);
        for(const d of [-1,1]){
          badge('POLICE',1.16,.28,d*.92,.59,0,d*PI/2,'#143b87','#ffffff');
          for(const z of [-.84,.84])box(g,stripe,d*.912,.59,z,.017,.24,.51);
        }
        box(g,dark,0,roof+.04,.25,1.1,.06,.3);
        flasher(-.3,roof+.12,.25,0xff2020,0);flasher(.3,roof+.12,.25,0x2060ff,PI);
        break;
      }
      case 'jeep':{
        const roof=saloon({w:1.9,lift:.33,belt:1.22,roof:1.9,r:.44,hood:.95,screen:.35,back:-1.9,rear:-2.02});
        for(const z of [-.4,.4,1.2])box(g,dark,0,roof+.06,z,1.6,.05,.06);
        for(const side of [-1,1])box(g,dark,side*.7,roof+.03,.4,.06,.08,2.2);
        const spare=group(g,0,1.02,zb+.18);mesh(spare,hub,rubber).scale.set(.24,.4,.4);spare.rotation.y=PI/2;
        mesh(spare,hub,alloy,.03).scale.set(.2,.24,.24);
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
        for(const d of [-1,1]){
          box(g,trim,d*1.27,1.48,zf+.72,.058,2.07,.91);
          for(const z of [.515,.925])for(const y of [1.02,1.992])
            box(g,glass,d*1.305,y,zf+z,.021,.878,.36);
          box(g,trim,d*1.268,2.03,.5,.016,.038,L-2.36);
          badge('ALPINE SCHOOL',2.45,.28,d*1.269,1.323,.2,d*PI/2,'#fbb214','#16191c');
        }
        box(g,glass,0,2,zb+.08,2.14,.79,.02);
        const sign=mesh(g,new T.PlaneGeometry(1.4,.28),label('SCHOOL BUS',5,1,'#1b1b1b','#ffcc33'),0,lift+2.2,zf-.1,false);sign.rotation.y=PI;
        box(g,dark,0,lift+.1,zf-.08,w,.28,.2,.06);box(g,dark,0,lift+.1,zb+.08,w,.28,.2,.06);
        for(const side of [-1,1]){headlamp(side*.9,lift+.5,zf-.09,.15);taillamp(side*1.05,lift+.6,zb+.09,.2,.3);
          flasher(side*.9,lift+2.2,zf-.09,0xff3b1f,side>0?0:PI,.22)}
        break;
      }
      case 'fire':{
        const w=2.45,lift=.45;
        boxy({w,lift,h:2,r:.5,axles:[L/2-1.5,-(L/2-1.3),-(L/2-2.56)],step:{u:L/2-2.5,h:2.15}});
        box(g,glass,0,lift+1.55,zf-.09,w*.88,.8,.02,.05);
        for(const side of [-1,1])box(g,glass,side*(w/2+.004),lift+1.55,zf+1,.01,.75,1.3);
        for(const side of [-1,1]){
          for(let z=-.93;z<L/2-.5;z+=1.26){
            box(g,trim,side*1.231,1.675,z,.018,1.17,1.22);
            box(g,steel,side*1.248,1.68,z,.022,1.08,1.15);
            for(let j=0;j<13;j++)box(g,kit.iron,side*1.265,1.2+j*.079,z,.015,.012,1.14);
            box(g,dark,side*1.278,1.255,z,.02,.05,.4);
          }
          badge('FIRE',1.1,.282,side*1.249,1.383,zf+1.12,side*PI/2,'#ad1516','#ffffff');
          box(g,white,side*(w/2+.008),lift+.62,0,.012,.087,L-.3);
        }
        for(const side of [-1,1]){box(g,steel,side*.45,lift+2.24,.7,.08,.1,L-1.6);for(const z of [-.6,2.4])box(g,steel,side*.45,lift+2.14,z,.1,.18,.1)}
        for(let z=-L/2+1.5;z<L/2-.2;z+=.45)box(g,steel,0,lift+2.24,z,.9,.06,.06);
        box(g,dark,0,lift+.1,zf-.08,w,.3,.2,.06);
        for(const side of [-1,1]){headlamp(side*.85,lift+.5,zf-.09,.15);taillamp(side*1,lift+.55,zb+.09,.25,.25)}
        badge('FIRE RESCUE',1.4,.22,0,1.417,zf-.095,PI,'#ae1516','#ffffff');
        for(const d of [-1,1])box(g,steel,d*.45,2.94,.7,.076,.072,L-1.6);
        for(let z=-2.4;z<4;z+=.6)for(const d of [-1,1])
          beam(g,steel,[d*.45,2.68,z],[d*.45,2.94,z+.3],.043);
        flasher(-.45,lift+2.32,zf+.9,0xff2020,0,.4);flasher(.45,lift+2.32,zf+.9,0x2060ff,PI,.4);
        break;
      }
      case 'van':{
        const w=2.2,lift=.4;
        boxy({w,lift,h:2.25,r:.4,axles:[L/2-1.1,-(L/2-1.1)],step:{u:L/2-.95,h:1}});
        for(const d of [-1,1]){
          box(g,white,d*1.114,1.119,.46,.026,.292,L-1.24);
          box(g,glass,d*1.114,1.943,-1.065,.022,.85,.9);
          badge('SCOOPS',1.28,.25,d*1.14,1.128,.68,d*PI/2,'#fff7e5','#c12365');
          box(g,chrome,d*1.116,1.325,-.746,.042,.048,.211);
        }
        box(g,glass,0,lift+1.62,zf+.92,w*.84,.95,.04,.03);
        box(g,glass,w/2+.005,lift+1.35,.6,.01,.7,1.6);
        for(let i=0;i<6;i++)box(g,i%2?white:flat(0xff5aa5),w/2+.25,lift+1.85,.6-.8+i*.27+.13,.5,.04,.27);
        const cone=group(g,0,lift+2.56,.6);cone.scale.setScalar(.78);
        mesh(cone,new T.ConeGeometry(.32,.9,16),paint(0xd99a4e),0,0,0).rotation.x=PI;
        oval(cone,paint(0xff8fc8),0,.5,0,.4);oval(cone,paint(0xfff2d6),0,.85,0,.3);oval(cone,flat(0xd8102a),0,1.15,0,.09);
        box(g,dark,0,lift+.08,zf-.05,w,.24,.18,.06);
        for(const side of [-1,1]){headlamp(side*.75,lift+.55,zf-.09);taillamp(side*.95,lift+.7,zb+.09,.2,.3)}
        break;
      }
      case 'racer':{
        const accent=paint(0xffd21f);
        box(g,body,0,.42,.35,.82,.42,2.6,.16);
        const nose=new T.CylinderGeometry(.118,.34,1.99,16).rotateX(-PI/2);
        mesh(g,nose,body,0,.39,zf+1.137).scale.y=.67;
        box(g,trim,0,.148,.57,1.53,.055,2.37);
        for(const d of [-1,1]){
          for(const z of [zf+.85,zb-.75])for(const y of [.24,.48])for(const a of [-1,1])
            beam(g,trim,[0,y,z+a*.47],[d*.8,.348,z],.04);
          box(g,accent,d*.775,.477,.67,.027,.034,1.35);
          badge('7',.233,.188,d*.796,.355,.554,d*PI/2,'#ffffff','#115035');
          box(g,dark,d*.54,.376,-.148,.297,.178,.024,.01);
          beam(g,trim,[d*.3,.674,.45],[0,.873,-.248],.039);
          box(g,accent,d*.58,.216,zf+.342,.73,.043,.154).rotation.x=-.2;
        }
        beam(g,trim,[0,.52,-.25],[0,.873,-.248],.04);
        for(const side of [-1,1])box(g,body,side*.55,.38,.65,.42,.36,1.6,.12);
        box(g,dark,0,.66,.15,.5,.1,.8,.05);
        oval(g,accent,0,.82,.08,.17,.18,.19);
        oval(g,glass,0,.861,-.017,.164,.069,.137);
        box(g,body,0,.85,.75,.32,.38,.8,.1);
        box(g,dark,0,.14,zf+.25,1.9,.04,.42);
        for(const side of [-1,1])box(g,body,side*.95,.22,zf+.25,.04,.2,.5);
        box(g,dark,0,1.02,zb-.25,1.05,.05,.4);
        for(const side of [-1,1])box(g,body,side*.53,.85,zb-.25,.04,.42,.5);
        box(g,dark,0,.75,zb-.38,.08,.5,.08);
        const number=mesh(g,new T.PlaneGeometry(.3,.3),label('7',1,1,'#ffffff','#13a36a'),0,.542,zf+.9,false);
        number.rotation.set(-PI/2+.2,0,PI);
        headlamp(0,.3,zf+.05,.06);taillamp(0,.6,zb-.05,.18,.08);
        wheel(.82,zf+.85,.34,.36,true);wheel(-.82,zf+.85,.34,.36,true);
        wheel(.82,zb-.75,.36,.42,false);wheel(-.82,zb-.75,.36,.42,false);
        break;
      }
    }
    // A soft contact shadow keeps the car planted on the road.
    const shade=mesh(chassis,new T.PlaneGeometry(1,1).rotateX(-PI/2),kit.shadow,0,.012,0,false);
    shade.scale.set(spec.model==='bus'||spec.model==='fire'?3.2:2.4,1,L*1.05);
    kit.batch(g);g.userData.moving=true;
    const bounds=new T.Box3().setFromObject(g);
    const wheelbase=max(...wheels.map(w=>w.spin.parent.position.z))-steer[0].position.z;
    return {chassis,g,wheels,steer,lamps,flashers,spec:{...spec,height:bounds.max.y,wheelbase},lens};
  }
  return (index,s,time,speed,on,curvature,acceleration,reduced)=>{
    models[index]??=makeModel(autos[index]);
    models.forEach((m,i)=>m.chassis.visible=i===index);
    const m=models[index];
    const turn=Math.atan(m.spec.wheelbase*curvature);
    // Only the sprung body pitches under braking and rolls through a bend.
    const bank=T.MathUtils.clamp(speed*speed*curvature,-8,8);
    m.g.rotation.z=reduced?0:-bank*.004;
    m.g.rotation.x=reduced?0:acceleration*.021/m.spec.length;
    tail.color.set(acceleration<-1?0xff3124:on?0xe12012:0x931417);
    for(const w of m.wheels)w.spin.rotation.x=-s/w.r;
    for(const p of m.steer)p.rotation.y=turn;
    m.lens.emissiveIntensity=on?2:.08;
    for(const l of m.lamps)l.visible=on;
    for(const f of m.flashers){
      const lit=Math.sin(time*11+f.phase)>0;
      f.m.color.set(lit?f.colour:0x1a1a1a);
    }
    return m.spec;
  };
}

// The wheel turns about its column while the camera can look around.
function buildDashboard(kit,camera){
  const {T,group,mesh,box,oval,beam,rubber,steel,dark,flat}=kit;
  const wheel=group(camera,0,-.363,-.76);
  wheel.rotation.x=-.38;
  mesh(wheel,new T.TorusGeometry(.218,.023,14,56),rubber,0,0,0,false);
  mesh(wheel,new T.TorusGeometry(.2,.003,6,56),steel,0,0,.009,false);
  box(wheel,flat(0xf1cc74),0,.218,0,.015,.047,.049,.004);
  for(const d of [-1,1]){
    oval(wheel,rubber,d*.209,.043,0,.029,.061,.027);
    beam(wheel,dark,[d*.038,.01,0],[d*.206,.048,0],.056,.036);
    beam(wheel,steel,[d*.061,-.017,.012],[d*.191,.013,.012],.008,.016);
    beam(wheel,dark,[0,-.041,0],[d*.056,-.213,0],.032,.035);
    for(let j=0;j<3;j++)box(wheel,steel,d*(.105+j*.023),.027+j*.004,.02,.011,.013,.006);
  }
  oval(wheel,dark,0,0,.008,.093,.078,.045);
  mesh(wheel,new T.TorusGeometry(.03,.004,8,24),steel,0,0,.052,false);
  kit.batch(wheel);
  wheel.traverse(o=>o.castShadow=false);
  return wheel;
}
