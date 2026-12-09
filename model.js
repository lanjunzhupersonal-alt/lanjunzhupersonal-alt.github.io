// A small WebGL renderer for the uncompressed glTF 2.0 mesh shipped with this page.
const vertex = `attribute vec3 pos, norm; attribute vec2 uv; uniform mat4 cam; varying vec3 n; varying vec2 u;
void main(){n=norm;u=uv;gl_Position=cam*vec4(pos,1.);}`;
const fragment = `precision mediump float; varying vec3 n; varying vec2 u; uniform vec4 base; uniform sampler2D tex; uniform float textured;
void main(){vec3 normal=normalize(n);float key=max(dot(normal,normalize(vec3(-.6,1.,.75))),0.);float fill=max(dot(normal,normalize(vec3(1.,.3,-.2))),0.);vec3 color=base.rgb*mix(vec3(1.),texture2D(tex,u).rgb,textured);gl_FragColor=vec4(color*(.69+.34*key+.13*fill),1.);}`;
const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)};
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function camera(yaw,pitch,distance,aspect){
 const eye=[Math.sin(yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance+.12,Math.cos(yaw)*Math.cos(pitch)*distance];
 const z=unit([eye[0],eye[1]-.12,eye[2]]),x=unit(cross([0,1,0],z)),y=cross(z,x);
 const v=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
 const f=1/Math.tan(.32),p=[f/aspect,0,0,0,0,f,0,0,0,0,-1.01,-1,0,0,-.201,0];
 return Float32Array.from({length:16},(_,i)=>{let t=0;for(let k=0;k<4;k++)t+=p[(i%4)+4*k]*v[k+4*(i>>2)];return t});
}
async function setup(root){
 const canvas=root.querySelector('canvas'), hint=root.querySelector('.model-hint');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl)throw Error('WebGL');
 const response=await fetch(root.dataset.model);if(!response.ok)throw Error('model');
 const raw=await response.arrayBuffer(), dv=new DataView(raw);
 if(dv.getUint32(0,true)!==0x46546c67)throw Error('format');
 const length=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,length))),start=28+length;
 function bytes(i){const v=g.bufferViews[i];return new Uint8Array(raw,start+(v.byteOffset||0),v.byteLength)}
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('shader');gl.attachShader(program,s);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');gl.useProgram(program);
 const uniforms={};for(const n of ['cam','tex','base','textured'])uniforms[n]=gl.getUniformLocation(program,n);
 const attrs=['pos','norm','uv'].map(n=>gl.getAttribLocation(program,n));
 const drawables=g.meshes.flatMap(m=>m.primitives.map(p=>({material:g.materials[p.material].pbrMetallicRoughness,count:g.accessors[p.attributes.POSITION].count,buffers:['POSITION','NORMAL','TEXCOORD_0'].map(key=>{const a=g.accessors[p.attributes[key]],b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,bytes(a.bufferView),gl.STATIC_DRAW);return b})})));
 const im=new Image(),url=URL.createObjectURL(new Blob([bytes(g.images[0].bufferView)],{type:g.images[0].mimeType}));
 try{im.src=url;await im.decode();const tx=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(uniforms.tex,0)}finally{URL.revokeObjectURL(url)}
 gl.enable(gl.DEPTH_TEST);
 let yaw=1.01,pitch=.51,distance=4.55,pointer=null,last=null,frame=0;
 function draw(){frame=0;const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio,2),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(uniforms.cam,false,camera(yaw,pitch,distance,w/h));
  for(const mesh of drawables){
   mesh.buffers.forEach((b,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(attrs[i]);gl.vertexAttribPointer(attrs[i],i===2?2:3,gl.FLOAT,false,0,0)});
   gl.uniform4fv(uniforms.base,mesh.material.baseColorFactor);gl.uniform1f(uniforms.textured,mesh.material.baseColorTexture?1:0);gl.drawArrays(gl.TRIANGLES,0,mesh.count)
  }
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(draw)};
 function change(action){if(action==='reset'){yaw=1.01;pitch=.51;distance=4.55}else if(action==='in')distance=Math.max(3.25,distance*.88);else if(action==='out')distance=Math.min(6.5,distance*1.13);else if(action==='left')yaw-=.26;else if(action==='right')yaw+=.26;queue()}
 canvas.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;last=[e.clientX,e.clientY];canvas.setPointerCapture(pointer);canvas.classList.add('dragging')});
 canvas.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;yaw-=(e.clientX-last[0])*.012;pitch=Math.max(-1.1,Math.min(1.25,pitch+(e.clientY-last[1])*.009));last=[e.clientX,e.clientY];queue()});
 canvas.addEventListener('lostpointercapture',()=>{pointer=null;canvas.classList.remove('dragging')});
 canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='ArrowUp'||e.key==='ArrowDown'){pitch=Math.max(-1.1,Math.min(1.25,pitch+(e.key==='ArrowUp'?.15:-.15)));queue()}else change(({ArrowLeft:'left',ArrowRight:'right','+':'in','-':'out',Home:'reset'})[e.key])}});
 root.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>change(b.dataset.view)));
 new ResizeObserver(queue).observe(canvas);root.classList.add('ready');hint.textContent=root.dataset.help;draw();
}
for(const root of document.querySelectorAll('[data-model]'))setup(root).catch(()=>{root.querySelector('.model-hint').textContent=root.dataset.fallback;root.classList.add('fallback')});
