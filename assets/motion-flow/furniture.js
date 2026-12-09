import {timberMaterial} from './wood.js';
import {makeLampLeg,poseLampLegs,slotWidth} from './lamp-leg.js';
import {makeCord} from './cord.js';
// Geometry reconstructed from Tableline.3dm, CABINETLINE.AI and the 2019 installation photograph.
// Local coordinates are metres; the floor is y=0 and +z is the front of each object.
const P = Math.PI;
const IN = 0.0254;

function tools(T,woodFile='output-wood.webp') {
  const xyz = (p) => new T.Vector3(...p);
  const yAxis = xyz([0, 1, 0]);
  const mat = (color, roughness = .66, metalness = 0, other = {}) =>
    new T.MeshStandardMaterial({color, roughness, metalness, ...other});
  const wood=timberMaterial(T,'Finished wood',woodFile,.60);
  const lightWood=wood.clone();
  lightWood.color.multiplyScalar(.96);
  const metal = mat(0xa39c8c, .35, .65);
  const steel = mat(0xc9cbca, .24, .78);
  const rubber = mat(0x383936, .79);
  const fiber = mat(0x514b41, .93);
  let phase = 0;
  function mesh(parent, name, geom, material, position = [0, 0, 0]) {
    const obj = new T.Mesh(geom, material);
    obj.name = name;
    obj.position.set(...position);
    obj.castShadow = true;
    obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  // Spherical fillets only along edges/corners. The principal surfaces remain planar.
  function roundedBoard(size, radius, grain, warp) {
    const half = size.map(x => x * .5);
    const r = Math.min(radius, ...half.map(x => x * .87));
    const core = half.map(x => x-r);
    const pos=[], normal=[], uv=[], index=[];
    const seed = (++phase * .271828) % 1;
    const cuts = ax => {
      const h = half[ax], c = core[ax];
      return [-h,-c-r*.67,-c-r*.33,-c,c,c+r*.33,c+r*.67,h];
    };
    for (let axis=0; axis<3; axis++) {
      const u=(axis+1)%3, v=(axis+2)%3;
      for (const sign of [-1,1]) {
        const start=pos.length/3, uCut=cuts(u), vCut=cuts(v);
        for (const sv of vCut) {
          for (const su of uCut) {
            const point=[0,0,0];
            point[axis]=sign*half[axis]; point[u]=su; point[v]=sv;
            const origin=point.map((x,i)=>Math.min(core[i],Math.max(-core[i],x)));
            const delta=point.map((x,i)=>x-origin[i]), n=Math.hypot(...delta);
            const dir=delta.map(x=>x/n);
            const vertex=origin.map((x,i)=>x+r*dir[i]);
            const principal=grain===axis?u:grain;
            const across=principal===u?v:u;
            const uFrac=vertex[principal]/size[principal]+.5;
            const vFrac=vertex[across]/size[across]+.5;
            const sampleU=Math.min(.99,.40+size[principal]*.67);
            const sampleV=Math.min(.98,.28+size[across]*1.9);
            uv.push(seed*(1-sampleU)+uFrac*sampleU, (1-seed)*(1-sampleV)+vFrac*sampleV);
            pos.push(...(warp ? warp(vertex) : vertex)); normal.push(...dir);
          }
        }
        for(let j=0;j<vCut.length-1;j++) for(let i=0;i<uCut.length-1;i++){
          const a=start+j*uCut.length+i,b=a+1,c=a+uCut.length,d=c+1;
          if(sign>0) index.push(a,b,d,a,d,c); else index.push(a,d,b,a,c,d);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    if(warp) geo.computeVertexNormals();
    return geo;
  }
  function board(parent,name,size,position,options={}) {
    const grain = options.grain ?? size.indexOf(Math.max(...size));
    return mesh(parent,name,roundedBoard(size,options.r ?? .0014,grain,options.warp),options.material ?? wood,position);
  }
  function line(parent,name,a,b,r,material=metal,segments=12) {
    const geom = new T.CylinderGeometry(r,r,1,segments);
    const obj = mesh(parent,name,geom,material);
    pose(obj,a,b);
    return obj;
  }
  function pose(obj,a,b) {
    const start=Array.isArray(a)?xyz(a):a, end=Array.isArray(b)?xyz(b):b;
    const dir=new T.Vector3().subVectors(end,start);
    const len=dir.length();
    obj.position.addVectors(start,end).multiplyScalar(.5);
    obj.scale.y=Math.max(.00001,len);
    if(len>.00001) obj.quaternion.setFromUnitVectors(yAxis,dir.multiplyScalar(1/len));
  }
  function torus(parent,name,pos,r,bead,material=metal,plane='xy') {
    const obj=mesh(parent,name,new T.TorusGeometry(r,bead,8,30),material,pos);
    if(plane==='xz') obj.rotation.x=P*.5;
    if(plane==='yz') obj.rotation.y=P*.5;
    return obj;
  }
  function lathe(parent,name,profile,material,pos=[0,0,0],segments=48) {
    return mesh(parent,name,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),segments),material,pos);
  }
  return {mat,board,mesh,line,pose,lathe,torus,metal,steel,wood,lightWood,rubber,fiber};
}

export function createLamp(THREE) {
  const T=THREE, F=tools(T,'wood/lamp-upright.webp'), g=new T.Group();
  const tabletopWood=timberMaterial(T,'Lamp tabletop','wood/lamp-tabletop.webp');
  const footWood=timberMaterial(T,'Lamp plinth','wood/lamp-foot.webp');
  g.name='Motion Flow / pneumatic lamp table';
  const top=(138.26-119.01)*IN, w=24.2374*IN, depth=13.5*IN, baseWidth=15*IN;
  g.userData.port=[-.044,.4226,.046];
  const baseThickness=1.5*IN;
  F.board(g,'Plinth with planed shoulders',[baseWidth,baseThickness,7*IN],[0,baseThickness/2,0],{
    r:.0045,grain:0,material:footWood,warp: v=>{
      const t=Math.min(1,Math.max(0,(v[1]+baseThickness/2-.5*IN)/IN));
      return [v[0]*(1-.132*t),v[1],v[2]*(1-2/7*t)];
    }
  });
  const boardThick=.75*IN, gap=slotWidth;
  for(const s of [-1,1]) {
    const width=(depth-gap)*.5;
    F.board(g,'Tabletop leaf '+s,[w,boardThick,width],[0,top-boardThick/2,s*(gap+width)*.5],{grain:0,r:.00035,material:tabletopWood});
    F.board(g,'Hardwood cylinder stile '+s,[.5*IN,17*IN,.062],
      [s*1.19*IN,baseThickness+8.5*IN,0],{grain:1,r:.0012});
    F.board(g,'Inset cross bearer '+s,[.04,.013,depth-.009],[s*.204,top-boardThick-.0065,0],{grain:2});
  }
  const grooveFloor=top-boardThick;
  // Leave a clear bore at the middle of the channel for the air-jack rod.
  const bore=.023, runnerLength=(w-bore)/2;
  for(const side of [-1,1]){
    F.board(g,'Channel bed',[runnerLength,.013,gap+.016],[side*(runnerLength+bore)/2,grooveFloor-.0065,0],{grain:0});
  }
  // The air jack is visible in the opening between the wooden stiles.
  const barrel=F.mat(0xafa99b,.29,.63);
  F.line(g,'Air cylinder barrel',[0,.074,0],[0,.416,0],.0143,barrel,36);
  F.line(g,'Lower plug',[0,.068,0],[0,.085,0],.0156,F.metal,28);
  F.line(g,'Upper static gland',[0,.404,0],[0,.436,0],.016,F.metal,28);
  F.torus(g,'Gland wiper',[0,.436,0],.0095,.0017,F.rubber,'xz');
  F.line(g,'Stem guide bush',[0,grooveFloor-.024,0],[0,grooveFloor,0],.0108,F.steel,30);
  // Exit between the two wooden stiles before turning toward the chair.
  F.line(g,'Cylinder air port',[0,.420,.011],[0,.420,.038],.0048,F.metal,24);
  F.line(g,'Pneumatic elbow',[0,.420,.038],[0,.4226,.046],.0056,F.metal,20);
  F.line(g,'Hose barb',[0,.4226,.046],g.userData.port,.0048,F.steel,18);
  for(const x of [-.023,-.031,-.038]){
    F.torus(g,'Hose barb ridge',[x,.4226,.046],.0048,.0012,F.metal,'yz');
  }

  const lift=new T.Group();lift.name='Lamp carriage';g.add(lift);
  // Light glows through the open linen drum, brightest at the height of the bulb.
  const weaveData=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const i=(y*64+x)*4, v=241+((x%4===0)?-6:0)+((y%5===1)?-4:0)+Math.round(2*Math.sin(x*1.8+y*.73));
    weaveData[i]=v;weaveData[i+1]=v;weaveData[i+2]=v;weaveData[i+3]=255;
  }
  const weave=new T.DataTexture(weaveData,64,64,T.RGBAFormat);
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(8,2.2);
  weave.magFilter=T.LinearFilter;weave.minFilter=T.LinearMipmapLinearFilter;weave.generateMipmaps=true;weave.needsUpdate=true;
  weave.colorSpace=T.SRGBColorSpace;
  const glowData = new Uint8Array(64 * 4);
  for (let y = 0; y < 64; y++) {
    const strength = .25 + .75 * Math.exp(-7 * (y / 63 - .38) ** 2);
    glowData.set([255 * strength, 132 * strength, 39 * strength, 255], y * 4);
  }
  const transmission = new T.DataTexture(glowData,1,64,T.RGBAFormat);
  transmission.minFilter=transmission.magFilter=T.LinearFilter;
  transmission.needsUpdate=true;
  const cloth=F.mat(0xece7d8,.98,0,{map:weave,side:T.DoubleSide,emissive:0xffffff,emissiveMap:transmission,emissiveIntensity:0});
  const unlitLinen=cloth.color.clone(), backlitLinen=new T.Color(0xf1b46f);
  const shadeR=8.75*IN*.5,shadeH=8*IN;
  const shade=F.mesh(lift,'Linen drum',new T.CylinderGeometry(shadeR-.001,shadeR,shadeH,80,1,true),cloth,[0,shadeH/2,0]);
  shade.castShadow=true;
  const seam=F.mat(0xd4cebd,.84);
  F.torus(lift,'Rolled lower linen hem',[0,.0015,0],shadeR-.0007,.0019,seam,'xz');
  F.torus(lift,'Rolled upper linen hem',[0,shadeH-.001,0],shadeR-.0019,.0017,seam,'xz');
  F.line(lift,'Printed stem collar',[0,-.009,0],[0,.022,0],.011,F.rubber,28);
  F.line(lift,'Lamp socket',[0,.017,0],[0,.051,0],.0154,F.mat(0xd6ccba,.62),30);
  for(const y of [.032,.036,.040])F.torus(lift,'Socket ridge',[0,y,0],.0155,.0009,F.metal,'xz');
  const bulb=F.mat(0xf0efe9,.29,0,{emissive:0xffd09a,emissiveIntensity:0});
  const light = new T.PointLight(0xffc783,0,1.2);
  light.position.set(0,.087,0);
  lift.add(light);
  F.lathe(lift,'Opal bulb',[[.008,.045],[.012,.05],[.014,.06],[.02,.071],[.026,.082],[.028,.092],[.026,.101],[.02,.109],[.012,.114],[.001,.116],[0,.1162]],bulb);
  for(let i=0;i<3;i++){
    const a=.5+i*P*2/3;
    F.line(lift,'Lower shade spider',[.009*Math.cos(a),.021,.009*Math.sin(a)],
      [(shadeR-.002)*Math.cos(a),.003,(shadeR-.002)*Math.sin(a)],.00145,F.metal,10);
  }
  const links=[-1,1].map(side=>makeLampLeg(T,F.wood,F.metal,side));
  g.add(...links);
  const piston=F.line(g,'Telescoping piston rod',[0,.417,0],[0,top+.007,0],.0053,F.steel,28);
  const clamp=p=>Math.max(0,Math.min(1,Number.isFinite(p)?p:0));
  function setPress(p) {
    p=clamp(p);
    const travel=T.MathUtils.smoothstep(p,0,.96);
    const angle=P*.5*(1-travel);
    const apexY=poseLampLegs(links,angle,top);
    lift.position.y=Math.max(top,apexY-.375*IN)+.00035;
    const glow=T.MathUtils.smoothstep(p,.76,.96);
    cloth.color.lerpColors(unlitLinen,backlitLinen,glow);
    cloth.emissiveIntensity=2.1*glow;
    bulb.emissiveIntensity=4*glow;
    light.intensity=.46*glow;
    F.pose(piston,[0,.417,0],[0,apexY+.007,0]);
  }
  setPress(0);
  return {group:g,setPress};
}

function plant(T,F,parent) {
  const p=new T.Group();p.name='Ceramic pot fixed to inner face';parent.add(p);
  p.position.set(0,.154,-.0077);p.rotation.x=-P/2;
  const ceramic=F.mat(0xe9e3d3,.57),soil=F.mat(0x453a2d,.98);
  F.lathe(p,'Ivory stoneware pot',[[0,0],[.023,0],[.024,.002],[.031,.0525],[.032,.0535],
    [.032,.0553],[.030,.0562],[.028,.055],[.025,.040],[.022,.003],[0,.003]],ceramic);
  F.mesh(p,'Soil surface',new T.CylinderGeometry(.0277,.0276,.002,36),soil,[0,.0515,0]);
  const green=[0x637548,0x70804b,0x89945b,0x485e39].map(c=>F.mat(c,.83,0,{side:T.DoubleSide}));
  const stemMat=F.mat(0x6a6850,.91);
  let state=10931;
  function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}
  const leaves=[[],[],[],[]],leafNormals=[[],[],[],[]];
  const stemV=[],stemI=[];const vup=new T.Vector3(0,1,0);
  function twig(a,b,r){
    const dir=b.clone().sub(a).normalize(),u=dir.clone().cross(Math.abs(dir.y)>.94?new T.Vector3(1,0,0):vup).normalize(),v=dir.clone().cross(u);
    const start=stemV.length/3,n=5;
    for(const [at,rr] of [[a,r],[b,r*.63]])for(let j=0;j<n;j++)stemV.push(...at.clone().addScaledVector(u,rr*Math.cos(j*2*P/n)).addScaledVector(v,rr*Math.sin(j*2*P/n)).toArray());
    for(let j=0;j<n;j++){const k=(j+1)%n;stemI.push(start+j,start+k,start+j+n,start+k,start+k+n,start+j+n);}
  }
  function leaf(base,axis,len,w,materialIndex){
    axis.normalize();
    const side=axis.clone().cross(vup).normalize();
    const halfway=base.clone().addScaledVector(axis,len*.48);
    halfway.y+=w*.65;
    const left=halfway.clone().addScaledVector(side,w),right=halfway.clone().addScaledVector(side,-w);
    const tip=base.clone().addScaledVector(axis,len);
    for(const vs of [[base,left,halfway],[halfway,left,tip],[base,halfway,right],[halfway,tip,right]]){
      const nn=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).normalize();
      for(const vv of vs){leaves[materialIndex].push(...vv.toArray());leafNormals[materialIndex].push(...nn.toArray());}
    }
  }
  for(let i=0;i<30;i++){
    const a=i*2.39996+random()*.28,rad=.005+.012*random();
    const from=new T.Vector3(rad*Math.cos(a),.052,rad*Math.sin(a));
    const tall=.035+.051*random(),spread=.012+.024*random();
    const end=from.clone().add(new T.Vector3(spread*Math.cos(a),tall,spread*Math.sin(a)));
    twig(from,end,.00056+random()*.00027);
    for(let j=0;j<6;j++){
      const t=.22+j*.132,at=from.clone().lerp(end,t);
      const orient=a+(j%2?1:-1)*(.67+random()*.48);
      leaf(at,new T.Vector3(Math.cos(orient),.44+.7*random(),Math.sin(orient)),.009+.012*random(),.00135+.0011*random(),Math.floor(random()*4));
    }
  }
  const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(stemV,3));tg.setIndex(stemI);tg.computeVertexNormals();F.mesh(p,'Sprig stems',tg,stemMat);
  for(let i=0;i<4;i++){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(leaves[i],3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(leafNormals[i],3));
    F.mesh(p,'Sprig leaves '+(i+1),geo,green[i]);
  }
}

export function createCabinet(THREE) {
  const T=THREE,F=tools(T),g=new T.Group();g.name='Motion Flow / cable cabinet';
  const H=33*IN, width=7*IN, bottomD=8*IN, topD=9*IN, t=.0141;
  const hingeHeight=23*IN, shelfLength=10*IN-.0045;
  const back=-bottomD/2,slope=(topD-bottomD)/H;
  const front=y=>bottomD/2+slope*y;
  g.userData.port=[0,.028,.109];
  const outerWood=timberMaterial(T,'Cabinet side grain','wood/cabinet-flank.webp');
  for(const s of [-1,1]){
    F.board(g,'Tapered side panel '+s,[t,H,bottomD],[s*(width-t)/2,H/2,0],{
      r:.0013,grain:1,material:outerWood,warp:v=>[v[0],v[1],v[2]+(v[2]+bottomD/2)/bottomD*(v[1]+H/2)*slope]
    });
  }
  const insideW=width-2*t;
  F.board(g,'Recessed back',[insideW,H-.001,.009],[0,H/2,back+.0045],{grain:1,r:.00075});
  F.board(g,'Fixed bottom',[insideW,t,bottomD-.015],[0,t/2,.004],{grain:2,r:.0009});
  F.board(g,'Cabinet cap',[insideW,t,topD-.017],[0,H-t/2,(back+front(H))/2-.003],{grain:2,r:.001});
  const crease=Math.atan(slope),lowerH=hingeHeight-.0033;
  const lower=F.board(g,'Lower front',[insideW-.0018,lowerH/Math.cos(crease),t],
    [0,lowerH/2,front(lowerH/2)-t/2],{grain:1,r:.0011});lower.rotation.x=crease;
  const pivot=new T.Group();pivot.name='Drop-front shelf pivot';g.add(pivot);
  pivot.position.set(0,hingeHeight,front(hingeHeight)-t/2);
  F.board(pivot,'Drop-front shelf',[insideW-.002,shelfLength,t],[0,shelfLength/2,0],{grain:1,r:.00135});
  F.line(g,'Wood hinge spindle',[-insideW/2-.002,hingeHeight,pivot.position.z],[insideW/2+.002,hingeHeight,pivot.position.z],.0047,F.lightWood,28);
  for(const x of [-.054,-.018,.018,.054]){
    F.line(g,'Knuckle of the wood hinge',[x-.011,hingeHeight,pivot.position.z],[x+.011,hingeHeight,pivot.position.z],.0062,F.wood,22);
  }
  plant(T,F,pivot);
  const eyeX=insideW/2-.014;
  const eyeY=H-.051, eyeZ=front(eyeY)-.026;
  const anchor=[eyeX,eyeY,eyeZ];
  F.line(g,'Fixed eye bolt shank',[insideW/2+.001,eyeY,eyeZ],[eyeX,eyeY,eyeZ],.0016,F.steel,12);
  F.torus(g,'Fixed cable eye',anchor,.0042,.00125,F.steel,'yz');
  const attach=[eyeX,shelfLength*.63,-t/2-.008];
  F.line(pivot,'Shelf eye bolt shank',[eyeX,attach[1],-t/2],[eyeX,attach[1],attach[2]],.0017,F.steel,12);
  F.torus(pivot,'Shelf cable eye',attach,.0038,.0012,F.steel,'yz');
  const cordRadius=.00088, pulleyZ=back+.018;
  F.line(g,'Internal cord / upper return',[eyeX,eyeY,pulleyZ],[eyeX,eyeY,eyeZ],cordRadius,F.fiber,8);
  F.line(g,'Internal cord / vertical return',[eyeX,.028,pulleyZ],[eyeX,eyeY,pulleyZ],cordRadius,F.fiber,8);
  F.line(g,'Internal cord / lower return',[eyeX,.028,pulleyZ],g.userData.port,cordRadius,F.fiber,8);
  F.torus(g,'Upper guide eye',[eyeX,eyeY,pulleyZ],.0043,.00115,F.metal,'yz');
  // The low iron eye marks the exit of the actual rope continuing to the seat.
  F.torus(g,'Floor rope exit',[0,.028,front(.028)+.001],.0035,.00095,F.metal);
  const cord=makeCord(T,'Cord from upper guide to shelf',F.fiber,cordRadius);
  g.add(cord);
  const guide=new T.Vector3(...anchor),localAttach=new T.Vector3(...attach),end=new T.Vector3();
  function setPress(open,slack=0) {
    pivot.rotation.x=crease+(P/2-crease)*T.MathUtils.clamp(open,0,1);
    end.copy(localAttach).applyQuaternion(pivot.quaternion).add(pivot.position);
    cord.setSpan(guide,end,.022*slack,.009*slack);
  }
  setPress(0);
  return {group:g,setPress};
}
