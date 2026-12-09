import * as T from '../bellows-lab/three/three.module.min.js';
import {GLTFLoader} from '../bellows-lab/three/GLTFLoader.js';
import {RoomEnvironment} from '../bellows-lab/three/RoomEnvironment.js';

function disposeModels(models) {
  const resources = new Set();
  for (const model of models) {
    model.traverse(node => {
      if (!node.isMesh) return;
      resources.add(node.geometry);
      for (const material of [node.material].flat()) {
        resources.add(material);
        for (const value of Object.values(material)) {
          if (value?.isTexture) resources.add(value);
        }
      }
    });
  }
  for (const resource of resources) resource.dispose();
}

export async function mountGallery(root, {items, onEnter, onSelect, activeIndex = 1, t}) {
  const stage = root.querySelector('.mf-viewport');
  const canvas = stage.querySelector('canvas.mf-overview');
  const buttons = [...root.querySelectorAll('.mf-tabs button[data-index]')];
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true});
  const loader = new GLTFLoader();
  const models = [];
  const pieces = [];
  const camera = new T.PerspectiveCamera(30, 1, .01, 100);
  const key = new T.DirectionalLight(0xfff8ef, 2);
  const abort = new AbortController();
  const {signal} = abort;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let environment, floor, observer, raf = 0;
  let visible = false, disposed = false;
  let selected = activeIndex;
  const step = 2 * Math.PI / items.length;
  let angle = activeIndex * step;
  let transition = null, entering = false, press = null;
  let frontScale = 1.55;
  let radius = 0, depth = 0, height = 0, width = 0;
  const clock = () => performance.now();
  const wrap = index => (index % items.length + items.length) % items.length;
  const round = value => Math.atan2(Math.sin(value), Math.cos(value));

  function nearestPiece() {
    let bestIndex = 0, bestDistance = Infinity;
    for (let i = 0; i < items.length; i++) {
      const distance = Math.abs(round(i * step - angle));
      if (distance < bestDistance) { bestIndex = i; bestDistance = distance; }
    }
    return bestIndex;
  }

  function mark(index) {
    selected = index;
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.index) === index));
    });
    canvas.setAttribute('aria-label', t(
      items[index].label + '. Use the arrow keys to choose furniture, Enter to explore.',
      items[index].label + '。按左右方向键选择家具，按回车进入。'
    ));
    onSelect?.(index);
  }

  const anchor = new T.Vector3();
  let captionIndex = -1;
  function placeCaption(i) {
    if (i !== captionIndex) {
      buttons.forEach((button, j) => { button.hidden = j !== i; });
      captionIndex = i;
    }
    const {box, group} = pieces[i];
    let bottom = 0;
    for (const x of [box.min.x, box.max.x]) {
      for (const z of [box.min.z, box.max.z]) {
        anchor.set(x, box.min.y, z).applyMatrix4(group.matrixWorld).project(camera);
        bottom = Math.max(bottom, (1-anchor.y)*stage.clientHeight/2);
      }
    }
    anchor.set(0,box.min.y,0).applyMatrix4(group.matrixWorld).project(camera);
    const button = buttons[i];
    const x = T.MathUtils.clamp((1+anchor.x)*stage.clientWidth/2-button.offsetWidth/2, 0, stage.clientWidth-button.offsetWidth);
    const y = Math.ceil(bottom+10);
    button.style.transform = `translate(${Math.round(x)}px,${y}px)`;
    stage.parentElement.style.paddingBottom = Math.max(0, y+button.offsetHeight-stage.clientHeight)+'px';
  }

  // Composite each piece from its actual orbit position. A rear silhouette can blur into
  // the empty space around it without washing over the crisp surface of a nearer piece.
  const layer = new T.WebGLRenderTarget(1,1);
  const optics = new T.ShaderMaterial({
    uniforms: { image:{value:layer.texture}, spread:{value:new T.Vector2()}, opacity:{value:1} },
    transparent:true, depthTest:false, depthWrite:false,
    vertexShader:`varying vec2 pos;
      void main(){ pos=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:`uniform sampler2D image; uniform vec2 spread; uniform float opacity;
      varying vec2 pos;
      void main(){
        vec4 total = texture2D(image,pos);
        for(int i=0;i<32;i++){
          float n=float(i)+0.5;
          vec2 disk=sqrt(n/32.)*vec2(cos(n*2.399963),sin(n*2.399963));
          total+=texture2D(image,pos+spread*disk);
        }
        if(total.a<0.005) discard;
        gl_FragColor=vec4(total.rgb/total.a,total.a*(opacity/33.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const screen = new T.Scene(), screenCamera = new T.Camera();
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),optics);
  quad.frustumCulled=false; screen.add(quad);

  function paint() {
    const front = nearestPiece();
    for (let i=0;i<pieces.length;i++) {
      const a = i*step-angle;
      const piece = pieces[i], z = Math.cos(a);
      piece.group.position.set(radius*Math.sin(a),0,radius*z);
      piece.group.rotation.y = -1.18*Math.sin(a);
      const focus = Math.pow(Math.max(0,z),3);
      piece.group.scale.setScalar(T.MathUtils.lerp(.94,frontScale,focus));
      piece.distance = (1-z)*.5;
      piece.rearFade = 1 - T.MathUtils.smoothstep(piece.distance, .78, .97);
      piece.group.visible=false;
    }
    renderer.setRenderTarget(null);renderer.clear();
    const ordered=[...pieces].sort((a,b)=>b.distance-a.distance);
    for (const piece of ordered) {
      if (piece.rearFade === 0) continue;
      piece.group.visible=true;
      if (piece.distance < .001) {
        renderer.clearDepth();renderer.render(scene, camera);
      } else {
        renderer.setRenderTarget(layer);renderer.clear();renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        const blur = Math.sqrt(piece.distance)*T.MathUtils.clamp(stage.clientWidth*.008,3.4,8.5);
        optics.uniforms.spread.value.set(blur/stage.clientWidth,blur/stage.clientHeight);
        optics.uniforms.opacity.value=(1-.74*Math.pow(piece.distance,.67))*piece.rearFade;
        renderer.render(screen,screenCamera);
      }
      piece.group.visible=false;
    }
    for (const piece of pieces) piece.group.visible=piece.rearFade>0;
    placeCaption(front);
  }

  function frame(now) {
    raf = 0;
    if (!visible) return;
    let enterDetail = false;
    if (transition) {
      const progress = Math.min(1, (now - transition.start) / transition.duration);
      const eased = T.MathUtils.smootherstep(progress, 0, 1);
      angle = T.MathUtils.lerp(transition.from, transition.to, eased);
      if (entering) {
        camera.zoom = 1 + eased * .34;
        camera.updateProjectionMatrix();
      }
      if (progress === 1) {
        transition = null;
        enterDetail = entering;
      }
    }
    paint();
    if (enterDetail) onEnter(selected);
    else if (transition) schedule();
  }

  function schedule() {
    if (visible && !raf) raf = requestAnimationFrame(frame);
  }

  function size() {
    if (!visible) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    frontScale = w < 620 ? 1.78 : 1.55;
    renderer.setSize(w, h, false);
    layer.setSize(w,h);
    camera.aspect = w / h;
    // One lens for the entire orbit. Objects change apparent size only through depth.
    const distance = camera.position.z;
    const furnitureRadius = Math.hypot(width,depth) / 2;
    const orbitEdge = radius + furnitureRadius;
    const nearDistance = distance - orbitEdge;
    const horizontalSlope = orbitEdge / Math.sqrt(distance*distance - orbitEdge*orbitEdge);
    const verticalSlope = Math.max(height*frontScale-camera.position.y,camera.position.y) / nearDistance;
    camera.fov = T.MathUtils.radToDeg(2*Math.atan(1.08*Math.max(verticalSlope,horizontalSlope/camera.aspect)));
    camera.updateProjectionMatrix();
    schedule();
  }

  function show(index = selected) {
    if (disposed) return;
    visible = true;
    entering = false;
    press = transition = null;
    angle = index * step;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    canvas.hidden = false;
    mark(index);
    size();
  }

  function hide() {
    visible = false;
    entering = false;
    press = transition = null;
    cancelAnimationFrame(raf);
    raf = 0;
    canvas.hidden = true;
  }

  function choose(index, activate) {
    if (!visible || entering || !items[index]) return;
    const to = angle + round(index * step - angle);
    if (index === selected && activate) {
      if (transition) return;
      entering = true;
      if (motion.matches) {
        onEnter(selected);
        return;
      }
      transition = {start: clock(), duration: 260, from: angle, to: angle};
    } else {
      mark(index);
      if (motion.matches) {
        angle = to;
        transition = null;
      } else {
        transition = {start: clock(), duration: Math.max(180,580*Math.min(1,Math.abs(to-angle)/step)), from: angle, to};
      }
    }
    schedule();
  }

  const pointer = new T.Vector2();
  const ray = new T.Raycaster();
  const inverse = new T.Matrix4();
  const localRay = new T.Ray();
  const hit = new T.Vector3();
  function atPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, camera);
    let best = -1, closest = Infinity;
    // Include the open spaces between rails and legs as part of each object's hit area.
    pieces.forEach(({group, box}, index) => {
      if (!group.visible) return;
      inverse.copy(group.matrixWorld).invert();
      localRay.copy(ray.ray).applyMatrix4(inverse);
      if (!localRay.intersectBox(box, hit)) return;
      hit.applyMatrix4(group.matrixWorld);
      const distance = hit.distanceToSquared(ray.ray.origin);
      if (distance < closest) { closest = distance; best = index; }
    });
    return best;
  }

  function keydown(event) {
    if (!visible || entering || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = {ArrowLeft: -1, ArrowRight: 1}[event.key];
    if (direction) {
      event.preventDefault();
      const index = wrap(selected + direction);
      choose(index, false);
      if (event.currentTarget !== canvas) canvas.focus({preventScroll:true});
    } else if (event.currentTarget === canvas && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      if (!event.repeat) choose(selected, true);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    hide();
    abort.abort();
    observer?.disconnect();
    disposeModels(models);
    floor?.geometry.dispose();
    floor?.material.dispose();
    key.shadow.dispose();
    environment?.dispose();
    layer.dispose(); optics.dispose(); quad.geometry.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  try {
    const results = await Promise.allSettled(items.map(item => loader.loadAsync(item.url)));
    for (const result of results) {
      if (result.status === 'fulfilled') models.push(result.value.scene);
    }
    const failed = results.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .98;
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;
    const room = new RoomEnvironment();
    const pmrem = new T.PMREMGenerator(renderer);
    try { environment = pmrem.fromScene(room, .06); }
    finally { pmrem.dispose(); room.dispose(); }
    scene.environment = environment.texture;

    for (const model of models) {
      model.traverse(node => {
        if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
      });
      const box = new T.Box3().setFromObject(model, true);
      if (box.isEmpty()) throw new Error('Empty furniture model');
      const center = box.getCenter(new T.Vector3());
      const origin = new T.Vector3(-center.x, -box.min.y, -center.z);
      model.position.add(origin);
      const group = new T.Group();
      group.add(model);
      scene.add(group);
      box.translate(origin);
      pieces.push({group, box});
      const extent = box.getSize(new T.Vector3());
      width = Math.max(width, extent.x);
      height = Math.max(height, extent.y);
      depth = Math.max(depth, extent.z);
    }
    if (!(height > 0 && width > 0)) throw new Error('Invalid furniture dimensions');
    radius = Math.max(width, depth) * (items.length > 3 ? 2.23 : 1.48);
    const span = Math.max(height, width, depth);
    camera.near = span * .01;
    camera.far = span * 28;
    camera.position.set(0, height * .70, radius * 4.10);
    camera.lookAt(0, camera.position.y, 0);
    camera.updateMatrixWorld();

    scene.add(new T.HemisphereLight(0xfffcf6, 0xb9b0a1, .85));
    key.position.set(-2.8 * span, 6 * span, 3.5 * span);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const spread = span * 3;
    Object.assign(key.shadow.camera, {
      left: -spread, right: spread, top: spread, bottom: -spread,
      near: span * .05, far: span * 14
    });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = span * .0008;
    key.shadow.bias = -.0001;
    scene.add(key);
    floor = new T.Mesh(new T.PlaneGeometry(25 * span, 25 * span),
      new T.ShadowMaterial({opacity: .115}));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -span * .001;
    floor.receiveShadow = true;
    scene.add(floor);

    buttons.forEach(button => {
      button.addEventListener('click', () => choose(+button.dataset.index, true), {signal});
      button.addEventListener('keydown', keydown, {signal});
    });
    canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('keydown', keydown, {signal});
    canvas.addEventListener('pointerdown', event => {
      if (!visible || entering || !event.isPrimary || event.button !== 0) return;
      press = {x: event.clientX, y: event.clientY, id: event.pointerId, angle, dragging: false};
      canvas.setPointerCapture(event.pointerId);
    }, {signal});
    canvas.addEventListener('pointerup', event => {
      if (!press || press.id !== event.pointerId) return;
      const drag = press;
      press = null;
      if (drag.dragging) {
        choose(nearestPiece(), false);
      } else if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<12) {
        const index = atPointer(event);
        if (index >= 0) choose(index, true);
      }
      canvas.style.cursor = 'grab';
    }, {signal});
    canvas.addEventListener('pointercancel', () => {
      if (press?.dragging) choose(nearestPiece(), false);
      press = null;
    }, {signal});
    canvas.addEventListener('pointermove', event => {
      if (press && event.pointerId===press.id) {
        const dx=event.clientX-press.x, dy=event.clientY-press.y;
        if (!press.dragging && Math.abs(dx)>6 && Math.abs(dx)>Math.abs(dy)) {
          press.dragging=true;press.angle=angle;transition=null;
        }
        if (press.dragging) {
          angle=press.angle-step*dx/(stage.clientWidth*.45);
          const nearest=nearestPiece();
          if(nearest!==selected) mark(nearest);
          canvas.style.cursor='grabbing';
          schedule();
        }
      } else if (!press && event.pointerType==='mouse') {
        canvas.style.cursor = atPointer(event)>=0 ? 'pointer' : 'grab';
      }
    }, {signal});
    canvas.addEventListener('webglcontextrestored', schedule, {signal});
    observer = new ResizeObserver(size);
    observer.observe(stage);
    show(activeIndex);
    paint();
    return {show, hide, dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}
