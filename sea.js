// The sea route: a coral reef around a glass tube on the seabed, with
// realistic light, sea life and the underside of the waves.
function createSea(k){
  const {T,scene,camera,draw,paint,flat,mesh,group,box,along,strip,onTrack,xAt,yaw,height,coastAt,localAt,
    length,names,diveLo,diveHi,seaLevel,sky,sun,sky_light,stars,water,surfaces,concrete,steel,weather}=k;
  const {sin,cos,PI,abs,min,max,pow,sqrt,atan2}=Math,V=T.Vector3;
  const smooth=T.MathUtils.smoothstep;
  let seed=4242;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  const noise=(x,y,z)=>sin(x*1.7+sin(y*2.3+z*1.1)*1.3)*cos(y*1.9+sin(z*2.7+x*.7))*.5+sin(z*3.1+x*2.2-y*1.4)*.25;

  // Shared shader pieces: caustics, swimming, flapping and swaying.
  const U={time:{value:0},caustic:{value:0},surface:{value:seaLevel}};
  const causticGLSL=`
uniform float seaTime,causticAmount,seaSurface;
varying vec3 vSeaPos;varying float vSeaUp;
float seaCaustic(vec2 q){
  vec2 p=mod(q,6.28318)-250.;
  float t=seaTime*.55;vec2 i=p;float c=1.;
  for(int n=0;n<4;n++){
    float tt=t*(1.-3.5/float(n+1));
    i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
    c+=1./length(vec2(p.x/(sin(i.x+tt)/.005),p.y/(cos(i.y+tt)/.005)));
  }
  c/=4.;c=1.17-pow(c,1.4);
  return pow(abs(c),8.);
}
`;
  function seaMaterial(mat,opts={}){
    const {caustics=true,swim=false,flap=false,sway=0,fresnel=false}=opts;
    mat.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,{seaTime:U.time,causticAmount:U.caustic,seaSurface:U.surface});
      let bend='';
      if(swim)bend+=`
float seaPhase=seaSwim.x+seaTime*seaSwim.y;
float seaBend=smoothstep(.3,-.8,position.z);
transformed.x+=sin(seaPhase-position.z*4.6)*seaBend*seaBend*.16+sin(seaPhase)*.025*max(position.z,0.);`;
      if(flap)bend+=`
transformed.y+=sin(seaTime*1.1+seaSwim.x-abs(position.x)*1.2)*pow(abs(position.x),1.6)*.2;`;
      if(sway)bend+=`
vec4 seaRoot=vec4(0.,0.,0.,1.);
#ifdef USE_INSTANCING
seaRoot=instanceMatrix*seaRoot;
#endif
float seaLift=max(position.y,0.);
transformed.x+=sin(seaTime*1.1+seaRoot.x*.31+seaRoot.z*.23)*seaLift*seaLift*${sway.toFixed(3)};
transformed.z+=cos(seaTime*.83+seaRoot.x*.19-seaRoot.z*.29)*seaLift*seaLift*${(sway*.6).toFixed(3)};`;
      sh.vertexShader='uniform float seaTime;\nvarying vec3 vSeaPos;varying float vSeaUp;\n'+(swim||flap?'attribute vec2 seaSwim;\n':'')+
        sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+bend)
        .replace('#include <project_vertex>',`#include <project_vertex>
vec4 seaW=vec4(transformed,1.);vec3 seaN=objectNormal;
#ifdef USE_INSTANCING
seaW=instanceMatrix*seaW;seaN=mat3(instanceMatrix)*seaN;
#endif
seaW=modelMatrix*seaW;vSeaPos=seaW.xyz;vSeaUp=normalize(mat3(modelMatrix)*seaN).y;`);
      let finish='';
      if(caustics)finish+=`
float seaDepth=seaSurface-vSeaPos.y;
float seaC=seaCaustic(vSeaPos.xz*1.6+vec2(vSeaPos.y*.4))*causticAmount*smoothstep(.3,2.5,seaDepth)*clamp(vSeaUp*.85+.15,0.,1.);
outgoingLight+=diffuseColor.rgb*clamp(seaC,0.,1.5)*vec3(.8,.97,1.)*1.4;`;
      if(fresnel)finish+=`
float seaRim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
diffuseColor.a=clamp(diffuseColor.a*(.45+seaRim*5.),0.,.8);
outgoingLight+=seaRim*vec3(.22,.36,.42);`;
      sh.fragmentShader=causticGLSL+sh.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey=()=>'sea'+JSON.stringify(opts);
    return mat;
  }

  // Merge simple shapes into one geometry with vertex colours.
  function merged(parts){
    const pos=[],nor=[],col=[],c=new T.Color();
    for(const [geo,matrix,colour] of parts){
      const g=(geo.index?geo.toNonIndexed():geo.clone());
      if(matrix)g.applyMatrix4(matrix);
      const p=g.attributes.position,n=g.attributes.normal;
      for(let i=0;i<p.count;i++){
        pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));
        if(typeof colour==='function')colour(c,p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i));else c.set(colour);
        col.push(c.r,c.g,c.b);
      }
    }
    const out=new T.BufferGeometry();
    out.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    out.setAttribute('color',new T.Float32BufferAttribute(col,3));
    return out;
  }
  const at=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V(sx,sy,sz));
  const tint=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);

  // Sand: grains and wave ripples.
  const sandMap=draw(256,256,(c,w,h)=>{
    c.fillStyle='#cdbb94';c.fillRect(0,0,w,h);
    for(let i=0;i<16000;i++){
      c.fillStyle=rand()>.5?'#fff6dc22':'#5e4a2a22';
      c.fillRect(rand()*w,rand()*h,1+rand()*2,1+rand()*2);
    }
    for(let i=0;i<40;i++){
      c.fillStyle=rand()>.5?'#8e7a5a30':'#efe2c030';
      c.beginPath();c.arc(rand()*w,rand()*h,1+rand()*3,0,PI*2);c.fill();
    }
  });
  const rippleHeight=(x,y)=>{
    const a=PI*2/256;
    return sin((x+9*sin(y*a*2)+4*sin(y*a*5+x*a))*a*7)*(.6+.4*sin(y*a*3+x*a*2))+.2*sin((x*.3+y)*a*17);
  };
  const sandNormals=draw(256,256,(c,w,h)=>{
    const img=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=rippleHeight(x+1,y)-rippleHeight(x-1,y),dy=rippleHeight(x,y+1)-rippleHeight(x,y-1);
      const k=(y*w+x)*4,s=1.6,len=sqrt(dx*dx*s*s+dy*dy*s*s+1);
      img.data[k]=128-dx*s/len*127;img.data[k+1]=128-dy*s/len*127;img.data[k+2]=255/len;img.data[k+3]=255;
    }
    c.putImageData(img,0,0);
  });
  sandNormals.colorSpace=T.NoColorSpace;
  for(const t of [sandMap,sandNormals])t.wrapS=t.wrapT=T.RepeatWrapping;
  sandNormals.repeat.set(.45,.45);
  const sand=seaMaterial(paint(0xffffff,{map:sandMap,normalMap:sandNormals,normalScale:new T.Vector2(.5,.5),roughness:1}));

  // Reef pieces are built once and placed with instancing.
  const vertex=seaMaterial(new T.MeshStandardMaterial({vertexColors:true,roughness:.85}));
  const swayCoral=seaMaterial(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}),{sway:.12});
  const grassPaint=seaMaterial(new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}),{sway:.3});
  const rockGeo=(()=>{
    const g=new T.IcosahedronGeometry(1,4),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const v=new V().fromBufferAttribute(p,i),n=1+.28*noise(v.x*1.6,v.y*1.6,v.z*1.6)+.12*noise(v.x*4.3,v.y*4.3,v.z*4.3)+.05*noise(v.x*11,v.y*11,v.z*11);
      v.multiplyScalar(n);v.y=max(v.y,-.35);p.setXYZ(i,v.x,v.y*.7,v.z);
    }
    g.computeVertexNormals();
    return merged([[g,null,(c,x,y,z,nx,ny,nz)=>{
      const top=smooth(ny,.3,.85),spot=.5+.5*noise(x*4,y*4,z*4),fleck=.5+.5*noise(x*13,y*13,z*13);
      c.set(0x5e5850).lerp(new T.Color(0x8a7d6c),spot*.7).lerp(new T.Color(0xa77f86),smooth(fleck,.6,.85)*.6).lerp(new T.Color(0x6a6c42),top*smooth(spot,.3,.7)*.55);
    }]]);
  })();
  const brainGeo=(()=>{
    const g=new T.SphereGeometry(1,40,24,0,PI*2,0,PI*.62),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const v=new V().fromBufferAttribute(p,i);
      const groove=abs(sin(v.x*11+sin(v.z*7)*2.4+sin(v.y*9)*1.4));
      v.multiplyScalar(1-.035*(1-groove)+.05*noise(v.x*2,v.y*2,v.z*2));p.setXYZ(i,v.x,v.y*.72-.2,v.z);
    }
    g.computeVertexNormals();
    return merged([[g,null,(c,x,y,z)=>{
      const groove=abs(sin(x*11+sin(z*7)*2.4+sin((y+.2)/.72*9)*1.4));
      c.setScalar(.55+.45*smooth(groove,.15,.6));
    }]]);
  })();
  function branchingGeo(variant){
    seed=900+variant*77;
    const parts=[],cyl=new T.CylinderGeometry(.7,1,1,6,1);
    const grow=(from,dir,len,r,depth)=>{
      const to=from.clone().addScaledVector(dir,len),mid=from.clone().lerp(to,.5);
      const q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir);
      parts.push([cyl,new T.Matrix4().compose(mid,q,new V(r,len,r)),(c)=>c.setScalar(.55+depth*.11)]);
      if(depth>=4){parts.push([cyl,new T.Matrix4().compose(to,q,new V(r*.8,r*1.5,r*.8)),c=>c.setRGB(1.3,1.25,1.2)]);return}
      const kids=2+(rand()<.35?1:0);
      for(let i=0;i<kids;i++){
        const a=rand()*PI*2,spread=.3+rand()*.35;
        const d=dir.clone().add(new V(cos(a)*spread,0,sin(a)*spread)).add(new V(0,.45,0)).normalize();
        grow(to,d,len*(.75+rand()*.2),r*.8,depth+1);
      }
    };
    for(let i=0;i<5;i++){
      const a=i*1.26+rand(),lean=.25+rand()*.35;
      grow(new V(cos(a)*.12,-.1,sin(a)*.12),new V(cos(a)*lean,1,sin(a)*lean).normalize(),.32+rand()*.15,.075,1);
    }
    return merged(parts);
  }
  const branchGeos=[0,1,2].map(branchingGeo);
  const tableGeo=(()=>{
    const plate=new T.CylinderGeometry(1,.82,.07,32,1),p=plate.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=sqrt(x*x+z*z);p.setY(i,p.getY(i)+.08*sin(atan2(z,x)*6)*r+.12*r*r)}
    plate.computeVertexNormals();
    return merged([
      [plate,at(0,.55,0),(c,x,y,z)=>c.setScalar(.75+.25*sqrt(x*x+z*z))],
      [new T.CylinderGeometry(.12,.2,.6,8),at(0,.27,0),c=>c.setScalar(.6)]
    ]);
  })();
  const spongeGeo=(()=>{
    const parts=[];seed=313;
    for(let i=0;i<5;i++){
      const a=i*1.3,r=.13+rand()*.06,h=.6+rand()*.9,tube=new T.CylinderGeometry(r,r*.85,h,14,1,true);
      parts.push([tube,at(cos(a)*.18*(i>0),h/2,sin(a)*.18*(i>0),1,1,1,(rand()-.5)*.3,0,(rand()-.5)*.3),(c,x,y)=>c.setScalar(.7+.3*(y+h/2)/h)]);
      parts.push([new T.CylinderGeometry(r*.8,r*.7,h*.98,14,1,true),at(cos(a)*.18*(i>0),h/2,sin(a)*.18*(i>0),1,1,1,(rand()-.5)*.3,0,(rand()-.5)*.3),c=>c.setScalar(.25)]);
    }
    return merged(parts);
  })();
  const anemoneGeo=(()=>{
    const parts=[[new T.CylinderGeometry(.32,.38,.3,20),at(0,.15,0),c=>c.setRGB(.55,.5,.45)]];
    const tentacle=new T.ConeGeometry(.035,.42,5);seed=77;
    for(let i=0;i<90;i++){
      const r=sqrt(rand())*.32,a=rand()*PI*2,tilt=.25+r*1.6;
      parts.push([tentacle,at(cos(a)*r,.3+.19*cos(tilt),sin(a)*r,1,1,1,sin(a)*tilt,0,-cos(a)*tilt),(c,x,y)=>c.setScalar(.75+.6*smooth(y,.35,.6))]);
    }
    return merged(parts);
  })();
  const fanMap=draw(256,256,(c,w,h)=>{
    c.clearRect(0,0,w,h);c.strokeStyle='#fff';c.lineCap='round';
    const twig=(x,y,a,len,width)=>{
      if(len<5)return;
      const x2=x+cos(a)*len,y2=y-sin(a)*len;
      c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
      twig(x2,y2,a+.35+rand()*.2,len*.78,width*.75);twig(x2,y2,a-.35-rand()*.2,len*.78,width*.75);
    };
    twig(w/2,h,PI/2,60,6);
    c.globalCompositeOperation='source-atop';c.strokeStyle='#ffffffaa';c.lineWidth=1;
    for(let i=0;i<w;i+=5){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke();c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke()}
  });
  const fanPaint=seaMaterial(paint(0xffffff,{map:fanMap,alphaTest:.35,side:T.DoubleSide,roughness:.9}),{sway:.05});
  const fanGeo=new T.PlaneGeometry(1.6,1.6).translate(0,.8,0);
  const grassGeo=(()=>{
    const parts=[];seed=55;
    for(let i=0;i<26;i++){
      const blade=new T.PlaneGeometry(.035,1,1,5).translate(0,.5,0),p=blade.attributes.position;
      const lean=(rand()-.5)*.5,h=.45+rand()*.75;
      for(let j=0;j<p.count;j++){const y=p.getY(j);p.setZ(j,p.getZ(j)+lean*y*y);p.setX(j,p.getX(j)*(1-y*.6))}
      blade.computeVertexNormals();
      const a=rand()*PI*2,r=rand()*.35;
      parts.push([blade,at(cos(a)*r,0,sin(a)*r,1,h,1,0,rand()*PI,0),(c,x,y)=>c.set(0x2f5a1f).lerp(new T.Color(0x9aa646),smooth(y,.2,1.1))]);
    }
    return merged(parts);
  })();
  const coralColours={
    brain:[0xb39260,0x8a9358,0xa6745a,0xc2a26a],
    branch:[0xa0703f,0x8467b4,0x9a8a4a,0xb7794f,0x6f8f8a],
    table:[0xa7b98d,0xc9aa84,0x8fa6a0],
    sponge:[0xe0782a,0x8a4bc2,0xd5be3a,0xc14a4a],
    fan:[0x8c3fa3,0xb43b44,0xd6a42f],
    anemone:[0xd9b6ee,0xa2e2b0,0xf2c27a]
  };

  // Glass tunnel with steel frames and lamps.
  const glassTube=seaMaterial(paint(0xbfe9f2,{transparent:true,opacity:.12,roughness:.04,metalness:.1,side:T.DoubleSide,depthWrite:false}),{caustics:false,fresnel:true});
  const frame=seaMaterial(paint(0x3e464c,{metalness:.65,roughness:.38}));
  const lamp=flat(0xfff1d2);
  const tubeShape=[[-5.2,-.45]];
  for(let i=0;i<=28;i++){const a=PI*i/28;tubeShape.push([-5.2*cos(a),3.1+5.2*sin(a)])}
  tubeShape.push([5.2,-.45]);

  const anemones=new Map();
  function seabed(chunk,lo,hi,rand){
    const leg=Math.floor(lo/length),a=max(lo,leg*length+diveLo-12),b=min(hi,leg*length+diveHi+12);
    if(a<b){
      strip(chunk,concrete,a,b,2,[[-5.6,-1.8],[-5.6,-.43],[5.6,-.43],[5.6,-1.8]],onTrack);
      strip(chunk,glassTube,a,b,2,tubeShape,onTrack);
      for(let s=Math.ceil(a/6)*6;s<=b;s+=6){
        const end=s-leg*length<diveLo||s-leg*length>diveHi,rib=along(group(chunk),s,0,0,0,true),w=end?.5:.16;
        for(const side of [-1,1])box(rib,frame,side*5.2,1.32,0,w,3.6,w*1.5);
        for(let i=0;i<28;i++){
          const t=(i+.5)*PI/28;
          box(rib,frame,-5.2*cos(t),3.1+5.2*sin(t),0,w,.6,w*1.5).rotation.z=-t;
        }
        if(end)box(rib,concrete,0,-1,0,12,1.6,1.4);
        else if(s%12===0)for(const side of [-1,1])box(rib,lamp,side*5.06,.25,0,.05,.12,.6);
      }
    }
    if(coastAt((lo+hi)/2)<.3)return;
    const lists={rock:[],brain:[],branch0:[],branch1:[],branch2:[],table:[],sponge:[],fan:[],anemone:[],grass:[]};
    const spot=(near,far)=>{
      for(let tries=0;tries<4;tries++){
        const s=lo+rand()*(hi-lo),x=(rand()<.5?-1:1)*(near+pow(rand(),1.6)*(far-near)),y=height(s,x);
        if(y<seaLevel-2.5)return [xAt(s)+x,y,-s,s,x];
      }
      return null;
    };
    const add=(kind,count,near,far,size,colours,extra)=>{
      for(let i=0;i<count;i++){
        const p=spot(near,far);if(!p)continue;
        lists[kind].push({p,size:size*(.7+rand()*.6),turn:rand()*PI*2,colour:colours?colours[Math.floor(rand()*colours.length)]:null,...extra});
      }
    };
    add('rock',12,7,60,1.7);
    add('brain',26,6.6,40,.8,coralColours.brain);
    for(let v=0;v<3;v++)add('branch'+v,12,6.6,40,1.6,coralColours.branch);
    add('table',8,7,40,1.2,coralColours.table);
    add('sponge',14,6.6,36,1.1,coralColours.sponge);
    add('fan',12,7,40,1.3,coralColours.fan);
    add('anemone',3,6.8,12,1,coralColours.anemone);
    // Seagrass grows in patches.
    for(let patch=0;patch<4;patch++){
      const centre=spot(7,55);if(!centre)continue;
      for(let i=0;i<22;i++){
        const s=centre[3]+(rand()-.5)*9,x=centre[4]+(rand()-.5)*9;
        if(abs(x)<6.6)continue;
        const y=height(s,x);if(y>seaLevel-2)continue;
        lists.grass.push({p:[xAt(s)+x,y-.03,-s],size:.8+rand()*.6,turn:rand()*PI*2,colour:0xffffff});
      }
    }
    const geos={rock:rockGeo,brain:brainGeo,branch0:branchGeos[0],branch1:branchGeos[1],branch2:branchGeos[2],table:tableGeo,sponge:spongeGeo,fan:fanGeo,anemone:anemoneGeo,grass:grassGeo};
    const mats={fan:fanPaint,anemone:swayCoral,grass:grassPaint};
    const temp=new T.Object3D(),colour=new T.Color();
    for(const [kind,list] of Object.entries(lists)){
      if(!list.length)continue;
      const m=new T.InstancedMesh(geos[kind],mats[kind]||vertex,list.length);
      list.forEach((o,i)=>{
        temp.position.set(o.p[0],o.p[1]-(kind==='rock'?o.size*.2:0),o.p[2]);temp.rotation.set(0,o.turn,0);
        temp.scale.setScalar(o.size);if(kind==='rock')temp.scale.y*=.8;
        temp.updateMatrix();m.setMatrixAt(i,temp.matrix);
        if(o.colour!=null)m.setColorAt(i,colour.set(o.colour));
      });
      m.castShadow=kind==='rock'||kind==='table';m.receiveShadow=true;chunk.add(m);
    }
    anemones.set(lo,lists.anemone.map(o=>({x:o.p[0],y:o.p[1]+.45*o.size,z:o.p[2]})));
  }
  const forget=lo=>anemones.delete(lo);

  // Fish geometry: a streamlined body with a forked tail and fins. Fish face +Z
  // and are one metre long before scaling. colour(c,t,v,side) paints the body
  // from tail (t=0) to nose (t=1) and belly (v=-1) to back (v=1).
  function fishGeo({body,fins,tall=1,wide=1,tail=1}){
    const rings=32,around=18,H=.13*tall;
    // Blunt head, deepest just ahead of the middle, tapering to a narrow tail stalk.
    const height=t=>{
      const c=.6;
      if(t>c){const q=(t-c)/(1-c);return H*pow(max(0,1-pow(q,2.4)),1/2.4)}
      const q=(c-t)/c;return H*max(.07,pow(max(0,1-pow(q,1.5)),1/1.5));
    };
    const width=t=>height(t)*.42*wide;
    const pos=[],col=[],idx=[],c=new T.Color();
    for(let r=0;r<=rings;r++){
      const t=r/rings,z=-.5+t,h=height(t),w=width(t);
      for(let a=0;a<around;a++){
        const ang=a/around*PI*2,y=sin(ang),x=cos(ang);
        pos.push(x*w,y*h,z);body(c,t,y,x);col.push(c.r,c.g,c.b);
        if(r){const p=(r-1)*around,q=r*around;idx.push(p+a,q+a,p+(a+1)%around,p+(a+1)%around,q+a,q+(a+1)%around)}
      }
    }
    const trunk=new T.BufferGeometry();
    trunk.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    trunk.setAttribute('color',new T.Float32BufferAttribute(col,3));
    trunk.setIndex(idx);trunk.computeVertexNormals();
    // Fins are drawn in x-y (x towards the nose) and turned into the y-z plane.
    const turn=new T.Matrix4().makeRotationY(-PI/2);
    const fin=(points,x,y,z,extra=new T.Matrix4())=>new T.ShapeGeometry(new T.Shape(points.map(([a,b])=>new T.Vector2(a,b))))
      .applyMatrix4(new T.Matrix4().makeTranslation(x,y,z).multiply(extra).multiply(turn));
    const T0=tail;
    const pieces=[
      fin([[0,0],[-.2*T0,.18*T0],[-.25*T0,.17*T0],[-.14*T0,0],[-.25*T0,-.17*T0],[-.2*T0,-.18*T0]],0,0,-.47),
      fin([[0,0],[.26,0],[.06,H*.95],[-.16,H*.55]],0,height(.45)*.92,-.08),
      fin([[0,0],[.15,0],[-.06,-H*.65],[-.13,-H*.32]],0,-height(.3)*.9,-.2)
    ];
    for(const side of [-1,1])pieces.push(fin([[0,0],[-.13,.045],[-.16,-.015],[-.03,-.03]],side*width(.72)*.95,-H*.2,.22,new T.Matrix4().makeRotationY(side*.6)));
    const eyeT=.87,eyeY=height(eyeT)*.3,eyeX=width(eyeT)*sqrt(1-.09)+.004;
    const parts=[[trunk,null,null],...pieces.map(g=>[g,null,fins])];
    for(const side of [-1,1]){
      parts.push([new T.SphereGeometry(.022,10,8),at(side*eyeX,eyeY,-.5+eyeT),0xe2dcc4]);
      parts.push([new T.SphereGeometry(.013,8,6),at(side*(eyeX+.012),eyeY,-.5+eyeT+.004),0x07090c]);
    }
    const positions=[],normals=[],colours=[],k=new T.Color();
    for(const [geo,matrix,paint] of parts){
      const g=geo.index?geo.toNonIndexed():geo.clone();
      if(matrix)g.applyMatrix4(matrix);
      const p=g.attributes.position,n=g.attributes.normal,cc=g.attributes.color;
      if(paint!=null)k.set(paint);
      for(let i=0;i<p.count;i++){
        positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));
        if(paint==null)colours.push(cc.getX(i),cc.getY(i),cc.getZ(i));else colours.push(k.r,k.g,k.b);
      }
    }
    const out=new T.BufferGeometry();
    out.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    out.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    out.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    return out;
  }
  // Countershading: darker back, paler belly.
  const shade=(c,v,back,belly)=>c.set(belly).lerp(new T.Color(back),smooth(v,-.6,.7));
  const bands=(t,list,w=.035)=>list.some(b=>abs(t-b)<w);
  const species=[
    {name:'blue tang',count:28,size:.42,speed:.9,lat:[6.8,26],alt:[1,7],swim:9,
      geo:fishGeo({tall:1.45,wide:.8,body:(c,t,v)=>{shade(c,v,0x1240b8,0x2f78e0);if(t<.1)c.set(0xf2c21a);else if(v>.05&&t>.22&&t<.75&&abs(v-.45-(t-.5)*.4)<.22)c.set(0x101828)},fins:0x0f2a7a})},
    {name:'yellow tang',count:22,size:.32,speed:.8,lat:[6.8,24],alt:[.8,6],swim:10,
      geo:fishGeo({tall:1.75,wide:.7,body:(c,t,v)=>shade(c,v,0xf0c419,0xffe25a),fins:0xf0c419})},
    {name:'sergeant major',count:34,size:.3,speed:1,lat:[6.8,28],alt:[2,9],swim:11,
      geo:fishGeo({tall:1.4,wide:.75,body:(c,t,v)=>{shade(c,v,0xc9c46a,0xe8ecf0);if(bands(t,[.25,.4,.55,.7])&&v>-.5)c.set(0x24282c)},fins:0xb9b48a})},
    {name:'parrotfish',count:10,size:.75,speed:.7,lat:[7,30],alt:[.8,5],swim:6,
      geo:fishGeo({tall:1.1,body:(c,t,v)=>{shade(c,v,0x1f9a86,0x5fd0b3);if(abs(sin(t*40+v*3))>.92)c.lerp(new T.Color(0xe6799b),.7);if(t>.9)c.set(0x3fc2a8)},fins:0xd06a8e})},
    {name:'grouper',count:4,size:1.3,speed:.35,lat:[8,30],alt:[.4,1.5],swim:3.5,
      geo:fishGeo({tall:1.05,wide:1.15,body:(c,t,v,x)=>{shade(c,v,0x5a4632,0xa08a6a);if(noise(t*30,v*6,x*6)>.25)c.multiplyScalar(.7)},fins:0x4a3828})},
    {name:'silverside',count:150,size:.2,speed:1.4,school:true,swim:14,
      geo:fishGeo({tall:.9,wide:.9,body:(c,t,v)=>{shade(c,v,0x3c5f7a,0xd9e4ea);if(abs(v-.1)<.07)c.set(0x9fb8c8)},fins:0xa8bccb})},
    {name:'clownfish',count:12,size:.13,speed:.5,anemone:true,swim:12,
      geo:fishGeo({tall:1.3,wide:.8,body:(c,t,v)=>{c.set(0xff6a10);if(bands(t,[.83,.52,.13],.045))c.set(0xf8f6f0);else if(bands(t,[.83,.52,.13],.065))c.set(0x15110e)},fins:0xff6a10})}
  ];
  const lifeRoot=group(scene);lifeRoot.visible=false;
  const fishPaint=seaMaterial(new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.08,side:T.DoubleSide}),{swim:true});
  const silverPaint=seaMaterial(new T.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:.55,side:T.DoubleSide}),{swim:true});
  const fish=[];
  for(const sp of species){
    const m=new T.InstancedMesh(sp.geo,sp.school?silverPaint:fishPaint,sp.count);
    const swim=new Float32Array(sp.count*2);
    for(let i=0;i<sp.count;i++){swim[i*2]=Math.random()*20;swim[i*2+1]=sp.swim*(.85+Math.random()*.3)}
    sp.geo.setAttribute('seaSwim',new T.InstancedBufferAttribute(swim,2));
    m.frustumCulled=false;lifeRoot.add(m);sp.mesh=m;
    for(let i=0;i<sp.count;i++)fish.push({sp,i,size:sp.size*(.8+Math.random()*.4),phase:Math.random()*99,
      offset:new V((Math.random()-.5),(Math.random()-.5),(Math.random()-.5)),ring:Math.random()});
  }
  // Manta rays: wide flat wings that flap slowly.
  const mantaGeo=(()=>{
    const cols=36,rows=12,pos=[],col=[],idx=[],c=new T.Color();
    for(const face of [1,-1]){
      const base=pos.length/3;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const u=i/cols*2-1,v=j/rows,lead=.55-.5*abs(u)*abs(u)*.9-.05*abs(u),trail=-.38+.43*pow(abs(u),.8);
        const z=lead+(trail-lead)*v,thick=.15*pow(1-abs(u),1.6)*pow(sin(PI*v),.7)+.004;
        pos.push(u*1.05,face*thick,z);
        if(face>0){c.set(0x1c2226);if(abs(u)>.12&&abs(u)<.42&&v<.35)c.lerp(new T.Color(0xd8dcdc),.75)}
        else c.set(0xe9ecec);
        col.push(c.r,c.g,c.b);
        if(i&&j){
          const a=base+j*(cols+1)+i,b=a-1,d=a-(cols+1),e=d-1;
          if(face>0)idx.push(e,b,a,e,a,d);else idx.push(e,a,b,e,d,a);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setIndex(idx);g.computeVertexNormals();
    const tail=new T.CylinderGeometry(.006,.018,.9,5).rotateX(PI/2).translate(0,0,-.75);
    const horns=[-1,1].map(s=>new T.SphereGeometry(1,10,8).applyMatrix4(at(s*.1,-.02,.58,.03,.02,.09)));
    const full=merged([[g,null,(cc,x,y)=>cc.set(y>=0?0x1c2226:0xe9ecec)],[tail,null,0x1c2226],...horns.map(h=>[h,null,0x1c2226])]);
    // Keep the white shoulder marks from the grid colours.
    const gc=g.toNonIndexed().attributes.color,fc=full.attributes.color;
    for(let i=0;i<gc.count;i++)fc.setXYZ(i,gc.getX(i),gc.getY(i),gc.getZ(i));
    return full;
  })();
  const mantas=new T.InstancedMesh(mantaGeo,seaMaterial(new T.MeshStandardMaterial({vertexColors:true,roughness:.5,side:T.DoubleSide}),{flap:true}),2);
  mantaGeo.setAttribute('seaSwim',new T.InstancedBufferAttribute(new Float32Array([0,1,2.4,1]),2));
  mantas.frustumCulled=false;mantas.castShadow=true;lifeRoot.add(mantas);
  const rays=[0,1].map(i=>({i,size:3.6+i*.6,phase:i*3,kind:'manta'}));
  // Green sea turtles.
  const turtles=[];
  const shellGeo=merged([[new T.SphereGeometry(1,32,18),at(0,0,0,.5,.2,.68),(c,x,y,z)=>{
    const sx=x/.5,sz=z/.68,cell=abs(sin(sx*5.2+sin(sz*4.1)))*abs(sin(sz*4.6+cos(sx*3.7)));
    c.set(0x5b4a2c).lerp(new T.Color(0x9c7a3e),smooth(cell,.15,.6)).lerp(new T.Color(0x3a2f1c),smooth(.08,0,cell)*.8);
    if(y<0)c.set(0xd8c590);
  }],[new T.SphereGeometry(1,24,14),at(0,-.06,0,.47,.1,.62),0xd8c590]]);
  const skinPaint=seaMaterial(paint(0x7b7656,{roughness:.7}));
  const shellPaint=seaMaterial(new T.MeshStandardMaterial({vertexColors:true,roughness:.55}));
  for(let i=0;i<3;i++){
    const g=group(lifeRoot);
    mesh(g,shellGeo,shellPaint);
    const head=group(g,0,.02,.72);
    mesh(head,new T.SphereGeometry(1,16,12),skinPaint,0,0,.08).scale.set(.13,.11,.19);
    for(const s of [-1,1])mesh(head,new T.SphereGeometry(.022,8,6),flat(0x0b0b0b),s*.085,.04,.17);
    const flippers=[];
    for(const [x,z,l,w] of [[.42,.38,.62,.15],[-.42,.38,.62,.15],[.34,-.5,.26,.12],[-.34,-.5,.26,.12]]){
      const f=group(g,x,-.02,z);flippers.push(f);
      mesh(f,new T.SphereGeometry(1,16,8),skinPaint,Math.sign(x)*l*.5,0,-l*.18).scale.set(l*.5,.035,w);
      f.rotation.y=Math.sign(x)*(z>0?-.45:.4);
    }
    turtles.push({g,flippers,size:1.35,phase:i*2.3,kind:'turtle'});
  }
  // Moon jellyfish: a clear bell with four pink rings and a fringe of tentacles.
  const jellies=[];
  const bellPaint=seaMaterial(paint(0xd8ecff,{transparent:true,opacity:.18,roughness:.2,emissive:0x2a4a66,emissiveIntensity:.4,depthWrite:false,side:T.DoubleSide}),{caustics:false,fresnel:true});
  const gonadPaint=paint(0xf3a6c8,{transparent:true,opacity:.65,depthWrite:false,emissive:0x6a2040,emissiveIntensity:.4});
  const strandPaint=new T.LineBasicMaterial({color:0xe8f4ff,transparent:true,opacity:.35});
  for(let i=0;i<9;i++){
    const g=group(lifeRoot),bell=group(g);
    mesh(bell,new T.SphereGeometry(1,28,12,0,PI*2,0,PI*.5),bellPaint,0,0,0,false).scale.set(.45,.24,.45);
    for(let k=0;k<4;k++)mesh(bell,new T.TorusGeometry(.07,.018,8,20),gonadPaint,cos(k*PI/2)*.12,.13,sin(k*PI/2)*.12,false).rotation.x=PI/2;
    const count=32,seg=8,pts=new Float32Array(count*seg*2*3);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pts,3));
    const lines=new T.LineSegments(geo,strandPaint);lines.frustumCulled=false;g.add(lines);
    jellies.push({g,bell,pts,geo,count,seg,size:.9+Math.random()*.5,phase:i*1.7,kind:'jelly'});
  }

  // Sunbeams from the surface, marine snow and the underside of the waves.
  const beamMap=draw(64,256,(c,w,h)=>{
    const img=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x/(w-1)*2-1,v=y/(h-1),k=(y*w+x)*4;
      const a=pow(max(0,1-u*u),2)*pow(1-v,1.6)*(.75+.25*sin(x*.9+y*.05));
      img.data[k]=img.data[k+1]=img.data[k+2]=255;img.data[k+3]=a*255;
    }
    c.putImageData(img,0,0);
  });
  const beams=new T.InstancedMesh(new T.PlaneGeometry(1,1).translate(0,-.5,0),
    new T.MeshBasicMaterial({map:beamMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide}),18);
  beams.frustumCulled=false;beams.visible=false;scene.add(beams);
  const beamState=Array.from({length:18},(_,i)=>({x:0,z:0,w:1,set:false,phase:i*1.9}));
  const snowCount=900,snowPos=new Float32Array(snowCount*3);
  for(let i=0;i<snowCount;i++){snowPos[i*3]=Math.random()*36-18;snowPos[i*3+1]=Math.random()*20-10;snowPos[i*3+2]=Math.random()*36-18}
  const snowGeo=new T.BufferGeometry();snowGeo.setAttribute('position',new T.BufferAttribute(snowPos,3));
  const marineSnow=new T.Points(snowGeo,new T.PointsMaterial({color:0xd8eef2,size:.05,transparent:true,opacity:.55,depthWrite:false,
    map:draw(32,32,c=>{const g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(.5,'#ffffff80');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,32,32)})}));
  marineSnow.frustumCulled=false;marineSnow.visible=false;scene.add(marineSnow);
  // Looking up, the sky shows through a bright circle (Snell's window); outside it the waves mirror the deep water.
  const surfaceBelow=new T.Mesh(new T.PlaneGeometry(1400,1400,1,1).rotateX(PI/2),new T.ShaderMaterial({
    uniforms:{time:U.time,eye:{value:new V()},bright:{value:new T.Color()},deep:{value:new T.Color()},density:{value:.03}},
    side:T.DoubleSide,depthWrite:false,
    vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform float time,density;uniform vec3 eye,bright,deep;varying vec3 w;
void main(){
  vec2 p=w.xz;
  vec2 n=vec2(sin(p.x*.7+time*1.2)+.6*sin(p.y*1.3-time*1.5)+.3*sin((p.x+p.y)*2.6+time*2.2),
    cos(p.y*.8+time*1.1)+.6*cos(p.x*1.2-time*1.3)+.3*cos((p.x-p.y)*2.9-time*1.9))*.05;
  vec3 d=normalize(w-eye);
  float c=d.y+dot(n,normalize(d.xz+1e-4))*.9;
  float window=smoothstep(.62,.7,c);
  float ripple=.5+.5*sin(p.x*1.9+n.x*30.+time)*sin(p.y*1.7+n.y*30.-time*.8);
  vec3 col=mix(deep*(1.25+ripple*.35),bright*(.8+ripple*.45),window);
  col+=bright*pow(max(c,0.),40.)*.6;
  float f=1.-exp(-pow(density*length(w-eye),2.));
  gl_FragColor=vec4(mix(col,deep,f),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
  }));
  surfaceBelow.frustumCulled=false;surfaceBelow.visible=false;surfaceBelow.renderOrder=-5;scene.add(surfaceBelow);

  const hemiSky=sky_light.color.clone(),hemiGround=sky_light.groundColor.clone();
  const seaSun=new T.Color(0xa8e6ff),seaSky=new T.Color(0x6fc4dc),seaGround=new T.Color(0x16323c);
  const deep=new T.Color(),temp=new T.Object3D(),q=new T.Quaternion();
  let last=0,lastUnder=0;
  // Wandering: each creature keeps a heading in the world and steers to stay
  // beside the tube, above the seabed and inside this leg's bay.
  function place(o,cs,lo,hi,lat,alt,initial){
    const s=min(hi,max(lo,cs+(initial?-20+Math.random()*150:20+Math.random()*120)));
    const side=Math.random()<.5?-1:1,x=side*(lat[0]+pow(Math.random(),1.5)*(lat[1]-lat[0]));
    o.x=xAt(s)+x*cos(yaw(s));o.z=-s-x*sin(yaw(s));
    o.alt=alt[0]+Math.random()*(alt[1]-alt[0]);
    o.y=max(height(s,x),seaLevel-40)+o.alt;o.heading=Math.random()*PI*2;o.turn=0;o.lat=lat;
  }
  function wander(o,dt,speed,cs,lo,hi){
    const s=-o.z,lat=o.x-xAt(s),aim=yaw(s);
    o.turn+=(Math.random()-.5)*dt*1.4;o.turn*=pow(.6,dt);
    let target=null;
    if(abs(lat)<o.lat[0])target=lat>0?aim+PI/2:aim-PI/2;
    else if(abs(lat)>o.lat[1])target=lat>0?aim-PI/2:aim+PI/2;
    if(s<lo)target=aim+PI;else if(s>hi)target=aim;
    if(target!==null){
      let d=target-o.heading;d=atan2(sin(d),cos(d));
      o.heading+=Math.sign(d)*min(abs(d),dt*1.2);
    }
    o.heading+=o.turn*dt;
    o.x+=sin(o.heading)*speed*dt;o.z+=cos(o.heading)*speed*dt;
    const bed=max(height(-o.z,o.x-xAt(-o.z)),seaLevel-40),goal=min(seaLevel-1.5,bed+o.alt);
    o.climb=(goal-o.y)*.5;o.y+=o.climb*dt;
  }
  const stale=(o,cs,lo,hi)=>o.x==null||o.leg!==Math.floor(cs/length)||-o.z<cs-45||-o.z>cs+180||-o.z<lo-40||-o.z>hi+40;
  const schools=[0,1,2].map(i=>({phase:i*2,mill:i===0}));
  function update(time){
    const dt=min(.1,max(0,time-last));last=time;U.time.value=time;
    const {mood,night,times,fogBase,backgroundBase,densityBase,starsBase}=weather();
    const cs=-camera.position.z,leg=Math.floor(cs/length),lo=leg*length+diveLo+40,hi=leg*length+diveHi-20;
    const under=min(1,max(0,(seaLevel-camera.position.y)/1.2))*(coastAt(cs)>.2?1:0);lastUnder=under;
    const u=localAt(cs),light=night?.2:mood===times[1]?.6:1;
    water.position.z=-(leg*length+(diveLo+diveHi)/2);
    water.visible=under<.5&&u>diveLo-560&&u<diveHi+560&&leg>=0&&leg<names.length-1;
    // Water absorbs red first, so the deep fades to blue-green.
    deep.set(0x0a5a72).multiplyScalar(light);
    scene.fog.color.lerpColors(fogBase,deep,under);
    scene.background.lerpColors(backgroundBase,deep,under);
    scene.fog.density=densityBase+(.034-densityBase)*under;
    sky.visible=under<.5;stars.visible=starsBase&&under<.5;
    sun.color.set(mood.sun).lerp(seaSun,under*.6);sun.intensity=mood.si*(1-.35*under);
    sky_light.color.copy(hemiSky).lerp(seaSky,under);sky_light.groundColor.copy(hemiGround).lerp(seaGround,under);
    sky_light.intensity*=1-.25*under;
    surfaces.exposure.value*=1-.5*under;
    U.caustic.value=under*(night?.08:mood===times[1]?.5:1);
    surfaceBelow.visible=under>0;
    surfaceBelow.position.set(camera.position.x,seaLevel,camera.position.z);
    surfaceBelow.material.uniforms.eye.value.copy(camera.position);
    surfaceBelow.material.uniforms.bright.value.set(0xd6f6ff).multiplyScalar(light*1.1);
    surfaceBelow.material.uniforms.deep.value.copy(deep);
    surfaceBelow.material.uniforms.density.value=scene.fog.density;
    marineSnow.visible=under>.5;
    if(marineSnow.visible){
      const c=camera.position,wrap=(v,centre,size)=>centre+((v-centre+size*1.5)%size+size)%size-size/2;
      for(let i=0;i<snowCount;i++){
        const k=i*3;
        snowPos[k]=wrap(snowPos[k]+sin(time*.3+i)*.08*dt,c.x,36);
        snowPos[k+1]=wrap(snowPos[k+1]-(.03+(i%7)*.012)*dt,c.y,20);
        snowPos[k+2]=wrap(snowPos[k+2]+cos(time*.27+i*1.3)*.08*dt,c.z,36);
      }
      snowGeo.attributes.position.needsUpdate=true;
    }
    beams.visible=under>.5&&!night;
    if(beams.visible){
      const strength=(mood===times[1]?.45:1)*.12;
      beamState.forEach((b,i)=>{
        const dx=b.x-camera.position.x,dz=b.z-camera.position.z;
        if(!b.set||dx*dx+dz*dz>48*48){
          const a=Math.random()*PI*2,r=8+Math.random()*36;
          b.x=camera.position.x+cos(a)*r;b.z=camera.position.z-abs(sin(a))*r-6;b.w=1.5+Math.random()*4;b.set=true;
        }
        temp.position.set(b.x,seaLevel,b.z);
        temp.rotation.set(0,atan2(camera.position.x-b.x,camera.position.z-b.z),.22);
        temp.scale.set(b.w,26,1);temp.updateMatrix();beams.setMatrixAt(i,temp.matrix);
        const flicker=strength*(.55+.45*sin(time*.5+b.phase))*min(1,sqrt(dx*dx+dz*dz)/10);
        beams.setColorAt(i,deep.clone().setRGB(flicker*.85,flicker,flicker*.95));
      });
      beams.instanceMatrix.needsUpdate=true;beams.instanceColor.needsUpdate=true;
    }
    lifeRoot.visible=under>0&&lo<hi;
    if(!lifeRoot.visible)return;
    for(const sc of schools){
      if(stale(sc,cs,lo,hi)){place(sc,cs,lo,hi,[11,22],[3,8],sc.x==null);sc.leg=leg}
      wander(sc,dt,sc.mill?.25:1.3,cs,lo,hi);
    }
    const nearby=[];
    for(const [,list] of anemones)for(const a of list)if(-a.z>cs-30&&-a.z<cs+160)nearby.push(a);
    const touched=new Set();
    for(const f of fish){
      const sp=f.sp;touched.add(sp.mesh);
      if(sp.school){
        const sc=schools[f.i%3],k=Math.floor(f.i/3);
        if(sc.mill){
          // A bait ball circles around its centre.
          const a=f.phase+time*(.55+f.ring*.25),r=1.2+f.ring*2.6;
          temp.position.set(sc.x+cos(a)*r,sc.y+f.offset.y*2.4+.3*sin(time+f.phase),sc.z+sin(a)*r);
          temp.rotation.set(0,-a,0);
        }else{
          const h=sc.heading,ox=f.offset.x*4,oz=f.offset.z*6,oy=f.offset.y*2;
          temp.position.set(sc.x+ox*cos(h)+oz*sin(h)+.2*sin(time*1.3+f.phase),sc.y+oy,sc.z-ox*sin(h)+oz*cos(h));
          temp.rotation.set(-sc.climb*.08,h+.08*sin(time*2+f.phase),0);
        }
      }else if(sp.anemone){
        const a=nearby[f.i%max(1,nearby.length)];
        if(!a){temp.scale.setScalar(0);temp.updateMatrix();sp.mesh.setMatrixAt(f.i,temp.matrix);continue}
        const ang=f.phase+time*(.3+.2*sin(time*.7+f.phase)),r=.35+.25*f.ring;
        temp.position.set(a.x+cos(ang)*r,a.y+.15+.12*sin(time*1.7+f.phase),a.z+sin(ang)*r);
        temp.rotation.set(0,-ang,0);
      }else{
        if(stale(f,cs,lo,hi)){place(f,cs,lo,hi,sp.lat,sp.alt,f.x==null);f.leg=leg}
        wander(f,dt,sp.speed*(.8+.4*sin(time*.4+f.phase)),cs,lo,hi);
        temp.position.set(f.x,f.y,f.z);temp.rotation.set(-f.climb*.15,f.heading,0);
      }
      temp.scale.setScalar(f.size);temp.updateMatrix();sp.mesh.setMatrixAt(f.i,temp.matrix);
    }
    for(const m of touched)m.instanceMatrix.needsUpdate=true;
    for(const r of rays){
      if(stale(r,cs,lo,hi)){place(r,cs,lo,hi,[10,24],[4,9],r.x==null);r.leg=leg}
      wander(r,dt,1.1,cs,lo,hi);
      temp.position.set(r.x,r.y,r.z);temp.rotation.set(-r.climb*.1,r.heading,sin(time*.3+r.phase)*.12);
      temp.scale.setScalar(r.size);temp.updateMatrix();mantas.setMatrixAt(r.i,temp.matrix);
    }
    mantas.instanceMatrix.needsUpdate=true;
    for(const t of turtles){
      if(stale(t,cs,lo,hi)){place(t,cs,lo,hi,[7.5,22],[1.5,7],t.x==null);t.leg=leg}
      wander(t,dt,.7,cs,lo,hi);
      t.g.position.set(t.x,t.y,t.z);t.g.rotation.set(-t.climb*.2,t.heading,0);t.g.scale.setScalar(t.size);
      const stroke=sin(time*1.5+t.phase);
      t.flippers.forEach((f,i)=>{
        const s=i%2?-1:1;
        f.rotation.z=i<2?s*(.55*stroke):s*.2*sin(time*1.5+t.phase+1);
        f.rotation.x=i<2?.35*cos(time*1.5+t.phase):0;
      });
    }
    for(const j of jellies){
      if(stale(j,cs,lo,hi)){place(j,cs,lo,hi,[7,20],[4,10],j.x==null);j.leg=leg}
      wander(j,dt,.12,cs,lo,hi);
      const pulse=sin(time*2.2+j.phase);
      j.g.position.set(j.x,j.y+.25*pulse,j.z);j.g.scale.setScalar(j.size);
      j.bell.scale.set(1+.12*pulse,1-.14*pulse,1+.12*pulse);
      let k=0;
      for(let n=0;n<j.count;n++){
        const a=n/j.count*PI*2,r=.42*(1+.12*pulse),len=n%4===0?1.6:.55;
        let px=cos(a)*r,py=0,pz=sin(a)*r;
        for(let s=0;s<j.seg;s++){
          const t=(s+1)/j.seg,nx=cos(a)*r*(1-t*.15)+.08*sin(time*1.6+j.phase+t*4+n)*t,ny=-t*len,nz=sin(a)*r*(1-t*.15)+.08*cos(time*1.3+j.phase+t*4+n)*t;
          j.pts[k++]=px;j.pts[k++]=py;j.pts[k++]=pz;j.pts[k++]=nx;j.pts[k++]=ny;j.pts[k++]=nz;
          px=nx;py=ny;pz=nz;
        }
      }
      j.geo.attributes.position.needsUpdate=true;
    }
  }
  return {sand,seabed,forget,update,get under(){return lastUnder}};
}
