import {createInspection} from './inspection.js?v=25';
import * as T from '../bellows-lab/three/three.module.min.js';
import {GLTFLoader} from '../bellows-lab/three/GLTFLoader.js';
import {OrbitControls} from '../bellows-lab/three/OrbitControls.js';
import {RoomEnvironment} from '../bellows-lab/three/RoomEnvironment.js';

// Each window is one stage of the exploded drawing. Reversing the timeline
// reassembles the same joints along the same paths.
function stepWindow(name, furniture) {
  if (furniture !== 'armchair') {
    if (/top-board|crest|upper-rail|seat-panel$/.test(name)) return [0, .45];
    if (/splat|upper-apron|armrest|batten|spindle|upright|fine-rail/.test(name)) return [.15, .68];
    if (/leg$/.test(name)) return [.55, 1];
    return [.32, .88];
  }
  if (/crest|splat/.test(name)) return [0, .40];
  if (/armrest|spindle/.test(name)) return [.22, .60];
  if (/post$|leg$/.test(name)) return [.62, 1];
  // All rails and aprons on a given face withdraw together.
  return [.42, .88];
}

export async function mount(root,t,item) {
  const canvas=root.querySelector('canvas');
  const stage=root.querySelector('.ma-stage');
  const toggle=root.querySelector('.ma-toggle');
  const model=(await new GLTFLoader().loadAsync(item.url)).scene;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.98;
  const scene=new T.Scene();
  renderer.setClearColor(0x000000,0);
  const parts=[];
  model.traverse(node=>{
    if(node.isMesh){
      node.castShadow=true;node.receiveShadow=true;
    }
    if(Array.isArray(node.userData.explode)){
      const offset=new T.Vector3(...node.userData.explode);
      parts.push({node,origin:node.position.clone(),offset,step:item.id==='armchair' && node.userData.step || stepWindow(node.name,item.id)});
    }
  });
  if(!parts.length)throw new Error('Missing assembly movements');
  scene.add(model);
  const room=new RoomEnvironment();
  const pmrem=new T.PMREMGenerator(renderer);
  const environment=pmrem.fromScene(room,.04);
  scene.environment=environment.texture;
  room.dispose();pmrem.dispose();
  scene.add(new T.HemisphereLight(0xfffcf6,0xc3bcb0,.8));
  const key=new T.DirectionalLight(0xfff8ee,2.0);
  key.position.set(-1.6,6.6,2.5);key.castShadow=true;
  const restBox=new T.Box3().setFromObject(model);
  const extent=restBox.getSize(new T.Vector3()).length();
  key.position.multiplyScalar(extent);
  key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-extent*2,right:extent*2,top:extent*2,bottom:-extent*2,near:.01,far:extent*12});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=extent*.0007;
  key.shadow.bias=-.00012;
  scene.add(key);
  const floor=new T.Mesh(new T.PlaneGeometry(25*extent,25*extent),new T.ShadowMaterial({opacity:.075}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.005*extent,32*extent);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;controls.minZoom=.75;controls.maxZoom=3;
  controls.minPolarAngle=.16;controls.maxPolarAngle=Math.PI*.495;
  const baseDirection=new T.Vector3(.23,.55,2.0).normalize();
  const fixedFraming=item.id!=='armchair';
  const framingBounds=restBox.clone();
  const corners=[];
  for(const part of parts){
    const {node}=part;
    part.parentBasis=new T.Matrix3().setFromMatrix4(node.parent.matrixWorld);
    const endOffset=part.offset.clone().applyMatrix3(part.parentBasis);
    node.geometry.computeBoundingBox();
    const {min,max}=node.geometry.boundingBox;
    for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
      const origin=node.localToWorld(new T.Vector3(x,y,z));
      corners.push({origin,point:origin.clone(),part});
      if(fixedFraming){
        // One orthographic scale must fit every translated corner throughout its path.
        const end=origin.clone().add(endOffset);
        corners.push({point:end,end:true});
        framingBounds.expandByPoint(end);
      }
    }
  }
  const restCentre=restBox.getCenter(new T.Vector3());
  const wideCentre=framingBounds.getCenter(new T.Vector3());
  const centre=wideCentre.clone();
  // On narrow screens the first part of the timeline makes room for the
  // exploded drawing while the furniture is still fully assembled.
  const lead=.20;
  let timeline=-lead;
  function framingMix(){
    return fixedFraming && stage.clientWidth<=700 ? T.MathUtils.smoothstep(timeline,-lead,0) : 1;
  }
  const poseBounds=new T.Box3(),nextCentre=new T.Vector3(),shift=new T.Vector3();
  function frameAssembly(){
    poseBounds.makeEmpty();
    for(const {origin,point,part} of corners){
      shift.copy(part.node.position).sub(part.origin);
      point.copy(origin).add(shift.applyMatrix3(part.parentBasis));
      poseBounds.expandByPoint(point);
    }
    poseBounds.getCenter(nextCentre);
    shift.subVectors(nextCentre,centre);
    camera.position.add(shift);controls.target.add(shift);centre.copy(nextCentre);
    camera.updateMatrixWorld();fitViewport();
  }
  const projected=new T.Vector3();
  function fitViewport(){
    const mix=framingMix();
    if(fixedFraming){
      nextCentre.lerpVectors(restCentre,wideCentre,mix);
      shift.subVectors(nextCentre,centre);
      camera.position.add(shift);controls.target.add(shift);centre.copy(nextCentre);
    }
    camera.updateMatrixWorld();
    const aspect=stage.clientWidth/Math.max(1,stage.clientHeight);
    let restHalf=0,fullHalf=0;
    for(const {point,end} of corners){
      projected.copy(point).applyMatrix4(camera.matrixWorldInverse);
      const span=Math.max(Math.abs(projected.y),Math.abs(projected.x)/aspect);
      fullHalf=Math.max(fullHalf,span);
      if(!end)restHalf=Math.max(restHalf,span);
    }
    const half=T.MathUtils.lerp(restHalf,fullHalf,mix)*(stage.clientWidth<=700?1.045:1.08);
    camera.top=half;camera.bottom=-half;camera.left=-half*aspect;camera.right=half*aspect;
    camera.updateProjectionMatrix();
    draw();
  }

  floor.position.y=restBox.min.y-.002*extent;
  let p=0,target=-lead,from=0,since=0,duration=0,raf=0;
  let inView=false,spinEnabled=true,previousFrame=0,lastMix=-1,disposed=false;
  controls.autoRotateSpeed=.48;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function applyPose(position){
    for(const {node,origin,offset,step} of parts){
      const progress=T.MathUtils.smootherstep(position,step[0],step[1]);
      node.position.copy(origin).addScaledVector(offset,progress);
    }
  }
  const inspection=createInspection({root,t,parts,stage,camera,controls,floor,reduced,draw,applyPose,fitViewport,stopMotion(){duration=0;target=timeline;label();}});
  let framedPosition=0;
  function apply(){
    if(!inspection.active){
      applyPose(p);
      if(!fixedFraming && p!==framedPosition){frameAssembly();framedPosition=p;}
    }
    const mix=framingMix();
    if(fixedFraming && !inspection.active && mix!==lastMix)fitViewport();
    lastMix=mix;
    root.dataset.separation=String(Math.round(p*100));
  }
  function frame(now){
    raf=0;
    if(duration){
      const u=Math.min(1,(now-since)/duration);
      timeline=from+(target-from)*u;
      if(u===1){duration=0;timeline=target;}
      p=Math.max(0,timeline);
    }
    apply();
    const moving=inspection.update(now);
    const spin=spinEnabled && !reduced.matches && !document.hidden && inView && !inspection.active && !duration && timeline===-lead;
    if(spin){
      controls.autoRotate=true;
      controls.update(Math.min(.05,(now-(previousFrame||now))/1000));
      controls.autoRotate=false;
    }
    previousFrame=now;
    renderer.render(scene,camera);
    if(duration||moving||spin)draw();
  }
  function draw(){if(!disposed&&!raf)raf=requestAnimationFrame(frame);}
  function label(){
    toggle.textContent=target>0?t('Reassemble','合拢'):t('Explode','拆解');
  }
  function toggleAssembly(){
    inspection.leave();
    target=target>0?-lead:1;
    from=timeline;since=performance.now();
    duration=reduced.matches?0:Math.max(280,2200*Math.abs(target-from));
    if(!duration){timeline=target;p=Math.max(0,target);}
    label();draw();
  }
  toggle.addEventListener('click',toggleAssembly);
  function resetView(){
    inspection.leave();
    controls.target.copy(centre);
    camera.position.copy(centre).addScaledVector(baseDirection,extent*3.8);
    camera.zoom=1;controls.update();draw();
  }
  controls.addEventListener('start',()=>{spinEnabled=false;});
  canvas.addEventListener('keydown',e=>{
    if(e.code==='Space'){e.preventDefault();spinEnabled=!spinEnabled;draw();}
  });
  const visibility=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;previousFrame=0;draw();});
  visibility.observe(stage);
  reduced.addEventListener('change',draw);
  document.addEventListener('visibilitychange',draw);
  controls.addEventListener('change',()=>inspection.active?draw():fitViewport());
  const ray=new T.Raycaster(),pointer=new T.Vector2();
  let down=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||down){down=null;return;}
    down={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointermove',e=>{
    if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down=null;
  });
  canvas.addEventListener('pointercancel',()=>{down=null;});
  canvas.addEventListener('pointerup',e=>{
    if(!down||down.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){down=null;return;}
    down=null;
    const r=canvas.getBoundingClientRect();
    pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(parts.filter(part=>part.node.visible).map(part=>part.node),false)[0];
    if(hit){
      inspection.focus(hit.object);
      canvas.focus({preventScroll:true});
    }else if(inspection.active){
      inspection.leave();
      canvas.focus({preventScroll:true});
    }
  });
  function resize(){
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    if(inspection.active)inspection.resize();else fitViewport();
  }
  root.querySelector('.ma-still').hidden=true;
  canvas.hidden=false;toggle.disabled=false;
  root.querySelector('.ma-status').textContent='';
  resetView();resize();
  const observer=new ResizeObserver(resize);observer.observe(stage);
  return {dispose(){
    disposed=true;visibility.disconnect();reduced.removeEventListener('change',draw);
    document.removeEventListener('visibilitychange',draw);
    observer.disconnect();inspection.dispose();controls.dispose();cancelAnimationFrame(raf);
    const resources=new Set();
    scene.traverse(node=>{
      if(!node.isMesh)return;
      resources.add(node.geometry);
      for(const material of [node.material].flat()){
        resources.add(material);
        for(const value of Object.values(material))if(value?.isTexture)resources.add(value);
      }
    });
    for(const resource of resources)resource.dispose();
    key.shadow.dispose();environment.dispose();renderer.dispose();renderer.forceContextLoss();
  }};
}
