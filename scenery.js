// Extra close-range materials and fittings for the Alpine Railway.
function railwayMaterials(T,paint,draw,texture,panorama,sky){
  function tile(name){
    const map=texture(name);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
    return map;
  }
  const rock=tile('granite'),grass=tile('meadow'),gravel=tile('ballast');
  const snow={value:0},exposure={value:1},submersion={value:0};
  // Sample the same skyline as the cylindrical backdrop. Rolling stock uses the
  // reflected eye vector, so highlights travel across curved shells on bends.
  function enamel(mat,amount=.11,windowPane=false){
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{horizon:{value:panorama},tint:{value:sky.material.color},exposure,submersion,shine:{value:amount},pane:{value:windowPane}});
      shader.fragmentShader=`
        uniform sampler2D horizon;
        uniform vec3 tint;
        uniform float exposure, shine, submersion;
        uniform bool pane;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float u=(atan(ray.x,ray.z)-.87)/PI;
        float v=.331+ray.y*.83;
        vec3 env=texture2D(horizon,vec2(u,clamp(v,.02,.98))).rgb;
        float facing=clamp(dot(eye,normal),0.,1.);
        float fresnel=pow(1.-facing,3.);
        // The dark track bed under the horizon and an overhanging sun visor.
        float line=.025*sin(43.*u)+.012*sin(122.*u)+.008*sin(245.*u);
        env=mix(vec3(.026,.043,.035),env,smoothstep(-.19+line,-.16+line,ray.y));
        // Replace mountain reflections below the waterline with filtered
        // skylight and the alternating dark frame and bright sill of the tube.
        if(submersion>0.){
          float rib=pow(max(0.,cos(u*42.+ray.y*3.)),14.);
          vec3 blue=mix(vec3(.008,.039,.065),vec3(.19,.76,.96),smoothstep(-.3,1.,ray.y));
          blue*=1.-rib*.55;
          blue+=vec3(.66,.84,.86)*exp(-abs(ray.y+.12)*60.);
          env=mix(env,blue,submersion);
        }
        env*=tint*exposure;
        if(pane){
          outgoingLight=outgoingLight*.55+env*vec3(.58,.85,1.)*(shine+.42*fresnel)
            *(.57+.43*smoothstep(-.15,.3,ray.y));
        }else{
          outgoingLight+=env*shine*(.4+fresnel*2.);
        }
        #include <opaque_fragment>`);
    };
    return mat;
  }
  const ground=paint(0xeee6cb,{map:grass});
  // Mix meadow, cliff and snow by slope. Vertical faces use the elevation
  // in their texture coordinates to keep the stone from stretching.
  ground.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{cliff:{value:rock},snow});
    shader.vertexShader='varying vec3 land;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nland=position;');
    shader.fragmentShader='varying vec3 land; uniform sampler2D cliff; uniform float snow;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 slope=abs(normalize(cross(dFdx(land),dFdy(land))));
        vec3 stone=mix(texture2D(cliff,land.zy*.064).rgb,texture2D(cliff,land.xy*.064).rgb,
          smoothstep(.18,.63,slope.z));
        float variation=texture2D(map,land.xz*.027).g;
        float face=smoothstep(.125,.46,1.-slope.y+stone.g*.15);
        vec3 pasture=diffuseColor.rgb*(.58+1.42*variation);
        pasture=mix(pasture,vec3(.78,.86,.94),snow*smoothstep(.09,.29,variation+.4*diffuseColor.g));
        diffuseColor.rgb=mix(pasture,stone,face);
      `);
  };
  const ballast=paint(0xdbcdc3,{map:gravel,bumpMap:gravel,bumpScale:.032});
  const ties=paint(0x594336,{map:rock,bumpMap:rock,bumpScale:.008});
  const concrete=paint(0xe2ded9,{map:rock});
  const pavers=draw(512,512,(c,w,h)=>{
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=i*128,y=j*128;
      c.fillStyle='#615c55';c.fillRect(x,y,128,128);
      c.fillStyle='#cac3b0';c.fillRect(x+1,y+1,125,125);
      c.fillStyle='hsl(40,10%,'+(59+(i*3+j*7)%9)+'%)';c.fillRect(x+3,y+3,123,123);
    }
    for(let k=0;k<64000;k++){
      c.fillStyle=k%2?'#382e2320':'#ffffff24';
      c.fillRect(Math.random()*w,Math.random()*h,2,2);
    }
  });
  pavers.wrapS=pavers.wrapT=T.RepeatWrapping;pavers.anisotropy=8;
  const paving=paint(0xffffff,{map:pavers,bumpMap:pavers,bumpScale:.014});
  const shade=draw(128,128,c=>{
    const gradient=c.createRadialGradient(64,64,1,64,64,64);
    gradient.addColorStop(0,'#000f');gradient.addColorStop(.48,'#000b');gradient.addColorStop(1,'#0000');
    c.fillStyle=gradient;c.fillRect(0,0,128,128);
  });
  const shadow=new T.MeshBasicMaterial({map:shade,depthWrite:false,transparent:true,opacity:.68});
  return {enamel,rock,ground,ballast,ties,concrete,paving,shadow,snow,exposure,submersion};
}

// The Alpine Express carries an illuminated destination board and a painted
// mountain crest. Transparent edges let the enamel show through the decals.
function expressFittings(kit,g){
  const {T,box,mesh,beam,group,draw,paint,flat,red,rubber,iron,steel,dark,cream,glass}=kit;
  const crest=draw(512,256,c=>{
    c.fillStyle='#fff8e5';
    c.beginPath();
    for(const [x,y] of [[0,218],[176,47],[222,93],[301,7],[512,218],[307,90],[350,164],[294,129],[199,225],[232,142],[176,102]])c.lineTo(x,y);
    c.fill();
    c.beginPath();c.moveTo(82,236);c.quadraticCurveTo(268,198,444,236);
    c.quadraticCurveTo(248,222,82,250);c.fill();
  });
  const mark=paint(0xffffff,{map:crest,alphaTest:.4});
  const wordmark=draw(1024,128,c=>{
    c.font='italic 900 98px Arial';c.fillStyle='#fff8e6';c.textAlign='center';
    c.fillText('ALPINE EXPRESS',512,99);
  });
  const lettering=paint(0xffffff,{map:wordmark,alphaTest:.38});
  const board=draw(768,96,(c,w,h)=>{
    c.fillStyle='#0f1619';c.fillRect(0,0,w,h);
    c.fillStyle='#ffc247';c.shadowColor='#ff7600';c.shadowBlur=12;
    c.font='bold 72px monospace';c.textAlign='center';c.fillText('ALPINE EXPRESS',384,74);
    c.fillStyle='#15181788';
    for(let i=0;i<w;i+=5)c.fillRect(i,0,1,h);
    for(let i=0;i<h;i+=5)c.fillRect(0,i,w,1);
  });
  const screen=group(g,0,3.52,-6.18);screen.rotation.x=.52;
  box(screen,rubber,0,0,0,1.84,.286,.099,.035);
  mesh(screen,new T.PlaneGeometry(1.73,.215),flat(0xffffff,{map:board}),0,0,-.052,false).rotation.y=Math.PI;
  mesh(g,new T.PlaneGeometry(.76,.403),mark,0,1.78,-7.035,false).rotation.set(.105,Math.PI,0);
  beam(g,rubber,[0,2.15,-6.91],[0,3.39,-6.26],.054);
  beam(g,iron,[0,2.16,-6.93],[0,3.39,-6.28],.014);
  const gasket=paint(0x260e0c),louver=paint(0x45525a,{roughness:.46,metalness:.35});
  for(const side of [-1,1]){
    const panel=(mat,x,y,z,w,h)=>{
      mesh(g,new T.PlaneGeometry(w,h),mat,side*x,y,z,false).rotation.y=side*Math.PI/2;
    };
    // Flush louvres and insulated high-voltage equipment on the side wall.
    box(g,red,side*1.509,2.89,1.22,.112,1.75,8.29);
    box(g,gasket,side*1.57,3.16,1.2,.029,.82,7.54);
    for(let i=0;i<11;i++)box(g,louver,side*1.6,2.82+i*.067,1.2,.056,.027,7.42).rotation.z=side*.33;
    for(let i=-3;i<=3;i++)box(g,red,side*1.623,3.16,1.2+i*1.23,.035,.84,.083);
    panel(mark,1.575,2.18,-1.45,1.55,.78);
    panel(lettering,1.574,2.18,1.94,5,.63);
    box(g,steel,side*1.642,2.23,-4.04,.044,.059,.22);
    for(const z of [-4.49,-3.22]){
      box(g,steel,side*1.646,1.83,z,.036,1.33,.044);
      for(const y of [1.18,2.48])box(g,dark,side*1.6,y,z,.13,.055,.071);
    }
    for(let j=0;j<3;j++)box(g,steel,side*1.495,.57+.23*j,-3.85,.26,.042,.93);
    beam(g,iron,[1.4*side,3.36,-5.44],[1.8*side,3.26,-5.32],.05);
    box(g,rubber,side*1.78,3.02,-5.33,.25,.46,.14,.05).rotation.y=-side*.42;
    box(g,glass,side*1.77,3.02,-5.26,.205,.4,.03).rotation.y=-side*.42;
    for(let k=0;k<8;k++)box(g,steel,side*.69,4.265,-.51+k*.41,.26,.038,.142);
    for(const z of [-2.7,3.94]){
      box(g,iron,.53*side,4.086,z,.44,.16,.52);
      for(let k=0;k<4;k++)box(g,gasket,.53*side,4.2+k*.062,z,.24,.043,.24);
    }
    beam(g,steel,[.53*side,4.41,-2.7],[.53*side,4.41,3.94],.032);
    box(g,rubber,side*.88,.52,-7.13,.65,.24,.1,.042);
    for(let j=0;j<3;j++)box(g,iron,side*.88,.44+j*.073,-7.2,.58,.026,.042);
    // Air brake hoses hang underneath the centre coupler.
    let prev=[.59*side,.82,-7.21];
    for(let k=1;k<=10;k++){
      const a=k*Math.PI/10,point=[side*(.8-.21*Math.cos(a)),.82-.51*Math.sin(a),-7.22-.16*Math.sin(a)];
      beam(g,rubber,prev,point,.046);prev=point;
    }
    box(g,red,side*.59,.815,-7.26,.081,.114,.094);
  }
  box(g,iron,0,4.09,-3.5,1.56,.18,1.51,.065);
  for(let k=-5;k<=5;k++) box(g,dark,0,4.186,-3.5+k*.116,1.36,.03,.058);
}

// Brake cylinders, springs, bearing boxes and polished wheel treads shared by the fleet.
function runningGear(kit,g){
  const {T,box,beam,iron,steel,dark,rubber}=kit;
  for(const side of [-1,1]){
    for(let i=-3;i<=3;i++){
      box(g,dark,1.2*side,.57,i*.79,.12,.51,.746);
      box(g,iron,1.267*side,.57,i*.79,.025,.43,.68);
      box(g,steel,1.287*side,.66,i*.79,.025,.035,.157);
    }
    for(const z of [-4.42,4.42]){
      box(g,rubber,1.1*side,.63,z,.28,.23,2.88);
      box(g,iron,1.24*side,.47,z,.118,.12,2.09);
      for(const dir of [-1,1]){
        const hub=z+dir*.95;
        box(g,dark,1.224*side,.433,hub,.28,.338,.38);
        box(g,steel,1.37*side,.433,hub,.048,.167,.171);
        for(let k=0;k<5;k++) box(g,iron,1.26*side,.57+k*.062,z+dir*.49,.193,.038,.27);
        beam(g,steel,[1.31*side,.42,hub],[1.31*side,.8,hub+.39*dir],.061);
      }
    }
  }
}

// Periodic normals for the two moving layers of the reflected water surface.
// Sum waves with integer spatial frequencies to wrap without a seam.
function alpineWater(T,Water,length){
  const size=256,data=new Uint8Array(size*size*4);
  const waves=[[12,6],[5,-19],[21,-7],[11,33],[48,9],[35,-40],[61,27],[4,72]];
  for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++){
    let dx=0,dz=0;
    for(const [a,b] of waves){
      const slope=Math.sin(2*Math.PI*(i*a+j*b)/size+a)/Math.sqrt(a*a+b*b);
      dx+=a*slope;dz+=b*slope;
    }
    data[k++]=128+dx*9;data[k++]=128+dz*9;data[k++]=252;data[k++]=255;
  }
  const normals=new T.DataTexture(data,size,size);
  normals.wrapS=normals.wrapT=T.RepeatWrapping;
  normals.magFilter=T.LinearFilter;normals.minFilter=T.LinearMipmapLinearFilter;
  normals.generateMipmaps=normals.needsUpdate=true;
  const lake=new Water(new T.PlaneGeometry(515,length+80),{
    waterNormals:normals,textureWidth:512,textureHeight:384,
    sunDirection:new T.Vector3(.56,.62,-.55).normalize(),sunColor:0xfff3dd,
    waterColor:0x147482,distortionScale:1.46,fog:true
  });
  lake.material.uniforms.size.value=3;
  lake.rotation.x=-Math.PI/2;
  return lake;
}
