import * as THREE from './three/three.module.min.js';
import { GLTFLoader } from './three/GLTFLoader.js';
import { OrbitControls } from './three/OrbitControls.js';
import { RoomEnvironment } from './three/RoomEnvironment.js';

const asset = name => new URL(name, import.meta.url).href;
const clamp = THREE.MathUtils.clamp;
const zh = document.documentElement.lang.startsWith('zh');
const t = (en, cn) => zh ? cn : en;
const models = {
  box: {file:'box.glb', audio:'box-pull.mp3', returnAudio:'box-push.mp3', initial:0.42, direction:[-0.72,0.37,0.94],
    label:t('Handle travel','手柄行程'), hint:t('Drag the handle left or right. Drag empty space to rotate.','左右拖动手柄，拖动空白处旋转视角。'),
    alt:t('Finished wooden box bellows','箱式木风箱成品')},
  hand: {file:'hand.glb', audio:'hand-fire.mp3', initial:0.55, direction:[-0.28,0.25,0.40],
    label:t('Opening angle','开合幅度'), hint:t('Drag the handles up or down. Drag empty space to rotate.','上下拖动木柄，拖动空白处旋转视角。'),
    alt:t('Finished hinged bellows','手持风箱成品')}
};

class FireSound {
  constructor() {
    this.enabled = true;
    this.lastMotion = -Infinity;
    this.buffers = new Map();
    this.rawAudio = new Map();
  }
  preload(file) {
    if(!this.rawAudio.has(file)) {
      this.rawAudio.set(file,fetch(asset(file)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
    }
  }
  select(file) {
    this.fade(true);
    if (this.source) {
      const old=this.source, envelope=this.envelope, now=this.ctx.currentTime;
      envelope.gain.setTargetAtTime(0,now,0.008);
      old.stop(now+0.045);
      old.onended=()=>{old.disconnect();envelope.disconnect();};
      this.source=null;
    }
    this.offset=0; this.file=file; this.buffer=null;
    this.preload(file);
    if(this.ctx)this.prepare();
  }
  prepare() {
    const file=this.file;
    if(!this.buffers.has(file)){
      const promise=this.rawAudio.get(file).then(data=>{
        if(!data)throw Error('audio');
        return this.ctx.decodeAudioData(data.slice(0));
      });
      this.buffers.set(file,promise);
    }
    this.buffers.get(file).then(buffer=>{
      if(this.file!==file)return;
      this.buffer=buffer;
      if(performance.now()-this.lastMotion<250)this.play();
    }).catch(()=>this.buffers.delete(file));
  }
  unlock() {
    if (!this.enabled) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!this.ctx) {
      this.ctx = new Context();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0;
      this.gain.connect(this.ctx.destination);
    }
    if(!this.buffer)this.prepare();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  play() {
    if (!this.enabled || !this.buffer || this.source) return;
    this.source = this.ctx.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.loop = true;
    this.envelope=this.ctx.createGain();
    this.source.connect(this.envelope);this.envelope.connect(this.gain);
    this.source.start(0, (this.offset || 0) % this.buffer.duration);
    this.started = this.ctx.currentTime;
  }
  motion(level) {
    if (!this.enabled || !this.ctx) return;
    this.lastMotion = performance.now();
    this.play();
    const now = this.ctx.currentTime;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setTargetAtTime(level, now, 0.035);
    clearTimeout(this.releaseTimer);
    this.releaseTimer = setTimeout(() => this.fade(), 180);
  }
  fade(immediate = false) {
    this.lastMotion = -Infinity;
    clearTimeout(this.releaseTimer);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setTargetAtTime(0, now, immediate ? 0.008 : 0.09);
    const source = this.source;
    this.releaseTimer = setTimeout(() => {
      if (!source || source !== this.source) return;
      this.offset = (this.offset || 0) + this.ctx.currentTime - this.started;
      source.stop(); source.disconnect(); this.envelope.disconnect(); this.source = null;
    }, immediate ? 35 : 450);
  }
}

export async function init(root) {
  const get = selector => root.querySelector(selector);
  const stage = get('.bl-stage'), canvas = get('canvas');
  const status = get('.bl-message'), hint = get('.bl-hint'), slider = get('input');
  const orbitButton = get('.bl-orbit'), soundButton = get('.bl-sound');
  const tabs = [...root.querySelectorAll('[data-object]')];
  function markSelected(key) {
    for (const tab of tabs) {
      const selected = tab.dataset.object === key;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) stage.setAttribute('aria-labelledby', tab.id);
    }
  }
  get('.bl-pick').addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const target = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    tabs[target].focus();
    if (target !== index) tabs[target].click();
  });
  function sourceNote(key) {
    const hand=key==='hand';
    get('.bl-source span').textContent=hand?t('Fire recording from the project archive.','火声取自项目原始录音。'):t('Sound from the filmed box bellows.','声音取自箱式风箱的实物演示。');
    get('.bl-source a').href=hand?'https://youtu.be/Ur6XgsjeoEg':'https://youtu.be/9Us0TJqVXks';
  }
  const sound = new FireSound();
  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'low-power'}); }
  catch {
    const fallback = key => {
      sourceNote(key);
      markSelected(key);
      stage.setAttribute('aria-busy','false');
      status.textContent = t('3D is unavailable on this device. The original demonstrations are below.','当前设备无法显示 3D。可在下方观看原始操作影片。');
      hint.textContent = '';
    };
    tabs.forEach(tab => tab.onclick = () => fallback(tab.dataset.object)); fallback('box'); return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ffffff');
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  room.dispose(); pmrem.dispose();
  const sky = new THREE.HemisphereLight(0xfff8ed,0xc4c2bb,0.9);
  const keyLight = new THREE.DirectionalLight(0xfff3df,1.65);
  keyLight.castShadow = true; keyLight.shadow.mapSize.set(1024,1024);
  const fill = new THREE.DirectionalLight(0xe4ebff,0.65);
  scene.add(sky,keyLight,keyLight.target,fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.ShadowMaterial({opacity:0.12}));
  floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);
  const camera = new THREE.PerspectiveCamera(32,1,0.001,16);
  const orbit = new OrbitControls(camera,canvas);
  orbit.enabled = true; orbit.enablePan = false; orbit.enableDamping = false;
  orbit.minPolarAngle = 0.15; orbit.maxPolarAngle = Math.PI*0.495;
  const draw = () => renderer.render(scene,camera);
  orbit.addEventListener('change',draw);
  const loader = new GLTFLoader(), library = new Map();
  let current, active = 'box', value = 0, generation = 0, orbiting = false;
  let drag = null, animation = 0, previousInput = 0, unavailable = false;

  function frame() {
    const w=stage.clientWidth, h=stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false); camera.aspect=w/h;
    if (!current) {camera.updateProjectionMatrix();return;}
    const {bounds,radius} = current, center=bounds.getCenter(new THREE.Vector3());
    const v = new THREE.Vector3(...models[active].direction).normalize();
    camera.position.copy(center).add(v); camera.lookAt(center); camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    let distance = 0;
    for (const x of [bounds.min.x,bounds.max.x]) for (const y of [bounds.min.y,bounds.max.y]) for (const z of [bounds.min.z,bounds.max.z]) {
      const offset = new THREE.Vector3(x,y,z).sub(center);
      distance = Math.max(distance, offset.dot(v)+1.12*Math.max(Math.abs(offset.dot(right))/(tan*camera.aspect),Math.abs(offset.dot(up))/tan));
    }
    camera.near = radius/80; camera.far = radius*40; camera.updateProjectionMatrix();
    distance *= active==='hand' ? 0.90 : 0.94;
    camera.position.copy(center).addScaledVector(v,distance);
    orbit.target.copy(center); orbit.minDistance=radius*1.3; orbit.maxDistance=distance*2.4; orbit.update();
    floor.position.y=bounds.min.y-radius*0.01;
    keyLight.position.copy(center).addScaledVector(new THREE.Vector3(-2,3,1.7),radius);
    keyLight.target.position.copy(center); keyLight.target.updateMatrixWorld();
    const sc=keyLight.shadow.camera;
    Object.assign(sc,{left:-radius*1.5,right:radius*1.5,top:radius*1.5,bottom:-radius*1.5,near:radius*0.4,far:radius*7});
    sc.updateProjectionMatrix(); keyLight.shadow.normalBias=radius*0.003;
    fill.position.copy(center).addScaledVector(new THREE.Vector3(2,1,-1),radius); draw();
  }
  new ResizeObserver(frame).observe(stage);

  function pose(record,p) {
    if (record.slide) record.slide.position.x = record.rest - 0.15*p;
    if (record.action) { record.action.time=p*record.clip.duration;record.mixer.update(0); }
    record.object.updateMatrixWorld(true);
  }
  function load(key) {
    if (!library.has(key)) library.set(key,loader.loadAsync(asset(models[key].file)).then(gltf => {
      const rec={object:gltf.scene};
      rec.object.traverse(obj=>{if(obj.isMesh){obj.castShadow=true;obj.receiveShadow=true;}});
      if (key==='box') {
        rec.slide=rec.object.getObjectByName('Slide');
        if(!rec.slide) throw Error('Missing sliding assembly');
        rec.rest=rec.slide.position.x;
      } else {
        rec.clip=THREE.AnimationClip.findByName(gltf.animations,'Open') || gltf.animations[0];
        if (!rec.clip) throw Error('Missing opening motion');
        rec.mixer=new THREE.AnimationMixer(rec.object);
        rec.action=rec.mixer.clipAction(rec.clip);rec.action.play();rec.action.paused=true;
      }
      rec.bounds = new THREE.Box3();
      for(const p of [0,0.5,1]) {pose(rec,p);rec.bounds.union(new THREE.Box3().setFromObject(rec.object,true));}
      rec.radius=rec.bounds.getBoundingSphere(new THREE.Sphere()).radius;
      return rec;
    }).catch(e=>{library.delete(key);throw e;}));
    return library.get(key);
  }
  function mode(on) {
    orbiting=on;orbit.enabled=true;root.dataset.orbiting=String(on);
    orbitButton.setAttribute('aria-pressed',String(on));
    hint.textContent=on?t('Drag to rotate. Use the slider to operate the handles.','拖动旋转视角，用下方滑块操作手柄。'):models[active].hint;
  }
  function setValue(next,audible) {
    if(!current)return;
    next=clamp(next,0,1);
    const previous=value;
    value=next;pose(current,value);slider.value=Math.round(value*100);
    slider.setAttribute('aria-valuetext',Math.round(value*100)+'%');draw();
    if(audible && Math.abs(value-previous)>0.0001){
      const file=next<previous && models[active].returnAudio ? models[active].returnAudio : models[active].audio;
      if (sound.file!==file)sound.select(file);
      const now=performance.now(), speed=Math.abs(value-previous)/Math.max(0.015,Math.min(0.1,(now-previousInput)/1000));
      sound.motion(clamp(0.18+0.48*speed,0.15,0.9));previousInput=now;
    }
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false, automatic = true, phase = 0, lastFrame = null;
  function pauseLoop() {
    cancelAnimationFrame(animation);
    animation = 0;
    lastFrame = null;
    sound.fade(true);
  }
  function updateLoop() {
    if (!current || unavailable || !automatic || !inView || document.hidden || reducedMotion.matches) {
      pauseLoop();
      return;
    }
    if (animation) return;
    function tick(now) {
      if (lastFrame !== null) phase += (now - lastFrame) * 2 * Math.PI / 4400;
      lastFrame = now;
      setValue((1 - Math.cos(phase)) / 2, Boolean(sound.ctx));
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }
  function takeControl() {
    automatic = false;
    pauseLoop();
    sound.unlock();
  }
  async function select(key) {
    const token=++generation; active=key;root.dataset.objectCurrent=key;sourceNote(key);
    pauseLoop();automatic=true;drag=null;sound.select(models[key].audio);
    if(models[key].returnAudio)sound.preload(models[key].returnAudio);
    if(current)scene.remove(current.object);
    current=null;
    markSelected(key);
    mode(false);slider.disabled=orbitButton.disabled=soundButton.disabled=true;
    get('.bl-label').textContent=models[key].label;
    canvas.hidden=true;
    status.textContent=t('Loading model…','正在载入模型…');stage.setAttribute('aria-busy','true');
    try {
      const rec=await load(key);
      if (token!==generation || unavailable)return;
      current=rec;scene.add(rec.object);canvas.hidden=false;
      setValue(models[key].initial,false);frame();
      phase = Math.acos(1 - 2 * value);
      updateLoop();
      slider.disabled=orbitButton.disabled=soundButton.disabled=false;status.textContent='';
    }catch {
      if(token===generation)status.textContent=t('Model unavailable. Select the object again to retry.','模型未能载入，可再次选择风箱重试。');
    }finally {if(token===generation)stage.setAttribute('aria-busy','false');}
  }
  tabs.forEach(tab=>tab.addEventListener('click',()=>{select(tab.dataset.object);sound.unlock();}));
  orbitButton.onclick=()=>{mode(!orbiting);};
  soundButton.onclick=()=>{
    sound.enabled=!sound.enabled;
    if(sound.enabled)sound.unlock();else sound.fade(true);
    soundButton.textContent=sound.enabled?t('Sound on','声音已开'):t('Sound off','声音已关');
    soundButton.setAttribute('aria-pressed',String(sound.enabled));
  };
  slider.onpointerdown=slider.onkeydown=takeControl;
  slider.oninput=()=>{takeControl();setValue(Number(slider.value)/100,true);};
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
  canvas.addEventListener('pointerdown',e=>{
    if(!current || orbiting || drag || !e.isPrimary || e.button!==0)return;
    const rect=canvas.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(pointer,camera);
    if(!ray.intersectObject(current.object,true).length)return;
    orbit.enabled=false;
    takeControl();drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:value};
    canvas.setPointerCapture(e.pointerId);
  },{capture:true});
  canvas.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const delta=active==='box'?(drag.x-e.clientX)/Math.min(245,stage.clientWidth*0.55):(drag.y-e.clientY)/Math.min(170,stage.clientHeight*0.48);
    setValue(drag.start+delta,true);
  });
  function endDrag(){drag=null;orbit.enabled=true;}
  canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag);
  document.addEventListener('visibilitychange', updateLoop);
  reducedMotion.addEventListener('change', updateLoop);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) drag = null;
    updateLoop();
  }).observe(stage);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();unavailable=true;pauseLoop();canvas.hidden=true;
    slider.disabled=orbitButton.disabled=soundButton.disabled=true;
    status.textContent=t('3D view paused. Reload this page to try again.','3D 视图已暂停，刷新页面可重新载入。');
  });
  await select('box');
}
