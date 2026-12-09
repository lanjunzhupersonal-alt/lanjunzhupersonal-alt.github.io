import * as T from '../bellows-lab/three/three.module.min.js';

export function createInspection({root,t,parts,stage,camera,controls,floor,reduced,draw,applyPose,fitViewport,stopMotion}){
  const canvas=root.querySelector('canvas');
  const panel=root.querySelector('.ma-inspection');
  const title=panel.querySelector('strong');
  const materials=new Map(parts.map(({node})=>[node,node.material]));
  const ghost=new T.MeshStandardMaterial({color:0x829295,roughness:.86,transparent:true,opacity:.21,depthWrite:false,side:T.FrontSide});
  let selected=null,overview=null,flight=null;
  const bounds=new T.Box3();
  function partName(node){
    const words=node.name.replaceAll('-',' ');
    return t(node.userData.labelEn || words[0].toUpperCase()+words.slice(1),node.userData.labelZh);
  }
  const ordered=parts.map(part=>part.node).sort((a,b)=>partName(a).localeCompare(partName(b)));
  function setSpan(half){
    const aspect=stage.clientWidth/Math.max(1,stage.clientHeight);
    camera.top=half;camera.bottom=-half;camera.left=-half*aspect;camera.right=half*aspect;
    camera.updateProjectionMatrix();
  }
  function update(now){
    if(!flight)return false;
    const f=flight;
    const p=reduced.matches?1:Math.max(0,Math.min(1,(now-f.start)/500));
    const u=T.MathUtils.smootherstep(p,0,1);
    controls.target.lerpVectors(f.fromTarget,f.toTarget,u);
    camera.position.lerpVectors(f.fromEye,f.toEye,u);
    camera.lookAt(controls.target);
    setSpan(f.fromSpan*(f.toSpan/f.fromSpan)**u);
    if(p===1){flight=null;controls.update();}
    return p<1;
  }
  function focus(node){
    if(!node||node===selected)return;
    if(!selected){
      overview={eye:camera.position.clone(),target:controls.target.clone(),zoom:camera.zoom};
    }
    stopMotion();selected=node;
    applyPose(0);
    const neighbours=new Set(node.userData.contacts);
    for(const {node:piece} of parts){
      const active=piece===node;
      piece.visible=active||neighbours.has(piece.name);
      piece.material=active?materials.get(piece):ghost;
      piece.castShadow=active;
    }
    floor.visible=false;
    controls.maxPolarAngle=Math.PI-.05;
    const target=bounds.setFromObject(node).getCenter(new T.Vector3());
    const size=bounds.getSize(new T.Vector3());
    const side=Math.abs(target.x)>.12?Math.sign(target.x):1;
    const front=target.z<-.19?-1:1;
    const alongSide=/armrest|spindle|middle-post/.test(node.name);
    const direction=alongSide ? new T.Vector3(1.2*side,.42,.48*front) : new T.Vector3(.52*side,.38,front);
    direction.normalize();
    const toEye=target.clone().addScaledVector(direction,overview.eye.distanceTo(overview.target));
    const right=new T.Vector3().crossVectors(camera.up,direction).normalize();
    const up=new T.Vector3().crossVectors(direction,right).normalize();
    const width=Math.abs(right.x)*size.x+Math.abs(right.y)*size.y+Math.abs(right.z)*size.z;
    const height=Math.abs(up.x)*size.x+Math.abs(up.y)*size.y+Math.abs(up.z)*size.z;
    const aspect=stage.clientWidth/Math.max(1,stage.clientHeight);
    const fromSpan=camera.top/camera.zoom;
    flight={start:performance.now(),fromTarget:controls.target.clone(),fromEye:camera.position.clone(),
      fromSpan,toTarget:target,toEye,toSpan:Math.max(.065,height*.68,width*.68/aspect)};
    camera.zoom=1;setSpan(fromSpan);
    title.textContent=partName(node);panel.hidden=false;
    draw();
  }
  function leave(){
    if(!selected)return;
    selected=null;flight=null;
    for(const {node} of parts){node.visible=true;node.material=materials.get(node);node.castShadow=true;}
    controls.maxPolarAngle=Math.PI*.495;
    floor.visible=true;camera.position.copy(overview.eye);controls.target.copy(overview.target);
    camera.zoom=overview.zoom;camera.lookAt(controls.target);controls.update();
    panel.hidden=true;title.textContent='';
    fitViewport();draw();
  }
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Escape' && selected){e.preventDefault();leave();return;}
    if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const forward=e.key==='ArrowRight'||e.key==='ArrowDown';
    const index=selected?ordered.indexOf(selected):(forward?-1:0);
    focus(ordered[(index+(forward?1:-1)+ordered.length)%ordered.length]);
  });
  controls.addEventListener('start',()=>{if(flight){update(performance.now());flight=null;}});
  return {focus,leave,update,dispose(){leave();ghost.dispose();},get active(){return Boolean(selected);},resize(){setSpan(camera.top);draw();}};
}
