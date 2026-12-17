// Christmas decorations for every engine and coach. Each vehicle's ornaments share
// a few instanced meshes, so a whole decorated train adds only a few dozen draws.
// A garland run is [y, x, from z, to z, drop]. Streamlined bodies curve in towards the
// nose, so their x is [half width, front], matching the roof ring in world.js's shell().
// santa is where he stands on the roof, to one side of the overhead wire.
const festiveFit={
  electric:{wreath:[1.5,-7.17,.4],hat:[4.06,-3.5,.95],santa:[.55,4.09,-1.95],runs:[[3.74,[1.57,6.02],-4.7,6.5,.18]]},
  steam:{wreath:[2.22,-6.8,.63],hat:[3.66,-2.54,.95],santa:[.65,4.29,3.5],runs:[[2.46,1.2,-5.6,2.35,.3],[4.02,1.69,2.35,6.95,.2]]},
  bullet:{wreath:[1.32,-7.16,.34],hat:[3.77,.2,1],santa:[.4,3.79,2.1],runs:[[3.36,[1.48,2.05],-1,6.5,.18]]},
  maglev:{wreath:[1.3,-7.78,.34],hat:[3.52,.8,1],santa:[.35,3.56,2.7],runs:[[3.3,[1.52,1.6],-.3,6.5,.14]]},
  diesel:{wreath:[2.56,-6.76,.5],hat:[4.3,-2.2,.9],santa:[.6,3.6,3],runs:[[2.84,1.18,-6.3,-3.75,.2],[4.1,1.62,-3.75,-.25,.2],[3.58,1.33,-.1,6.6,.24]]},
  plough:{wreath:[2.2,-5.46,.44],hat:[4.56,2.4,.75],santa:[.6,4.58,5.2],runs:[[2.88,1.27,-5.1,1.4,.24],[4.4,1.62,1.6,6.45,.2]]},
  rescue:{wreath:[1.62,-6.88,.42],hat:[4.05,-3.9,.95],santa:[1.02,4.06,-.2],runs:[[3.86,1.6,-6.4,6.4,.22]]},
  rack:{wreath:[1.72,-6.76,.48],hat:[4.12,-5,.95],santa:[.65,4.13,0],runs:[[3.96,1.54,-6.4,6.4,.18]]},
  double:{wreath:[2.64,-6.86,.4],hat:[4.37,-5,.8],santa:[.7,4.38,.2],runs:[[4.3,1.61,-6.4,6.4,.2]]},
  metro:{wreath:[1.56,-6.88,.42],hat:[4.08,-5.6,.95],santa:[.65,4.09,0],runs:[[3.86,1.68,-6.4,6.4,.2]]},
  tram:{wreath:[1.47,-6.84,.46],hat:[4.08,-3.6,.95],santa:[.65,4.09,.2],runs:[[3.86,1.68,-6.4,6.4,.2]]}
};

function buildChristmas(kit){
  const {T,group,mesh,paint,flat,glow}=kit,{PI,sin,cos,abs,sqrt,round}=Math;
  // A private sequence leaves the scenery's own random layout unchanged.
  let seed=2512;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  const ball=new T.SphereGeometry(1,10,7),smooth=new T.SphereGeometry(1,20,14),drop=new T.SphereGeometry(1,7,5),cube=new T.BoxGeometry(),
    needle=new T.ConeGeometry(.036,.24,3,1,true);
  const shiny=paint(0xffffff,{roughness:.3,metalness:.12}),pine=paint(0xffffff,{roughness:.85,side:T.DoubleSide}),
    cloth=paint(0xd5142b,{roughness:.8,side:T.DoubleSide});
  const suit=paint(0xffffff,{roughness:.75});
  // After dark every ornament also shines in its own colour.
  const aglow=[[shiny,.75],[pine,.6],[suit,.4]].map(([mat,strength])=>{
    const level={value:0};
    mat.onBeforeCompile=shader=>{
      shader.uniforms.festiveGlow=level;
      shader.fragmentShader='uniform float festiveGlow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance+=vColor.rgb*festiveGlow;');
    };
    mat.customProgramCacheKey=()=>'festive';
    return {level,strength};
  });
  cloth.emissive.set(0xd5142b);
  // Two sets of bulbs take turns to shine.
  const bulbs=[flat(0xffffff),flat(0xffffff)];
  const halos=[0,1].map(()=>new T.PointsMaterial({map:glow.map,size:.62,vertexColors:true,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  const lights=[0xff3b30,0xffc928,0x35d15c,0x3f9bff,0xff62c0],greens=[0x0f6b34,0x17823f,0x0b5529];
  const red=0xd8152c,gold=0xffbd32,white=0xffffff;
  const up=new T.Vector3(0,1,0);

  function ornaments(parent){
    const g=group(parent),lists=new Map(),points=[[],[]];
    const pose=new T.Object3D();
    let count=0;
    function add(geo,mat,color,x,y,z,sx,sy=sx,sz=sx,turn){
      pose.position.set(x,y,z);pose.scale.set(sx,sy,sz);pose.rotation.set(0,0,0);
      turn?.(pose);pose.updateMatrix();
      const key=geo.uuid+mat.uuid;
      if(!lists.has(key))lists.set(key,{geo,mat,items:[]});
      lists.get(key).items.push([pose.matrix.clone(),color]);
    }
    const bead=(color,...at)=>add(ball,shiny,color,...at);
    function tuft(x,y,z,spread=.07){
      for(let i=0;i<3;i++)add(needle,pine,greens[i],x+(rand()-.5)*spread,y+(rand()-.5)*spread,z+(rand()-.5)*spread,1,1,1,
        o=>o.quaternion.setFromUnitVectors(up,new T.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize()));
    }
    function bulb(x,y,z,r=.068){
      const set=count%2,color=lights[count++%lights.length];
      add(drop,bulbs[set],color,x,y,z,r,r*1.25,r);
      points[set].push([x,y,z,color]);
    }
    // facing: 0 looks forwards along the train, 1 or -1 looks out from a side.
    function bow(x,y,z,size,facing=0){
      const put=(u,v,w,su,sv,sw,roll=0)=>{
        const side=facing!==0;
        add(ball,shiny,red,side?x+facing*w*size:x+u*size,y+v*size,side?z+u*size:z-w*size,
          (side?sw:su)*size,sv*size,(side?su:sw)*size,o=>side?o.rotation.x=-roll:o.rotation.z=roll);
      };
      for(const s of [-1,1]){
        put(s*.5,.12,0,.5,.27,.17,s*.4);
        put(s*.26,-.52,-.04,.15,.48,.09,s*.42);
      }
      put(0,0,.07,.2,.2,.17);
    }
    function garland([y,x,from,to,drop]){
      const swags=Math.max(1,round((to-from)/2.1)),span=(to-from)/swags;
      const across=z=>{
        if(typeof x==='number')return x;
        const [w,front]=x,f=Math.min(1,abs(z-(6.9-front)/2)/((6.9+front)/2));
        return w*sqrt(1-f**(2/.46))**.46+.07;
      };
      const height=z=>y-drop*sin(PI*(((z-from)/span)%1));
      for(const side of [-1,1]){
        for(let z=from;z<=to;z+=.085)tuft(side*across(z),height(z),z);
        for(let z=from+.2;z<to;z+=.42)bulb(side*(across(z)+.07),height(z)-.1,z);
        for(let i=0;i<=swags;i++){
          const z=from+i*span;
          bow(side*(across(z)+.06),y+.02,z,.25,side);
          if(i===swags)continue;
          const middle=z+span/2;
          bead(i%2?gold:red,side*(across(middle)+.05),y-drop-.2,middle,.115);
        }
      }
    }
    function wreath([y,z,r]){
      const steps=round(r*88);
      for(let i=0;i<steps;i++){
        const a=2*PI*i/steps;
        tuft(r*sin(a),y+r*cos(a),z-.02,.15);
      }
      for(let i=0;i<10;i++){
        const a=2*PI*(i+.5)/10;
        if(abs(a-PI)<.5)continue;
        if(i%3===2)bead(gold,r*sin(a),y+r*cos(a),z-.13,.06);
        else bulb(r*sin(a),y+r*cos(a),z-.13,.05);
      }
      bow(0,y-r,z-.14,r*.5);
    }
    function hat([y,z,size]){
      const cap=group(g,0,y,z);cap.scale.setScalar(size);
      // A soft cone whose tip flops to one side.
      const cone=new T.CylinderGeometry(.035,.5,1.02,24,12,true),at=cone.attributes.position;
      const flop=h=>.44*h*h*h,lift=h=>.1+h-.22*h*h*h;
      for(let i=0;i<at.count;i++){
        const h=at.getY(i)/1.02+.5;
        at.setXYZ(i,at.getX(i)+flop(h),lift(h),at.getZ(i));
      }
      cone.computeVertexNormals();mesh(cap,cone,cloth);
      for(let i=0;i<18;i++){
        const a=2*PI*i/18;
        bead(white,.51*size*sin(a),y+.12*size,z+.51*size*cos(a),.135*size);
      }
      bead(white,flop(1)*size,y+(lift(1)+.03)*size,z,.16*size);
    }
    function gift(x,y,z,size,color,ribbon,angle){
      const turn=o=>o.rotation.y=angle;
      add(cube,shiny,color,x,y+size/2,z,size,size,size,turn);
      add(cube,shiny,ribbon,x,y+size/2,z,size*1.03,size*1.03,size*.18,turn);
      add(cube,shiny,ribbon,x,y+size/2,z,size*.18,size*1.035,size*1.03,turn);
      for(const side of [-1,1])add(ball,shiny,ribbon,x+side*.17*size*cos(angle),y+size*1.1,z-side*.17*size*sin(angle),
        size*.2,size*.1,size*.11,o=>{o.rotation.y=angle;o.rotateZ(side*.5)});
    }
    function finish(){
      const tint=new T.Color();
      for(const {geo,mat,items} of lists.values()){
        const m=new T.InstancedMesh(geo,mat,items.length);
        items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,tint.set(color))});
        m.computeBoundingSphere();g.add(m);
      }
      points.forEach((list,set)=>{
        if(!list.length)return;
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(list.flatMap(p=>p.slice(0,3)),3));
        geo.setAttribute('color',new T.Float32BufferAttribute(list.flatMap(p=>tint.set(p[3]).toArray()),3));
        g.add(new T.Points(geo,halos[set]));
      });
    }
    return {g,add,garland,wreath,hat,gift,finish};
  }

  // Santa stands about 1.7 m tall, facing -Z, and waves with the arm on the outer side.
  let santa,arm;
  function buildSanta(parent){
    const o=ornaments(parent),skin=0xffb88c,pink=0xf2786a,black=0x1d1a1c,mitten=0x178a43;
    const part=(color,...at)=>o.add(smooth,suit,color,...at);
    for(const s of [-1,1]){
      part(black,s*.14,.08,-.05,.115,.085,.18);
      part(red,s*.13,.28,0,.13,.21,.13);
      part(pink,s*.11,1.18,-.16,.038,.028,.022);
      part(black,s*.07,1.25,-.185,.021,.029,.014);
      part(white,s*.07,1.31,-.175,.045,.015,.018,p=>p.rotation.z=-s*.2);
      part(white,s*.062,1.145,-.21,.08,.034,.038,p=>p.rotation.z=s*.28);
    }
    part(red,0,.68,-.02,.34,.33,.31);
    part(red,0,.93,0,.28,.24,.24);
    for(let i=0;i<16;i++)part(white,.3*sin(i*PI/8),.43,.27*cos(i*PI/8)-.02,.07);
    part(white,0,.87,-.235,.045,.2,.045);
    part(black,0,.64,-.02,.352,.048,.322);
    o.add(cube,suit,gold,0,.64,-.345,.13,.1,.03);
    o.add(cube,suit,black,0,.64,-.36,.075,.05,.02);
    part(skin,0,1.21,-.02,.19,.2,.185);
    part(white,0,1.2,.04,.2,.17,.17);
    part(white,0,1.07,-.12,.175,.15,.12);
    part(white,0,.95,-.17,.115,.14,.08);
    part(pink,0,1.2,-.215,.038);
    o.hat([1.3,0,.39]);
    // A sack over one shoulder and a present in the other hand.
    part(0x8a5a2e,-.2,.8,.34,.25,.33,.23);
    part(0x8a5a2e,-.16,1.14,.26,.08,.1,.08);
    part(red,-.33,.82,-.1,.095,.21,.1,p=>{p.rotation.x=.75;p.rotation.z=-.3});
    part(white,-.36,.68,-.22,.085,.06,.085);
    part(mitten,-.35,.65,-.3,.08,.07,.085);
    o.gift(-.31,.7,-.36,.23,0x2c6fe0,gold,.3);
    o.finish();
    const a=ornaments(o.g);a.g.position.set(.25,1,0);
    const sleeve=(color,...at)=>a.add(smooth,suit,color,...at);
    sleeve(red,0,.17,0,.1,.23,.1);sleeve(white,0,.37,0,.1,.05,.1);
    sleeve(mitten,0,.48,0,.08,.1,.06);sleeve(mitten,-.08,.44,0,.04,.05,.035);
    a.finish();
    santa=o.g;arm=a.g;santa.rotation.y=-.65;santa.scale.setScalar(1.1);
  }

  return {
    engine(parent,model){
      const fit=festiveFit[model],o=ornaments(parent);
      fit.runs.forEach(o.garland);o.wreath(fit.wreath);o.hat(fit.hat);o.finish();
    },
    coach(parent,k){
      const o=ornaments(parent);
      o.garland([3.84,1.59,-6.5,6.5,.24]);
      const wraps=[[0xd8152c,gold],[0x178a43,0xffffff],[0x2c6fe0,gold],[0xf7f3ea,red],[0x8c3fd0,gold]];
      [[-.34,-4.3,.62],[.36,-3.9,.5],[.05,-.3,.72],[-.42,.5,.46],[.3,4,.64],[-.36,4.5,.5]].forEach(([x,z,size],i)=>
        o.gift(x,4.1,z,size,...wraps[(i+k*2)%wraps.length],.5*sin(i*4+k)));
      o.finish();
    },
    // One Santa rides on whichever engine is chosen.
    board(parent,model){
      if(!santa)buildSanta(parent);
      santa.position.set(...festiveFit[model].santa);
    },
    // dark runs from 0 in daylight to 1 at night or in a tunnel.
    twinkle(time,dark){
      for(const {level,strength} of aglow)level.value=dark*strength;
      cloth.emissiveIntensity=dark*.6;
      if(arm)arm.rotation.z=-.5+.38*sin(time*5);
      bulbs.forEach((mat,i)=>{
        const shine=.5+.5*sin(time*2.6+i*PI);
        mat.color.setScalar(.5+.6*shine+dark*.4);
        halos[i].opacity=.5+.5*dark-(.4-.1*dark)*(1-shine);
        halos[i].size=.62+.75*dark;
      });
    }
  };
}
