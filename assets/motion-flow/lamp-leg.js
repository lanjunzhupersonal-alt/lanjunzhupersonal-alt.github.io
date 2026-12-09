// Tableline.3dm, raised right support in the side elevation. Work in inches
// around the centre of the rounded heel, then convert the finished mesh to metres.
const IN=.0254;
const heelX=1.5, heelY=.75, heelRadius=1.5, headX=.375, headY=11;
export const slotWidth=1.5*IN;

export function makeLampLeg(T,wood,metal,side) {
  const group=new T.Group();
  group.name=side<0?'Left hinged support':'Right hinged support';
  const halfDepth=(slotWidth-.00024)/(2*IN);
  const bore=.0061/IN;
  const slices=[-halfDepth];
  for(let i=0;i<=20;i++)slices.push(bore*Math.sin(-Math.PI/2+i*Math.PI/20));
  slices.push(halfDepth);
  const positions=[],uvs=[];
  function triangle(a,b,c){
    for(const v of [a,b,c]){
      positions.push((v.x-heelX)*IN,(v.y-heelY)*IN,v.z*IN);
      uvs.push(.03+.92*(v.y+.75)/12.125,.5+.28*(v.x-.75)+.29*v.z);
    }
  }
  function profile(z){
    // A half round in the mating face gives the steel rod room between the two legs.
    const inner=Math.sqrt(Math.max(0,bore*bore-z*z));
    const ring=[];
    const at=(x,y)=>ring.push(new T.Vector3(x,y,z));
    const headRadius=.375;
    const headEnd=Math.acos((inner-headX)/headRadius);
    at(inner,headY+headRadius*Math.sin(headEnd));
    const from=2*Math.PI-Math.acos((inner-heelX)/heelRadius);
    for(let j=0;j<=32;j++){
      const a=from+(1.5*Math.PI-from)*j/32;
      at(heelX+heelRadius*Math.cos(a),heelY+heelRadius*Math.sin(a));
    }
    at(heelX,.80);
    at(.75,1.75);
    for(let j=0;j<24;j++){
      const a=headEnd*j/24;
      at(headX+headRadius*Math.cos(a),headY+headRadius*Math.sin(a));
    }
    return ring;
  }
  const rings=slices.map(profile);
  for(let k=1;k<rings.length;k++){
    const a=rings[k-1],b=rings[k];
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      triangle(a[i],a[j],b[j]);
      triangle(a[i],b[j],b[i]);
    }
  }
  for(const ring of [rings[0],rings[rings.length-1]]){
    const contour=ring.map(v=>new T.Vector2(v.x,v.y));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[])){
      if(ring===rings[0])triangle(ring[c],ring[b],ring[a]);
      else triangle(ring[a],ring[b],ring[c]);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geo.computeVertexNormals();
  const leg=new T.Mesh(geo,wood);
  leg.scale.x=side;
  leg.name='Maple support with integral raised heel';
  leg.castShadow=leg.receiveShadow=true;
  group.add(leg);
  const pin=new T.Mesh(new T.CylinderGeometry(.0028,.0028,2*halfDepth*IN+.00008,18),metal);
  pin.rotation.x=Math.PI/2;
  pin.position.set(side*(headX-heelX)*IN,(headY-heelY)*IN,0);
  group.add(pin);
  return group;
}

export function poseLampLegs(legs,angle,tabletop){
  const sin=Math.sin(angle),cos=Math.cos(angle);
  // The heel rolls in the channel. The top end follows the lamp carriage vertically.
  const x=headX-(headX-heelX)*cos+(headY-heelY)*sin;
  for(const [i,leg] of legs.entries()){
    const side=i===0?-1:1;
    leg.rotation.z=side*angle;
    leg.position.set(side*x*IN,tabletop+heelY*IN,0);
  }
  return tabletop+(heelY+(headX-heelX)*sin+(headY-heelY)*cos)*IN;
}
