// Fish face +Z. Measurements are percentages of total length, from the tail
// towards the lips. Each body section gives length, back, belly and half-width.
// As on the painted flank, negative heights are above the lateral line.
function reefFish(T,draw,seaMaterial){
  const {sin,cos,PI,abs,max,min}=Math;
  const profiles=[
    {name:'blue tang',size:.38,count:60,groupSize:5,swim:10,
      body:[[18,-3,3,1.6],[29,-5,6,3],[45,-15,14,6],[63,-20,18,7.3],[76,-19,17,6.5],[87,-13,13,5],[96,-4,8,3],[100,2,4,.6]],
      eye:[86,-6.6,2.55],palette:['#06183b','#1654da','#278aff','#79cdff'],tail:['#ffbc14','#ffe447','#152653'],
      fin:['#0834ac','#041849','#44caff'],dorsal:[[22,-6],[33,-15],[54,-22],[70,-22],[79,-17]],
      anal:[[23,7],[38,16],[55,19],[65,17]],fork:6,span:15},
    {name:'yellow tang',size:.32,count:48,groupSize:4,swim:11,
      body:[[18,-4,3,1.8],[29,-7,8,3],[43,-18,18,5],[61,-23,21,6.9],[74,-21,19,6],[84,-13,14,4.8],[92,-2,9,2.8],[99,2,6,1],[100,3,5,.5]],
      eye:[80,-7.8,2.85],palette:['#cb6904','#ffba05','#ffe421','#fff4a0'],tail:['#f7b502','#ffe849','#fefb9d'],
      fin:['#ed9b08','#ffda08','#fff582'],dorsal:[[22,-8],[33,-23],[51,-30],[68,-30],[79,-17]],
      anal:[[22,8],[31,22],[49,27],[66,21]],fork:2,span:14},
    {name:'sergeant major',size:.26,count:64,groupSize:8,swim:13,
      body:[[18,-3.7,4,1.8],[32,-6,7,3.5],[50,-17,15,7],[66,-21,18,8],[80,-18,14,7],[93,-8,8,4],[100,0,3,.5]],
      eye:[84,-6.7,3.55],palette:['#42543c','#efcc46','#cbd5cb','#f0f6f5'],tail:['#789193','#a7b7aa','#e2dfaa'],
      fin:['#989b62','#849294','#d4d9bb'],dorsal:[[25,-10],[41,-20],[58,-23],[73,-23],[80,-17]],
      anal:[[26,11],[43,19],[56,16]],fork:9,span:17},
    {name:'parrotfish',size:.86,count:20,groupSize:2,swim:6.5,
      body:[[19,-5,5,3],[34,-8,9,5],[54,-14,14,9],[73,-16,15,10],[86,-13,12,8.6],[95,-7,8,5.3],[100,-1,4,1.3]],
      eye:[85,-6,2.1],palette:['#202256','#197978','#21beb0','#a4ebaa'],tail:['#146b76','#e68f58','#1ad9d2'],
      fin:['#c84268','#125a86','#38e9ca'],dorsal:[[27,-10],[41,-15],[60,-19],[76,-18],[80,-14]],
      anal:[[26,10],[39,14],[55,14]],fork:5,span:13},
    {name:'grouper',size:1.31,count:8,swim:4.6,
      body:[[17,-6,6,3],[33,-7,9,5.5],[55,-15,16,9],[72,-16,16,11],[84,-12,13,10],[96,-5,8,6],[100,-3,2,1.6]],
      eye:[86,-6,2.15],palette:['#352d25','#756246','#a98a5c','#d6cbaa'],tail:['#594f3a','#827157','#302a25'],
      fin:['#584436','#997b52','#302a25'],dorsal:[[23,-6],[28,-14],[45,-15],[55,-17],[69,-21],[77,-14]],
      anal:[[26,8],[31,15],[48,18],[58,15]],fork:-4,span:12},
    {name:'silverside',size:.21,count:150,swim:16,
      body:[[20,-1.5,1.5,1],[36,-3,3,1.7],[62,-5,6,3.7],[80,-5,5,3.3],[92,-3,3,2.2],[100,0,1,.3]],
      eye:[87,-1,1.9],palette:['#192b41','#587983','#afcbd6','#ffffff'],tail:['#56717c','#acc4c7','#536678'],
      fin:['#849fa3','#99b7bb','#accada'],dorsal:[[31,-4],[46,-9],[51,-4]],anal:[[28,4],[51,7],[55,4]],fork:10,span:10},
    {name:'clownfish',size:.17,count:18,swim:14,
      body:[[17,-5,5,2.4],[30,-7,7,3.6],[51,-14,14,6.9],[73,-16,16,8.4],[87,-12,12,7],[97,-4,6,3.8],[100,0,3,.7]],
      eye:[87,-4.5,3.1],palette:['#9d3004','#fd5c09','#ff7f0b','#ffbb4d'],tail:['#ff7c0e','#141123','#fff4de'],
      fin:['#ff710a','#161120','#ffeac6'],dorsal:[[25,-7],[35,-15],[48,-16],[59,-21],[72,-18],[77,-14]],
      anal:[[31,8],[38,15],[52,16],[58,14]],fork:-4,span:12},
    {name:'queen angelfish',size:.55,count:16,swim:7.8,
      body:[[18,-4,4,2],[30,-11,11,3],[48,-21,21,6.2],[65,-25,23,7.6],[81,-20,18,6],[94,-4,9,3.4],[100,2,5,1]],
      eye:[83,-6.8,2.9],palette:['#0c294e','#0f77a7','#11a19d','#faac28'],tail:['#f89204','#ffd924','#fff788'],
      fin:['#138eba','#162e90','#53e7fb'],dorsal:[[9,-23],[30,-25],[52,-29],[72,-27],[79,-19]],
      anal:[[12,25],[31,23],[51,27],[66,21]],fork:0,span:13},
    {name:'humphead wrasse',size:1.65,count:8,swim:4,
      body:[[18,-6,6,3.5],[32,-9,10,5],[58,-17,17,10.4],[74,-18,16,11.6],[84,-22,14,10],[91,-17,11,7.5],[94,-7,8,5],[100,-2,3,2.3]],
      eye:[85,-7.7,1.85],palette:['#083540','#17655d','#3d9c75','#bad992'],tail:['#186966','#337f77','#ffda68'],
      fin:['#176760','#26758c','#93e2ae'],dorsal:[[23,-8],[36,-16],[59,-21],[73,-18]],anal:[[24,7],[35,13],[55,17]],fork:-3,span:14}
  ];

  // Use the same smooth interpolation for the skin, eye sockets and fin roots.
  function curve(points,x){
    const i=points.findIndex(p=>p[0]>=x);
    if(i<=0)return points[i===0?0:points.length-1];
    const a=points[max(0,i-2)],b=points[i-1],c=points[i],d=points[min(points.length-1,i+1)];
    const span=c[0]-b[0],t=(x-b[0])/span,h=t*t*(3-2*t);
    return b.map((v,j)=>v+(c[j]-v)*h+span*t*(1-t)*(
      (1-t)*(c[j]-a[j])/(c[0]-a[0])-t*(d[j]-v)/(d[0]-b[0])));
  }

  // The top of the texture wraps both flanks. Three strips below it hold
  // the tail, median and paired fins, with the rays running from root to tip.
  function livery(sp){
    const [ex,ey,er]=sp.eye;
    let seed=ex*517;
    const rand=()=>(seed=seed*16807%2147483647)/2147483647;
    return draw(512,512,c=>{
      function path(d,colour,width){
        const p=new Path2D(d);
        if(width){c.strokeStyle=colour;c.lineWidth=width;c.stroke(p)}
        else {c.fillStyle=colour;c.fill(p)}
      }
      function dot(x,y,r,col){
        c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=col;c.fill();
      }
      c.save();c.translate(0,160);c.scale(5,5);
      c.beginPath();c.rect(0,-32,103,64);c.clip();c.lineCap='round';
      const height=max(...sp.body.map(p=>p[2])),grad=c.createLinearGradient(0,-height,0,height);
      sp.palette.forEach((col,i)=>grad.addColorStop([0,.29,.59,1][i],col));
      c.fillStyle=grad;c.fillRect(0,-32,103,64);
      switch(sp.name){
        case 'blue tang':
          path('M17 -4 Q38 -10 43 -16 Q63 -25 79 -17 L89 -8 Q82 -9 77 -11 C69 -13 68 3 59 5 Q46 10 19 2Z','#071639');
          path('M40 -5 C51 -12 64 -12 62 -7 C60 1 47 -1 40 -5','#2887ee');
          path('M14 -6 L37 0 L14 6','#ffce12');break;
        case 'yellow tang':
          path('M25 1 Q47 -2 78 0 Q49 2 25 1','#fffaaa85');
          path('M21 0 Q27 -2 31 -.2 Q26 1 21 0','#ffffff');break;
        case 'sergeant major':
          for(const x of [33,44,55,67,78])
            path('M'+(x-4)+' -27 q7 13 3 40 l4 -2 q4 -17 0 -38Z','#0b1524');
          break;
        case 'parrotfish':
          for(let i=0;i<5;i++)path('M71 '+(-11+5*i)+' q9 6 19 4 t11 1',i%2?'#f16f75':'#43fce4',1.2);
          path('M94 -7 Q95 0 94 8 L101 5 L101 -3Z','#ffb485');break;
        case 'grouper':
          for(let i=0;i<590;i++)dot(rand()*100,rand()*36-18,.19+rand()**3*1.5,i%7?'#37291cb3':'#e7daac99');
          break;
        case 'silverside':
          path('M17 0 Q52 -2 89 0','#142c53',1.65);path('M17 -.5 Q52 -2.5 89 0','#deffff',1.27);break;
        case 'clownfish':
          for(const band of ['M26 -13 Q32 -2 26 13','M52 -19 C53 -8 65 -5 57 0 Q51 6 54 18','M76 -19 Q69 -4 80 17']){
            path(band,'#251326',10);path(band,'#fff5df',7);
          }
          break;
        case 'queen angelfish':
          path('M78 -23 Q70 -8 75 15','#fec12f',2);
          path('M85 -21 Q81 -15 84 -8','#08204b',5);
          dot(79,-16,4.8,'#3ceeff');dot(79,-16,3.9,'#101847');
          for(let i=0;i<7;i++)dot(79+sin(i*.9)*2.1,-16+cos(i*.9)*2.1,.47,'#44daff');
          path('M88 8 Q94 2 99 4','#ffcb25',5);break;
        case 'humphead wrasse':
          for(let i=0;i<23;i++){
            const x=69+i*1.37;
            path('M'+x+' -24 q-5 9 0 14 t0 13 t2 17','#6ccba5',.52);
          }
          path('M71 -12 L85 -8 L92 -8 M71 -7 L85 -7','#172734',1.08);break;
      }
      // Mottled pigment breaks up the larger blocks of colour.
      for(let i=0;i<340;i++){
        const x=rand()*90+15,y=rand()*46-23;
        dot(x,y,.17+rand()**3*1.24,i%2?'#0b26360e':'#ffffdd10');
      }
      // Stagger the scale rows, fading them into the cheeks.
      const spacing=sp.name==='humphead wrasse'?2.65:sp.name==='parrotfish'?3.45:1.67;
      for(let j=-14;j<=14;j++)for(let i=0;i<35;i++){
        const x=18+(i+abs(j%2)*.5)*spacing,y=j*spacing*.8;
        if(x>72)continue;
        c.globalAlpha=(.17+rand()*.28)*(spacing>2?.94:.55)*min(1,(72-x)/6);
        dot(x,y,spacing*.46,rand()<.5?'#0a204744':'#ffe8be5c');
        c.beginPath();c.arc(x,y,spacing*.64,PI*.68,PI*1.32);
        c.strokeStyle=spacing>2?'#ffca67':'#e6faff';c.lineWidth=spacing*.13;c.stroke();
        c.strokeStyle='#00172c';c.lineWidth=.12;c.stroke();
      }
      c.globalAlpha=1;
      c.save();c.translate(ex-9,0);c.scale(1,height/16);
      path('M0 -11 C-3 -6 -7 7 6 11 Q-1 4 0 -11','#0a182738');
      path('M0 -11 C-2 -6 -6 6 6 11','#07152280',.43);
      path('M1 -10 C-1 -6 -5 6 7 11','#ffecc36b',.52);
      c.restore();
      const mouth=sp.body.at(-1),lip=(mouth[1]+mouth[2])/2;
      path('M101 '+lip+' q-4 -.4 -8 1','#181320',.73);
      path('M101 '+(lip+.8)+' q-4 -.4 -7 .84','#fff0d6a1',.43);
      dot(94,lip-2,.47,'#101919ae');
      dot(ex,ey,er*1.46,'#14223846');
      dot(ex,ey,er*1.12,'#132233');
      const iris=c.createRadialGradient(ex,ey,0,ex,ey,er);
      iris.addColorStop(.55,'#181d18');iris.addColorStop(.81,'#cb9a48');iris.addColorStop(1,'#82703e');
      dot(ex,ey,er,iris);
      dot(ex,ey,er*.69,'#030c15');dot(ex+.23*er,ey-.36*er,.15*er,'#d9fbff');
      c.restore();
      for(let i=0;i<3;i++){
        const y=320+i*64,pal=i===0?sp.tail:i===1?sp.fin:sp.name==='clownfish'?sp.fin:sp.tail;
        const fill=c.createLinearGradient(0,y+3,0,y+61);
        fill.addColorStop(0,pal[0]);fill.addColorStop(.54,pal[0]);fill.addColorStop(.81,pal[1]);fill.addColorStop(.92,pal[1]);fill.addColorStop(1,pal[2]);
        c.fillStyle=fill;c.fillRect(0,y,512,64);
        for(let x=0;x<512;x+=i===1?21:33){
          c.fillStyle='#0d173636';c.fillRect(x,y,5,64);
          c.fillStyle='#fffbce49';c.fillRect(x+5,y,3,64);
        }
      }
    });
  }

  function anatomy(sp){
    const pos=[],uv=[],indices=[],paddle=[];
    const tiny=sp.name==='silverside',root=sp.body[0][0];
    // Index the strips so positions and normals are shared across sections.
    function grid(rows,cols,point,strip=-1){
      const base=pos.length/3;
      for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
        const u=i/rows,v=j/cols,[x,y,z,flex=0]=point(u,v);
        pos.push(x*.01,-y*.01,(z-50)*.01);paddle.push(flex);
        if(strip<0)uv.push(z*5/512,1-(160+y*5)/512);
        else uv.push(.02+.96*v,1-(324+strip*64+56*u)/512);
        if(!i||!j)continue;
        const a=base+i*(cols+1)+j,b=a-1,d=a-cols-1,e=d-1;
        indices.push(e,d,b,d,a,b);
      }
    }
    const [ex,ey,er]=sp.eye;
    const sections=tiny?15:40,sides=tiny?8:20;
    grid(sections+2,sides,(u,v)=>{
      const step=Math.round(u*(sections+2))-1;
      const z=root+(100-root)*max(0,min(1,step/sections)),[,top,bottom,w]=curve(sp.body,z);
      if(step<0||step>sections)return [0,(top+bottom)/2,z+(step<0?-1:.66)];
      const y=(top+bottom)/2-(bottom-top)*sin(v*PI*2)/2;
      // A shallow corneal bulge follows the iris on either cheek.
      const eye=er*.39*max(0,1-((z-ex)**2+(y-ey)**2)/(er*er*1.55));
      return [(w+eye)*cos(v*PI*2),y,z];
    });
    // The fin spreads from the narrow tail stock into a fork or a rounded fan.
    grid(tiny?3:7,tiny?10:24,(u,v)=>{
      const f=v*2-1,tip=sp.fork<0?-sp.fork*f*f:sp.fork*(1-f*f);
      const z=(root+1)*(1-u)+(tip+.31*sin(PI*v*12)**2)*u;
      const reach=sp.span*(u-.09*sin(PI*u));
      return [.56*sin(PI*u),f*(reach+(1-u)*sp.body[0][2]*.9),z];
    },0);
    for(const side of [-1,1]){
      const edge=side<0?sp.dorsal:sp.anal;
      grid(tiny?2:5,tiny?8:28,(u,v)=>{
        const z=edge[0][0]+v*(edge.at(-1)[0]-edge[0][0]),tip=curve(edge,z)[1];
        const base=max(root+2,z+(1-v)*(side<0?10:8)),y=curve(sp.body,base)[side<0?1:2];
        const serration=side<0?.46*sin(v*PI*14)**2:0;
        return [.44*sin(u*PI),y+(tip-y+side*serration)*u-side*.85*(1-u),base+(z-base)*u];
      },1);
      // Pectorals rotate at a small base behind the gill cover. A second
      // pair of narrower pelvic fins angles away from the belly.
      const w=curve(sp.body,70)[3];
      grid(tiny?2:6,tiny?5:11,(u,v)=>{
        const fan=sin(v*PI),reach=u*(11+7*fan);
        return [side*(w*.9+reach*.44),w*(.16+(v-.5)*(.48+u*.89)+u*.37),71-reach,side*u];
      },2);
      if(!tiny)grid(3,6,(u,v)=>{
        const z=66+v*4,belly=curve(sp.body,z)[2];
        return [side*w*(.23+u*.39),belly-1.6+u*(4+v*3),z-u*(9+3*sin(v*PI))];
      },1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('finFlex',new T.Float32BufferAttribute(paddle,1));
    // Weld the longitudinal seam before computing smooth skin normals.
    const end=(sections+3)*(sides+1);
    geo.setIndex(indices.map(i=>i<end&&i%(sides+1)===sides?i-sides:i));
    geo.computeVertexNormals();
    return geo;
  }

  return profiles.map(sp=>{
    const silver=sp.name==='silverside';
    const material=seaMaterial(new T.MeshStandardMaterial({
      map:livery(sp),roughness:silver?.25:.39,metalness:silver?.32:.07,side:T.DoubleSide
    }),{swim:true});
    return {...sp,geo:anatomy(sp),material};
  });
}
