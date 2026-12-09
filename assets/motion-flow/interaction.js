import {createAirHose} from './hose.js';
import {makeCord} from './cord.js';
import * as THREE from '../bellows-lab/three/three.module.min.js';
import {OrbitControls} from '../bellows-lab/three/OrbitControls.js';
import {RoomEnvironment} from '../bellows-lab/three/RoomEnvironment.js';
import {createChair} from './chair.js';
import {createLamp, createCabinet} from './furniture.js';

export function mount(root) {
  const stage = root.querySelector('.mf-stage');
  const canvas = stage.querySelector('canvas');
  const marker = root.querySelector('.mf-point');
  const hold = root.querySelector('.mf-hold');
  const reset = root.querySelector('.mf-reset');
  const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .91;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.01,30);
  const control = new OrbitControls(camera,canvas);
  control.enablePan = false;
  control.minZoom = .8;
  control.maxZoom = 2.5;
  control.minPolarAngle = .30;
  control.maxPolarAngle = Math.PI * .49;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  scene.environment = pmrem.fromScene(studio,.035).texture;
  studio.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xfffcf4,0xc5c5be,.88));
  const sun = new THREE.DirectionalLight(0xfff9ed,1.8);
  sun.position.set(-1.8,5,2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-1.65,right:1.65,top:1.6,bottom:-1.6,near:.2,far:9});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .0014;
  sun.shadow.bias = -.0001;
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.ShadowMaterial({opacity:.09}));
  floor.rotation.x = -Math.PI/2;
  floor.position.y = -.001;
  floor.receiveShadow = true;
  scene.add(floor);

  const chair = createChair(THREE);
  const lamp=createLamp(THREE),cabinet=createCabinet(THREE);
  cabinet.group.position.x=-.62;
  cabinet.group.rotation.y=1.12;
  lamp.group.position.x=.65;
  lamp.group.rotation.y=-.18;
  scene.add(cabinet.group,chair.group,lamp.group);
  let active=false,seat=0,lampLift=0,shelfOpen=0,shelfSpeed=0;
  let downPointer = null, downKey = null, momentaryTimer = 0, ticket = 0, last = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false, demoDown = false, dwellTimer = 0;
  const rays = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const targetPoint = new THREE.Vector3();
  const seatMesh = chair.group.getObjectByName('seat-top');

  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  const cordStart=chair.group.localToWorld(chair.ropeOutlet.clone());
  const cordEnd=cabinet.group.localToWorld(new THREE.Vector3().fromArray(cabinet.group.userData.port));
  const cord=makeCord(THREE,'Lower traction cord',new THREE.MeshStandardMaterial({color:0x554434,roughness:.86}),.0022);
  scene.add(cord);
  scene.add(createAirHose(THREE,chair,lamp));

  function pose() {
    chair.setPress(seat);
    lamp.setPress(lampLift);
    const slack=Math.max(0,seat-shelfOpen);
    cabinet.setPress(shelfOpen,slack);
    cord.setSpan(cordStart,cordEnd,.065*seat+.045*slack,.048*seat+.024*slack,.0023);
    chair.group.updateMatrixWorld(true);
    targetPoint.copy(chair.seatPoint(seat));
    chair.group.localToWorld(targetPoint);
    targetPoint.project(camera);
    marker.style.left = ((targetPoint.x+1)*50)+'%';
    marker.style.top = ((1-targetPoint.y)*50)+'%';
    root.dataset.travel = Math.round(seat*100);
    root.dataset.lampLift = Math.round(lampLift*100);
    root.dataset.shelfOpen = Math.round(shelfOpen*100);
  }
  function frame(now) {
    ticket=0;
    const dt=Math.min((now-(last||now-16))/1000,.1);
    last=now;
    const goal=active || demoDown ? 1 : 0;
    const approach=(value,target,speed)=>THREE.MathUtils.damp(value,target,speed,dt);
    seat=approach(seat,goal,reduced.matches?55:4.9);
    if(Math.abs(seat-goal)<.001)seat=goal;
    const air=THREE.MathUtils.smoothstep(seat,.15,.96);
    lampLift=approach(lampLift,air,reduced.matches?45:1.95);
    if(Math.abs(lampLift-air)<.001)lampLift=air;
    if(!reduced.matches){
      // Gravity opens the flap. The line paid out by the seat limits its angle.
      // On release the returning seat reels it in and lifts the shelf.
      for(let left=dt;left>1e-8;){
        const step=Math.min(left,1/120);
        const angle=.0303+shelfOpen*(Math.PI/2-.0303);
        shelfSpeed+=(15*Math.sin(angle)-2.5*shelfSpeed)*step;
        shelfOpen+=shelfSpeed*step;
        if(shelfOpen>=seat){shelfOpen=seat;shelfSpeed=0;}
        left-=step;
      }
    }else{
      shelfOpen=seat;
    }
    pose();
    renderer.render(scene,camera);
    if(seat!==goal||lampLift!==air||shelfOpen!==seat)draw();
    else {
      last=0;
      if (!active && !reduced.matches && !dwellTimer) {
        dwellTimer=setTimeout(()=>{
          dwellTimer=0;
          demoDown=!demoDown;
          draw();
        }, demoDown ? 900 : 1100);
      }
    }
  }
  function draw(){
    if(inView && !document.hidden && !ticket)ticket=requestAnimationFrame(frame);
  }
  function stopDemo(){
    clearTimeout(dwellTimer);
    dwellTimer=0;
    demoDown=false;
  }
  function syncPlayback(){
    stopDemo();
    cancelAnimationFrame(ticket);
    ticket=0;
    last=0;
    if(!inView || document.hidden){
      if(active)release();
      return;
    }
    demoDown=!active && !reduced.matches;
    draw();
  }
  function resetCamera() {
    const aspect=stage.clientWidth/stage.clientHeight;
    const height=Math.max(1.19,2.05/aspect);
    camera.left=-height*aspect/2;camera.right=-camera.left;
    camera.top=height/2;camera.bottom=-height/2;
    camera.zoom=1;camera.updateProjectionMatrix();
    control.target.set(.10,.45,0);
    camera.position.copy(control.target).add(v(.59,.87,3.15));
    control.update();camera.updateMatrixWorld();pose();draw();
  }
  function release() {
    active=false;downPointer=null;downKey=null;
    clearTimeout(momentaryTimer);
    root.dataset.held='false';
    control.enabled=true;
    draw();
  }
  function press() {
    stopDemo();
    active=true;
    root.dataset.held='true';
    control.enabled=false;
    draw();
  }
  function onSeat(e) {
    const rect=canvas.getBoundingClientRect();
    mouse.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    rays.setFromCamera(mouse,camera);
    const hit=rays.intersectObject(chair.group,true)[0];
    if(!hit)return false;
    if(seatMesh && (hit.object===seatMesh||seatMesh.getObjectById(hit.object.id)))return true;
    const p=chair.group.worldToLocal(hit.point.clone());
    return Math.abs(p.x)<.22 && Math.abs(p.z)<.21 && Math.abs(p.y-chair.seatPoint(seat).y)<.028;
  }
  function bindPointer(el, useRay=false) {
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary||active||(useRay&&!onSeat(e)))return;
      e.preventDefault();e.stopImmediatePropagation();
      el.setPointerCapture(e.pointerId);downPointer=e.pointerId;press();
    },{capture:true});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{
      if(e.pointerId===downPointer)release();
    });
    el.addEventListener('contextmenu',e=>e.preventDefault());
  }
  bindPointer(canvas,true);
  for(const el of [marker,hold]){
    bindPointer(el);
    el.addEventListener('keydown',e=>{
      if(e.key!==' '&&e.key!=='Enter')return;
      e.preventDefault();
      if(!active){downKey=e.key;press();}
    });
    el.addEventListener('keyup',e=>{if(e.key===downKey){e.preventDefault();release();}});
    el.addEventListener('blur',()=>{if(downKey)release();});
    el.addEventListener('click',e=>{
      if(e.detail!==0||active)return;
      press();momentaryTimer=setTimeout(release,2200);
    });
  }
  window.addEventListener('blur',()=>{if(active)release();});
  document.addEventListener('visibilitychange',syncPlayback);
  reduced.addEventListener('change',syncPlayback);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      syncPlayback();
    }).observe(stage);
  }else{
    inView=true;
    syncPlayback();
  }
  hold.disabled=false;reset.disabled=false;
  reset.addEventListener('click',resetCamera);
  control.addEventListener('change',draw);
  new ResizeObserver(()=>{
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    resetCamera();
  }).observe(stage);
  // Late-decoding photo textures should update an otherwise stationary scene.
  THREE.DefaultLoadingManager.onLoad=draw;
  canvas.hidden=false;marker.hidden=false;
  root.querySelector('.mf-status').textContent='';
  resetCamera();
}
