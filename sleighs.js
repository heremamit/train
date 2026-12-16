// The sleigh faces -Z. All three designs share Santa, a gift rack and curved runners.
const sleighs=[
  {name:'North Star',type:'Classic',model:'classic',color:0xcd1431,speed:600},
  {name:'Snow Swan',type:'Winged',model:'wing',color:0x1978d4,speed:740},
  {name:'Gift Express',type:'Rocket',model:'jet',color:0x008b64,speed:920}
];

function buildSleigh(kit,spec){
  const {T,group,scene,mesh,oval,box,paint,flat,enamel,dark,chalk}=kit;
  const {PI,cos,sin}=Math;
  const classic=spec.model==='classic',wing=spec.model==='wing';
  const root=group(scene),sled=group(root),santa=group(sled,0,0,-.12);
  const body=enamel(paint(spec.color,{roughness:.29,metalness:.18}),.12);
  const trim=paint(wing?0xd7faff:0xffb630,{roughness:.26,metalness:.32});
  const red=paint(0xe51a30),fur=paint(0xfffaf2),gold=paint(0xffbd32),green=paint(0x006649);
  const leather=paint(0x492324),skin=paint(0xffae7d),pink=paint(0xfa7661);
  const glow=flat(wing?0x89fcff:0xffeb8c,{side:T.DoubleSide});
  const lamps=[],wings=[],jets=[],legs=[];
  const up=new T.Vector3(0,1,0);
  function rod(g,m,a,b,r,end=r){
    const from=new T.Vector3(...a),to=new T.Vector3(...b);
    const o=mesh(g,new T.CylinderGeometry(end,r,from.distanceTo(to),16),m,...from.clone().lerp(to,.5));
    o.quaternion.setFromUnitVectors(up,to.sub(from).normalize());
    return o;
  }
  function curve(g,m,points,r){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(g,new T.TubeGeometry(path,points.length*5,r,8),m);
  }
  const star=new T.Shape();star.moveTo(0,1);
  for(let j=1;j<10;j++){
    const a=j*PI/5,r=j%2?.48:1;
    star.lineTo(sin(a)*r,cos(a)*r);
  }
  star.closePath();
  const badge=new T.ExtrudeGeometry(star,{depth:.12,bevelEnabled:false});
  // Each rail follows the upper edge of its side panel, from the front scroll to the tail.
  const rim=classic?[[-1.42,1.29],[-1.23,1.39],[-.89,1.08],[.12,1.09],[.88,1.55],[1.57,1.63]]:
    wing?[[-1.65,1.61],[-1.27,1.19],[-.81,1.04],[.14,1.12],[1.02,1.32],[1.68,1.86]]:
    [[-1.52,1.04],[-1.17,1.28],[-.89,1.28],[-.4,1.12],[.36,1.13],[.76,1.47],[1.59,1.47]];
  const profile=new T.Shape();
  profile.moveTo(-1.08,.55);profile.quadraticCurveTo(-1.48,.62,...rim[0]);
  profile.splineThru(rim.slice(1).map(p=>new T.Vector2(...p)));
  profile.lineTo(1.31,.63);profile.lineTo(1.12,.54);profile.closePath();
  const panel=new T.ExtrudeGeometry(profile,{depth:.09,bevelSize:.025,bevelThickness:.022,bevelSegments:2});
  box(sled,body,0,.66,0,1.58,.3,2.57,.14);
  box(sled,body,0,.96,-1.24,1.56,.62,.24,.11).rotation.x=-.29;
  box(sled,body,0,.99,1.28,1.57,.81,.23,.09).rotation.x=.19;
  box(sled,green,0,1.39,.37,1.47,1.08,.26,.12).rotation.x=.13;
  box(sled,leather,0,.94,-.14,1.44,.33,1.11,.11);
  for(const side of [-1,1]){
    const x=side*.78;
    mesh(sled,panel,body,x+.045).rotation.y=-PI/2;
    curve(sled,trim,rim.map(([z,y])=>[x,y,z]),.049);
    curve(sled,trim,[[x,.54,-1.2],[x,.49,-.7],[x,.49,.88],[x,.6,1.34]],.04);
    curve(sled,trim,[[x,.59,-1.59],[x,.71,-1.77],[x,.53,-1.94],[x,.14,-1.64],[x,.1,-1.13],[x,.1,1.22],[x,.19,1.63]],.058);
    for(const z of [-.81,.81])rod(sled,trim,[x,.11,z*1.23],[x,.58,z],.053);
    for(const z of [-.92,0,.91]){
      const pin=mesh(sled,badge,trim,side*.857,.81,z);
      pin.scale.setScalar(z?.136:.207);pin.rotation.y=side*PI/2;
    }
    const lantern=group(sled,side*.64,1.34,-1.34);
    rod(lantern,trim,[0,-.22,0],[0,.17,0],.059);
    lamps.push(oval(lantern,gold,0,0,0,.108,.138,.108));
    for(const dir of [-1,1])rod(lantern,trim,[0,.11*dir,0],[0,.165*dir,0],.109,.069);
    if(wing){
      const fan=group(sled,x,1,.16);wings.push({fan,side});
      for(let i=0;i<6;i++){
        const feather=group(fan,0,0,.13*i);
        feather.rotation.y=-side*(.18+.19*i);
        const span=1.63-i*.116;
        oval(feather,i%2?fur:trim,side*span*.5,.045*i,0,span*.56,.094,.183).rotation.z=side*.18;
      }
    }else if(!classic){
      const motor=group(sled,side*.94,.83,.31);
      rod(motor,body,[0,0,-.82],[0,0,.92],.253,.34);
      oval(motor,trim,0,0,-.82,.252,.252,.4);
      for(const z of [-.78,.47,.89])rod(motor,trim,[0,0,z],[0,0,z+.095],.354);
      rod(motor,dark,[0,0,.99],[0,0,1.15],.31,.26);
      const exhaust=group(motor,0,0,1.15);
      oval(exhaust,flat(0xff7524),0,0,.32,.228,.228,.5);
      oval(exhaust,glow,0,0,.58,.164,.164,.55);jets.push(exhaust);
    }
  }
  // Wrapped gifts occupy the back of the sleigh, below Santa's face in chase view.
  const parcels=[red,paint(0x3873dc),green,paint(0xbb398e),gold];
  for(const [i,[x,y,z,size]] of [[-.37,1.32,.98,.63],[.33,1.35,.98,.67],[-.33,1.9,.94,.49],[.31,1.91,1,.42],[.03,1.57,1.4,.35]].entries()){
    const gift=group(sled,x,y,z),ribbon=i===4?red:gold;
    gift.scale.setScalar(size);gift.rotation.y=.22*sin(i*4);
    box(gift,parcels[i],0,0,0,1,1,1,.05);
    box(gift,ribbon,0,0,0,1.02,1.02,.13);
    box(gift,ribbon,0,0,0,.13,1.025,1.02);
    for(const side of [-1,1])oval(gift,ribbon,side*.135,.57,0,.19,.082,.091).rotation.z=side*.5;
  }

  // Santa's face and hat turn together when he greets the player.
  oval(santa,red,0,1.46,0,.59,.67,.53);
  oval(santa,leather,0,1.34,-.012,.602,.123,.543);
  box(santa,gold,0,1.34,-.542,.267,.176,.034,.015);
  box(santa,leather,0,1.34,-.568,.18,.094,.024);
  const head=group(santa,0,2.22,-.085);
  oval(head,fur,0,-.02,.116,.49,.481,.433);
  oval(head,skin,0,0,-.045,.447,.457,.439);
  oval(head,fur,0,-.292,-.234,.48,.415,.364);
  for(let i=-4;i<=4;i++){
    const a=i*.31;
    oval(head,fur,.4*sin(a),-.309-.252*cos(a),-.29-.137*cos(a),.132,.174,.131);
  }
  oval(head,leather,0,-.228,-.59,.118,.077,.03);
  oval(head,pink,0,-.065,-.544,.122,.097,.108);
  for(const side of [-1,1]){
    oval(head,pink,side*.305,-.075,-.368,.099,.067,.043);
    oval(head,fur,side*.141,-.149,-.574,.18,.078,.08).rotation.z=side*.21;
    oval(head,dark,side*.17,.052,-.453,.046,.063,.035);
    oval(head,chalk,side*.17+.011,.071,-.484,.012);
    oval(head,fur,side*.18,.152,-.435,.104,.033,.029).rotation.z=-side*.16;
    mesh(head,new T.TorusGeometry(.114,.012,8,24),gold,side*.178,.006,-.488).rotation.y=-side*.26;
  }
  rod(head,gold,[-.07,.013,-.515],[.07,.013,-.515],.011);
  const cap=group(head,0,.25,0);
  oval(cap,red,0,.118,0,.465,.387,.462);
  curve(cap,red,[[0,.252,0],[-.25,.417,.057],[-.542,.342,.084],[-.664,.112,.101]],.142);
  oval(cap,fur,-.674,.076,.1,.165);
  for(let i=0;i<18;i++){
    const a=i*PI/9;
    oval(cap,fur,.431*cos(a),0,.434*sin(a)-.021,.132,.118,.129);
  }
  const wave=group(santa,.473,1.76,0);
  rod(wave,red,[0,0,0],[.365,.25,-.128],.179,.154);
  oval(wave,red,.356,.25,-.128,.155);
  rod(wave,red,[.356,.25,-.128],[.418,.566,-.126],.154);
  oval(wave,fur,.412,.549,-.132,.185,.105,.181);
  oval(wave,leather,.427,.747,-.128,.157,.205,.117);
  oval(wave,leather,.299,.698,-.176,.083,.107,.075);
  rod(santa,red,[-.395,1.762,0],[-.57,1.415,-.49],.209,.156);
  oval(santa,fur,-.57,1.42,-.484,.185,.157,.142);
  oval(santa,leather,-.531,1.398,-.636,.148,.155,.156);

  let deer;
  if(classic){
    deer=group(sled,0,1.19,-3.06);
    const chestnut=paint(0x9f5127),cream=paint(0xffdb9c),antler=paint(0x64361d);
    oval(deer,chestnut,0,0,0,.347,.407,.705);
    oval(deer,cream,0,-.174,-.106,.308,.26,.546);
    oval(deer,cream,0,.173,.66,.129,.104,.236).rotation.x=-.54;
    rod(deer,chestnut,[0,.042,-.42],[0,.62,-.644],.314,.198);
    oval(deer,red,0,.346,-.56,.287,.089,.284).rotation.x=-.3;
    oval(deer,gold,0,.221,-.839,.091);
    const face=group(deer,0,.701,-.686);
    oval(face,chestnut,0,0,0,.318,.334,.342);
    oval(face,cream,0,-.092,-.26,.226,.169,.219);
    oval(face,leather,0,-.031,-.453,.117,.084,.078);
    for(const side of [-1,1]){
      oval(face,dark,side*.176,.049,-.269,.051,.071,.047);
      oval(face,chalk,side*.183,.07,-.305,.015);
      oval(face,chestnut,side*.347,.151,.024,.19,.085,.103).rotation.z=side*.44;
      curve(face,antler,[[side*.13,.188,0],[side*.237,.424,.055],[side*.448,.544,.12],[side*.541,.828,.192]],.039);
      for(const [x,y,z] of [[.252,.418,.07],[.436,.552,.118]]){
        rod(face,antler,[side*x,y,z],[side*(x-.047),y+.203,z-.055],.035,.018);
      }
      curve(sled,red,[[side*.68,1.27,-1.31],[side*.46,1.07,-2.37],[side*.272,1.54,-3.615]],.024);
      for(const front of [-1,1]){
        const leg=group(deer,side*.192,-.125,front*.398);
        const knee=group(leg,0,-.361,0);
        rod(leg,chestnut,[0,0,0],[0,-.377,0],.122,.077);
        rod(knee,chestnut,[0,0,0],[0,-.342,0],.079,.056);
        oval(knee,leather,0,-.372,-.02,.09,.088,.105);
        legs.push({leg,knee,front,side});
      }
    }
  }

  // One instanced trail covers both runners. The rider can disable motion.
  const sparks=new T.InstancedMesh(new T.ShapeGeometry(star),glow,48);
  const spark=new T.Object3D();
  sparks.frustumCulled=false;sled.add(sparks);
  let last=0,gait=0;
  return {root,update(d,time,{speed,lights,phase,reduced,view}){
    const t=reduced?0:time,power=speed*3.6/spec.speed;
    gait+=Math.min(.1,t-last)*(4+power*7);last=t;
    santa.visible=phase!=='move'||view!==0;
    sled.position.y=.24+.066*sin(t*2.22);
    head.rotation.y=(speed?0:-.56)+.069*sin(t*1.9);
    wave.rotation.z=-.32+.29*sin(4.4*t);
    lamps.forEach(lamp=>lamp.material=lights?glow:gold);
    wings.forEach(({fan,side})=>fan.rotation.z=side*(.14+.29*sin(gait*.62)));
    jets.forEach(jet=>jet.scale.z=.17+power*(1+.095*sin(t*25)));
    sparks.visible=!reduced;
    for(let i=0;i<sparks.count&&sparks.visible;i++){
      const u=(i/48+gait*.15)%1;
      spark.position.set((i%2?1:-1)*(.78+.28*u*cos(i*7)),.16+u*(.38+.31*sin(i*4)),1.24+u*(1+power*3.6));
      spark.rotation.set(0,i*2.41,gait*.51+i);
      spark.scale.setScalar((.027+.015*(i%4))*sin(PI*u));
      spark.updateMatrix();sparks.setMatrixAt(i,spark.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
    if(deer){
      deer.position.y=1.19+.069*sin(gait)*power;
      for(const {leg,knee,front,side} of legs){
        const step=sin(gait+front*1.18+side*.76);
        leg.rotation.x=-front*(.33+.37*power)+step*.42*power;
        knee.rotation.x=front*(.43+.36*step*power);
      }
    }
  }};
}
