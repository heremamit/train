// Riders face -Z. The broom handle is the local origin and the pivot for banking.
const broomRiders=[
  {name:'Mira',type:'Starlight',speed:620,color:0x7637c8,scarf:0x16c6be,skin:0xc4774c,hair:0x802e13,style:'curls'},
  {name:'Kavi',type:'Sunbeam',speed:540,color:0x008375,scarf:0xffb21b,skin:0x8f482d,hair:0x25172a,style:'short'},
  {name:'Pip',type:'Firefly',speed:740,color:0xdf385f,scarf:0x389aff,skin:0xffbc86,hair:0xffb240,style:'braids'}
];

function buildBroom(kit,spec){
  const {T,scene,group,mesh,paint,flat,oval,dark,chalk}=kit;
  const {PI,sin,cos}=Math;
  const root=group(scene),rider=group(root),head=group(rider,0,.96,-.26);
  const coat=paint(spec.color,{emissive:spec.color,emissiveIntensity:.09});
  const scarf=paint(spec.scarf),skin=paint(spec.skin),hair=paint(spec.hair);
  const gold=paint(0xffbf32,{metalness:.32,roughness:.31}),leather=paint(0x57291a);
  const trousers=paint(0x29213c),wood=paint(0x8c4524),glow=flat(0xffeb8b);
  const up=new T.Vector3(0,1,0);
  function taper(parent,mat,a,b,r1,r2=r1){
    const start=new T.Vector3(...a),end=new T.Vector3(...b);
    const part=mesh(parent,new T.CylinderGeometry(r2,r1,start.distanceTo(end),16),mat,...start.clone().lerp(end,.5));
    part.quaternion.setFromUnitVectors(up,end.sub(start).normalize());
    return part;
  }
  function cord(parent,mat,points,r){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(parent,new T.TubeGeometry(path,16,r,8),mat);
  }
  // A lacquered handle, brass ferrule and curved strands of bundled straw.
  const straw=[paint(0xcd7821),paint(0xffbc44),paint(0x9e4916)];
  cord(rider,wood,[[0,.16,-1.56],[0,.07,-.82],[0,0,0],[0,0,.86]],.06);
  for(const z of [-1.43,-1.36,.64,.74,.84]){
    const y=z<0?.14:0,r=z<0?.077:.125;
    taper(rider,gold,[0,y,z],[0,y,z+.06],r);
  }
  const crystal=mesh(rider,new T.OctahedronGeometry(.108),glow,0,.16,-1.56);
  taper(rider,straw[0],[0,0,.77],[0,0,1.44],.095,.235);
  taper(rider,straw[0],[0,0,1.44],[0,.12,1.92],.235,.05);
  for(let i=0;i<19;i++){
    const a=i*2*PI/19,x=sin(a),y=cos(a);
    cord(rider,straw[i%3],[[.067*x,.067*y,.86],[.22*x,.21*y,1.25],[.24*x,.23*y+.04,1.57],
      [.09*x,.09*y+.18,1.91+.12*sin(7*i)]],.038);
  }
  taper(rider,coat,[0,.06,.08],[0,.62,-.2],.31,.225);
  taper(rider,gold,[0,.06,.08],[0,.093,.063],.315,.31);
  taper(rider,leather,[0,.25,-.017],[0,.335,-.058],.29,.28);
  oval(rider,scarf,0,.637,-.213,.292,.127,.288);
  oval(rider,gold,0,.59,-.48,.072,.078,.035);
  for(const side of [-1,1]){
    const knee=[side*.256,-.145,-.235],ankle=[side*.244,-.54,.15];
    taper(rider,trousers,[side*.137,.119,.04],knee,.15,.117);
    oval(rider,trousers,...knee,.119);
    taper(rider,leather,knee,ankle,.121,.092);
    taper(rider,wood,knee,[side*.255,-.22,-.162],.143,.135);
    oval(rider,leather,side*.244,-.558,.08,.113,.11,.196).rotation.x=-.41;
    const shoulder=[side*.202,.527,-.235],elbow=[side*.304,.32,-.485];
    const hand=[side*.052,.096,-.786+side*.09];
    oval(rider,coat,...shoulder,.135);
    taper(rider,coat,shoulder,elbow,.13,.112);
    oval(rider,coat,...elbow,.113);
    taper(rider,skin,elbow,hand,.087,.069);
    taper(rider,gold,elbow,[side*.266,.283,-.534],.119,.118);
    oval(rider,skin,...hand,.098,.096,.101);
  }
  oval(head,skin,0,0,0,.36,.358,.34);
  oval(head,hair,0,.087,.101,.397,.345,.338);
  const eyes=[],blush=paint(0xe27865);
  for(const side of [-1,1]){
    oval(head,skin,side*.345,-.047,.005,.067,.084,.057);
    oval(head,gold,side*.37,-.125,.005,.03);
    const eye=group(head,side*.132,0,-.33);eyes.push(eye);
    oval(eye,chalk,0,.001,.029,.073,.089,.038);
    oval(eye,dark,0,0,0,.05,.068,.023);
    oval(eye,chalk,.013,.029,-.02,.014);
    oval(head,hair,side*.135,.128,-.296,.075,.017,.018).rotation.z=side*.13;
    oval(head,blush,side*.208,-.102,-.262,.056,.023,.013).rotation.y=-side*.62;
    if(spec.style==='braids')for(let i=0;i<5;i++){
      oval(head,hair,side*(.34+.026*sin(i*4)),-.095*i,.122+.08*i,.096-i*.009,.106,.098);
    }
  }
  oval(head,skin,0,-.064,-.333,.044,.036,.038);
  cord(head,leather,[[-.094,-.13,-.303],[0,-.174,-.302],[.094,-.13,-.303]],.014);
  for(let i=0;i<16;i++){
    const a=i*PI/8,r=spec.style==='curls'?.126:.092;
    oval(head,hair,.312*sin(a),.096+.126*cos(a)+.018*sin(5*a),-.285*cos(a),r,r*1.17,r);
  }
  // Sweep the tip of the hat backwards while keeping the brim level.
  const hat=group(head,0,.253,0);
  hat.rotation.x=.055;
  hat.rotation.z=spec.style==='braids'?-.12:.04;
  oval(hat,gold,0,0,0,.645,.042,.645);
  oval(hat,coat,0,.014,0,.64,.065,.64);
  const profile=[[.43,0],[.38,.17],[.29,.36],[.22,.56],[.147,.73],[.081,.824],[.04,.885],[0,.94]];
  const crown=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),36);
  const pos=crown.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i);
    pos.setZ(i,pos.getZ(i)+.81*y**4);
    pos.setX(i,pos.getX(i)-.29*y**3);
    pos.setY(i,y-2.5*Math.max(0,y-.69)**2);
  }
  crown.computeVertexNormals();mesh(hat,crown,coat);
  if(spec.style==='short')hat.scale.set(.84,1.15,.84);
  taper(hat,leather,[0,.06,0],[0,.161,0],.425,.402);
  const star=new T.Shape();star.moveTo(0,1);
  for(let j=1;j<10;j++){
    const a=j*PI/5,r=j%2?.46:1;
    star.lineTo(sin(a)*r,cos(a)*r);
  }
  star.closePath();
  const pin=mesh(hat,new T.ExtrudeGeometry(star,{depth:.2,bevelEnabled:false}),gold,.171,.129,-.388);
  pin.scale.setScalar(.132);pin.rotation.y=-.42;
  // Animate each scarf joint relative to the preceding one, keeping the collar fixed.
  const folds=[];
  let joint=group(rider,.078,.645,-.04);
  for(let i=0;i<9;i++){
    folds.push(joint);
    oval(joint,i===7?gold:scarf,0,0,.1,.121,.046,.152);
    joint=group(joint,0,0,.173);
  }
  const sparks=new T.InstancedMesh(new T.ShapeGeometry(star),glow,32);
  glow.side=T.DoubleSide;sparks.frustumCulled=false;rider.add(sparks);
  const spark=new T.Object3D();
  // Integrate the wind speed so boosting never jumps the scarf or star trail.
  let last=0,wind=0;
  return {root,update(d,time,{speed,lights,reduced}){
    const t=reduced?0:time,power=speed*3.6/spec.speed;
    wind+=Math.min(.1,t-last)*power;last=t;
    rider.position.y=1.08+.066*sin(t*2.6);
    head.rotation.y=speed?.09*sin(t*1.8):-.57+.09*sin(t*1.4);
    head.rotation.x=.035*sin(t*2.1);
    eyes.forEach(eye=>eye.scale.y=1-.95*Math.max(0,1-Math.abs(t%4-3)*11));
    folds.forEach((fold,i)=>{
      fold.rotation.x=(i===0?.075*(1-power):0)+.13*sin(4*(t+wind)-i*.87);
      fold.rotation.y=.063*cos(t*3-i*.77);
    });
    crystal.material=lights?glow:gold;
    for(let i=0;i<sparks.count;i++){
      const u=(i/32+t*.48+wind)%1,a=i*2.4+u*2;
      const r=(.15+u*.39)*(.6+.4*sin(i*7));
      spark.position.set(cos(a)*r,sin(a)*r+.11+u*.19,1.39+u*(1.1+power*3.6));
      spark.rotation.set(0,sin(i)*1.4,a+t);
      spark.scale.setScalar((.02+.039*(i%4)/3)*sin(PI*u));
      spark.updateMatrix();sparks.setMatrixAt(i,spark.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
  }};
}

// Three grass runways end in illuminated landing circles. Passengers leave
// through a portal at the same spot where the plane would have its stairs.
function broomFields(kit,names,length,spacing,boardingArea){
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
