import {timberMaterial} from './wood.js';
// Dimensions and mechanism from the Motion Flow final drawings Chairline.ai and
// Chairline2.ai. Wood maps are sampled from the exhibition photograph IMG_4266.JPG.
export function createChair(THREE) {
  const root = new THREE.Group();
  root.name = 'Motion Flow pneumatic chair';
  const fixed = new THREE.Group();
  fixed.name = 'Fixed timber chassis';
  const upper = new THREE.Group();
  upper.name = 'Moving seat and backrest';
  upper.userData.pressTarget = true;
  root.add(fixed, upper);

  const material = (name, color, roughness, metalness = 0) =>
    Object.assign(new THREE.MeshStandardMaterial({ color, roughness, metalness }), { name });
  const ash=timberMaterial(THREE,'Oiled ash frame','wood/chair-front-rail.webp');
  const stileWood=timberMaterial(THREE,'Backrest stile','wood/chair-stile.webp');
  const backWood=timberMaterial(THREE,'Ash back slat','wood/chair-back.webp');
  const face=timberMaterial(THREE,'Solid ash seat','wood/chair-seat.webp');
  const stainless = material('Satin aluminium', 0xadb4b6, 0.31, 0.63);
  const polished = material('Polished piston steel', 0xdde4e6, 0.20, 0.68);
  const graphite = material('Gas spring barrel', 0x292c2d, 0.36, 0.4);
  const seal = material('Rod seal', 0x272828, 0.66);
  const nylon = material('Pneumatic fittings', 0xe6e1ce, 0.40, 0.05);
  const vinyl = material('Clear air tubing', 0xd9edee, 0.20, 0.05);
  vinyl.transparent = true;
  vinyl.opacity = 0.52;
  vinyl.depthWrite = false;

  const vec = (x,y,z) => new THREE.Vector3(x,y,z);
  function add(parent, name, geo, mat, x=0, y=0, z=0) {
    const part = new THREE.Mesh(geo, mat);
    part.name = name;
    part.position.set(x,y,z);
    part.castShadow = !mat.transparent;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }
  // Millimetre roundovers on the sawn board edges. The grain UV follows
  // the long axis of each rail, including the vertical corner blocks.
  function timber(name, w, h, d, parent, x, y, z, grainAxis, variation=0) {
    const dims = [w,h,d], half = dims.map(v => v*0.5);
    const radius = 0.00095;
    const geo = new THREE.BoxGeometry(w,h,d,4,4,4);
    const pos = geo.attributes.position, norm = geo.attributes.normal, uv=geo.attributes.uv;
    const p=[0,0,0], q=[0,0,0], n=[0,0,0];
    for (let i=0; i<pos.count; ++i) {
      const values = [pos.getX(i),pos.getY(i),pos.getZ(i)];
      const faceNormal = [norm.getX(i),norm.getY(i),norm.getZ(i)];
      // The two inner segment rings are concentrated around the edge so the
      // edge radius does not change the full dimensions or flatten the board.
      for(let k=0;k<3;k++) {
        const t=values[k]/half[k];
        p[k] = Math.abs(t)>0.1 && Math.abs(t)<0.99
          ? Math.sign(t)*(half[k]-radius)
          : values[k];
        q[k] = Math.max(-half[k]+radius,Math.min(half[k]-radius,p[k]));
        n[k] = p[k]-q[k];
      }
      const len = Math.hypot(...n);
      for(let k=0;k<3;k++) {n[k]/=len; p[k]=q[k]+n[k]*radius;}
      pos.setXYZ(i,...p);norm.setXYZ(i,...n);
      const perpendicular = faceNormal.findIndex(v=>Math.abs(v)>0.7);
      const across = [0,1,2].find(k=>k!==grainAxis && k!==perpendicular);
      const uAxis = perpendicular===grainAxis ? [0,1,2].find(k=>k!==grainAxis && k!==across) : grainAxis;
      uv.setXY(i,0.06+variation+p[uAxis]/0.438+half[uAxis]/0.438,
        0.11+variation*0.79+p[across]/0.095+half[across]/0.095);
    }
    return add(parent,name,geo,name==='Backrest slat'?backWood:name==='Backrest stile'?stileWood:ash,x,y,z);
  }
  function link(parent, name, a, b, radius, mat, sides=20) {
    const delta = b.clone().sub(a);
    const obj = add(parent,name,new THREE.CylinderGeometry(radius,radius,delta.length(),sides),mat);
    obj.position.copy(a).add(b).multiplyScalar(0.5);
    obj.quaternion.setFromUnitVectors(vec(0,1,0), delta.normalize());
    return obj;
  }
  function tube(parent, name, points, radius, mat) {
    const path = new THREE.CatmullRomCurve3(points.map(p=>vec(...p)));
    return add(parent,name,new THREE.TubeGeometry(path,32,radius,10,false),mat);
  }
  function cylinder(parent,name,x,z,y0,y1,radius,mat,sides=20) {
    return link(parent,name,vec(x,y0,z),vec(x,y1,z),radius,mat,sides);
  }

  const inch=0.0254;
  const seatHeight=19.9*inch, thickness=0.0127, travel=4.4*inch;
  const baseTop=12*inch, seatCorner=baseTop+travel, top=30.9*inch;
  const frontZ=0.1865, backZ=-0.1865;
  const rails = [[frontZ,0.2032], [backZ,0.1778]];
  const plungerParts=[];
  const apronBottom=seatHeight-thickness-.037;
  const plateHeight=.003;
  const anchor=apronBottom-plateHeight;
  for (const [endIndex,[z,postX]] of rails.entries()) {
    const direction=endIndex===0 ? 1 : -1;
    const postDepth=0.04445, postWidth=0.0508;
    const innerWidth=2*postX-postWidth;
    for(const side of [-1,1]) {
      const x=postX*side;
      const upperPostH=endIndex===0 ? seatHeight-thickness-seatCorner : top-seatCorner;
      timber('Base upright',postWidth,baseTop,postDepth,fixed,x,baseTop/2,z,1,0.31+side*0.14+endIndex*0.2);
      timber(endIndex===0?'Front corner beneath seat':'Backrest stile',postWidth,upperPostH,postDepth,
        upper,x,seatCorner+upperPostH*0.5,z,1,0.41+side*0.19+endIndex*0.19);
      // Each corner has a polished pull cylinder and a separate black gas
      // spring. Their bodies stay on the base and their rods enter axially.
      const cylZ=z-direction*.045;
      const railFraction=(cylZ-backZ)/(frontZ-backZ);
      const cylX=side*(.1778+railFraction*(.2032-.1778));
      const springX=x-side*.039, springZ=z;
      cylinder(fixed,'Pneumatic cylinder',cylX,cylZ,0.020,0.289,0.0146,stainless,32);
      cylinder(fixed,'Lower end cap',cylX,cylZ,0.016,0.025,0.0155,stainless,32);
      cylinder(fixed,'Upper end cap',cylX,cylZ,0.282,0.300,0.0156,stainless,32);
      cylinder(fixed,'Dark seal in crown',cylX,cylZ,0.2989,0.301,0.0071,seal);
      for(const cy of [0.022,0.295]) {
        const bracket=add(fixed,'Cylinder mounting ear',new THREE.BoxGeometry(0.029,0.0035,0.040),stainless,
          cylX,cy,cylZ+direction*0.0135);
        bracket.receiveShadow=true;
        for(const dx of [-0.009,0.009]) cylinder(fixed,'Bracket screw head',cylX+dx,cylZ+direction*0.029,cy+0.0015,cy+0.0031,0.0031,polished,8);
      }
      cylinder(fixed,'Gas return spring body',springX,springZ,0.035,0.285,0.0088,graphite);
      cylinder(fixed,'Gas spring upper ring',springX,springZ,0.2805,0.289,0.0092,graphite);
      cylinder(fixed,'Gas spring foot',springX,springZ,0.028,0.036,0.0066,polished);
      // The cylinder is directly below the side apron, the return spring below the end apron.
      // Both rods bear on a plate fastened flush to the timber's underside.
      const mounts=[
        [cylX,cylZ,.3005,.0038,polished,true],
        [springX,springZ,.287,.0035,graphite,false]
      ];
      for(const [px,pz,bottom,rad,mat,onSideRail] of mounts) {
        const rod=add(root,'Telescoping plunger',new THREE.CylinderGeometry(rad,rad,1,20),mat);
        rod.position.set(px,0,pz);plungerParts.push({rod,bottom,anchor});
        const plate=add(upper,'Rod mounting plate',new THREE.BoxGeometry(.017,plateHeight,.029),
          stainless,px,apronBottom-plateHeight/2,pz);
        plate.rotation.y=onSideRail ? side*Math.atan2(.0254,frontZ-backZ) : Math.PI/2;
        cylinder(upper,'Rod locknut',px,pz,anchor-.0058,anchor+.0004,rad*1.85,stainless,6);
        for(const offset of [-.0105,.0105]){
          const sx=px+Math.sin(plate.rotation.y)*offset, sz=pz+Math.cos(plate.rotation.y)*offset;
          cylinder(upper,'Mounting screw',sx,sz,anchor-.0008,apronBottom+.002,.0022,polished,10);
        }
      }
      const fitZ = cylZ-direction*0.021;
      link(fixed,'Pneumatic elbow',vec(cylX,0.272,cylZ),vec(cylX,0.272,fitZ),0.0054,nylon,12);
      const port=[cylX-side*0.002,0.272,fitZ];
      const manifold=[0,0.255,z*0.39];
      tube(fixed,'Air branch from cylinder',[port,[cylX-side*0.031,0.273,fitZ-direction*0.007],
        [cylX*0.49,0.264,z*0.54],manifold],0.0031,vinyl);
    }
    for(const y of [0.040,0.259]) {
      timber('Lower cross rail',innerWidth,0.037,0.022,fixed,0,y,z,0,0.09+endIndex*0.18+y);
    }
    timber('Seat end apron',innerWidth,0.037,0.021,upper,0,seatHeight-thickness-0.0185,z,0,0.38+endIndex*0.2);
  }
  for(const side of [-1,1]) {
    for(const y of [0.040,0.259]) {
      timber('Inboard chassis stretcher',0.032,0.035,frontZ-backZ-0.020,fixed,
        side*0.09,y,0,2,0.38+side*0.1+y);
    }
    const uprightOffset=0.2032-0.1778;
    const rail=timber('Seat side apron',0.021,0.037,Math.hypot(frontZ-backZ,uprightOffset)-0.038,upper,
      side*0.1905,seatHeight-thickness-0.0185,0,2,0.46+side*0.2);
    rail.rotation.y=side*Math.atan2(uprightOffset,frontZ-backZ);
  }
  timber('Backrest slat',0.4064,0.0889,0.01905,upper,0,top-0.04445,
    backZ+0.022225+0.009525,0,0);
  const seatShape = new THREE.Shape();
  const seatProfile=[
    [-0.23495,0.21336],[0.23495,0.21336],[0.23495,0.119],
    [0.2032,-0.165],[0.1524,-0.165],[0.1524,-0.206],
    [-0.1524,-0.206],[-0.1524,-0.165],[-0.2032,-0.165],[-0.23495,0.119],
  ];
  seatProfile.forEach(([x,z],i)=>{if(i===0)seatShape.moveTo(x,-z);else seatShape.lineTo(x,-z);});
  seatShape.closePath();
  const seatGeo=new THREE.ExtrudeGeometry(seatShape,{depth:thickness-0.0014,bevelEnabled:true,
    bevelThickness:0.0007,bevelSize:0.0007,bevelSegments:2,curveSegments:1});
  seatGeo.rotateX(-Math.PI/2);
  const seatPos=seatGeo.attributes.position, seatUV=seatGeo.attributes.uv;
  for(let i=0;i<seatPos.count;i++) seatUV.setXY(i,(seatPos.getX(i)+0.236)/0.472,(seatPos.getZ(i)+0.215)/0.43);
  const seat=add(upper,'seat-top',seatGeo,face,0,seatHeight-thickness+0.0007,0);
  seat.userData.pressTarget=true;

  // Transparent lines join below the stretcher. The external hose in the
  // exhibition is a separate, longer piece shared with the lamp.
  tube(fixed,'Central air manifold',[[0,0.255,-0.073],[0,0.247,-0.040],[0,0.247,0.026],[0,0.255,0.072]],0.0032,vinyl);
  link(fixed,'Nylon outlet tee',vec(0,0.262,0.068),vec(0,0.254,0.072),0.0052,nylon,12);
  const ropeOutlet=vec(-.198,.079,backZ+.028);
  link(fixed,'Lower guide shank',vec(ropeOutlet.x,ropeOutlet.y,backZ+.021),
    ropeOutlet,.0015,stainless);
  const seatEye=vec(-.182,apronBottom-.005,-.119);
  cylinder(upper,'Cord fixing in left seat rail',seatEye.x,seatEye.z,seatEye.y,apronBottom+.003,.003,stainless);
  const guide=add(fixed,'Lower cord guide',new THREE.TorusGeometry(.004,.001,8,18),stainless);
  guide.position.copy(ropeOutlet);
  const seatCord=add(root,'Cord from moving seat to lower guide',new THREE.CylinderGeometry(.0014,.0014,1,10),graphite);
  const movingEye=vec(0,0,0),cordDirection=vec(0,0,0),up=vec(0,1,0);

  // Static fasteners and fixed timbers can share draw calls. The seat target
  // and sliding rods remain separate for picking and press updates.
  function batch(parent) {
    const groups=new Map();
    for(const obj of parent.children.slice()) {
      if(!obj.isMesh || obj===seat)continue;
      if(!groups.has(obj.material))groups.set(obj.material,[]);
      groups.get(obj.material).push(obj);
    }
    for(const [mat,parts] of groups) {
      if(parts.length<2)continue;
      const positions=[], normals=[], uv=[];
      for(const part of parts) {
        part.updateMatrix();
        const g=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
        g.applyMatrix4(part.matrix);
        for(const v of g.attributes.position.array)positions.push(v);
        for(const v of g.attributes.normal.array)normals.push(v);
        for(const v of g.attributes.uv.array)uv.push(v);
        g.dispose();part.geometry.dispose();parent.remove(part);
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      add(parent,parent.name+' — '+mat.name,g,mat);
    }
  }
  batch(fixed);batch(upper);
  const clamp = p => Math.max(0,Math.min(1,Number.isFinite(p)?p:0));
  function setPress(value) {
    const displacement=travel*clamp(value);
    upper.position.y=-displacement;
    movingEye.copy(seatEye);movingEye.y-=displacement;
    cordDirection.subVectors(movingEye,ropeOutlet);
    seatCord.position.addVectors(movingEye,ropeOutlet).multiplyScalar(.5);
    seatCord.scale.y=cordDirection.length();
    seatCord.quaternion.setFromUnitVectors(up,cordDirection.normalize());
    for(const {rod,bottom,anchor} of plungerParts) {
      const length=Math.max(0.001,anchor-bottom-displacement);
      rod.position.y=bottom+length*0.5;rod.scale.y=length;
    }
  }
  function seatPoint(p=0) { return vec(0,seatHeight-travel*clamp(p),0.015); }
  setPress(0);
  return {group:root,setPress,seatPoint,hoseOutlet:vec(0,0.254,0.072),ropeOutlet};
}
