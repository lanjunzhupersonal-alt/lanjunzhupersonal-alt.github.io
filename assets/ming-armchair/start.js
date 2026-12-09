const root=document.querySelector('#armchair-lab');
const zh=document.documentElement.lang.startsWith('zh');
const t=(en,cn)=>zh?cn:en;
const browse=root.querySelector('.mf-browse');
const detail=root.querySelector('.mf-detail');
const template=root.querySelector('.mf-template');
const tabs=Array.from(browse.querySelectorAll('.mf-tabs button'));
const files={rose:'rose.glb',armchair:'chair.glb',table:'table.glb',official:'official.glb'};
const items=tabs.map(button=>({
  id:button.dataset.id,label:button.textContent,
  url:new URL('./'+files[button.dataset.id]+(button.dataset.id==='rose'?'?v=24':'?v=15'),import.meta.url).href,
  photo:button.dataset.photo,drawing:button.dataset.drawing
}));
let gallery,controller,mountId=0,activeIndex=1;
const photoTemplates=new Map([...root.querySelectorAll('template[data-photo-for]')].map(el=>[el.dataset.photoFor,el]));
function select(index){
  activeIndex=index;
  root.dataset.furniture=items[index].id;
}
function exit(){
  ++mountId;
  controller?.dispose();controller=null;
  detail.replaceChildren();detail.hidden=true;browse.hidden=false;
  root.dataset.view='collection';
  gallery?.show(activeIndex);
  if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:'start',behavior:'instant'});
  tabs[activeIndex].focus({preventScroll:true});
}
function detailFallback(host,item){
  const photo=host.querySelector('.ma-still');
  const status=host.querySelector('.ma-status');
  host.querySelector('canvas').hidden=true;
  host.querySelector('.ma-guide').hidden=true;
  host.querySelector('.ma-inspection').hidden=true;
  photo.src=item.photo;
  photo.alt=item.label;
  photo.hidden=false;
  status.textContent=t('3D is unavailable. Showing the project photograph.', '暂时无法显示模型，已展示成品照片。');
  const button=host.querySelector('.ma-toggle');
  if(!item.drawing){button.hidden=true;return;}
  button.disabled=false;
  button.textContent=t('Show exploded drawing','查看爆炸图');
  let drawing=false;
  button.onclick=()=>{
    drawing=!drawing;
    photo.src=drawing?item.drawing:item.photo;
    photo.alt=drawing?t('Exploded drawing','项目爆炸图'):item.label;
    photo.hidden=false;
    status.textContent='';
    button.textContent=drawing?t('Show photograph','查看成品照'):t('Show exploded drawing','查看爆炸图');
  };
}
async function enter(index){
  if(!detail.hidden)return;
  select(index);const current=++mountId,item=items[index];
  gallery?.hide();browse.hidden=true;detail.hidden=false;root.dataset.view='detail';
  const host=document.createElement('div');
  host.append(template.content.cloneNode(true));detail.replaceChildren(host);
  host.querySelector('h3').textContent=item.label;
  const captions={
    armchair:t('The original is huanghuali. Its six-sided seat is widest across the front and back. Fine, melon-like ribs follow the arms and their uprights. Wang Shixiang chose this chair to illustrate qingxin, or freshness.', '原件以黄花梨制成。六方椅盘前后两边较长，坐面宽舒。扶手与立柱起瓜棱，细细的脊线顺着木料延伸。王世襄以这把椅子说明「清新」一品。'),
    table:t('On the huanghuali original, each leg meets two long aprons and a small corner spandrel. A humpback stretcher rises just below each apron. Wang Shixiang admired the vigour of its lines.', '黄花梨原桌的每条腿都接两侧长牙条和一块角牙，牙条下的罗锅枨微微拱起。王世襄以其利落的棱线说明「劲挺」一品。'),
    official:t('The crest rail and both armrests project beyond their posts, giving the chair its four distinctive ends. The tall back splat sits between the slender uprights.', '搭脑两端和两侧扶手都伸出立柱，合为「四出头」。两根细长的后腿向上延伸，托住搭脑，中间留给一块高靠背板。'),
    rose:t('The low back sits close to the height of the arms. Slender posts and rails leave the sides open and give the chair its light profile.', '靠背低矮，与扶手高度相近。横枨和细立柱之间留出空隙，从侧面看，椅盘以上格外通透。')
  };
  host.querySelector('.mf-caption').textContent=captions[item.id];
  const sources={
    armchair:t('Model from our original Rhino assembly.', '模型取自项目原始 Rhino 装配。'),
    table:t('Model from our original SolidWorks assembly.', '模型取自项目原始 SolidWorks 装配。'),
    official:t('Reconstructed from studio photographs. The seat frame, back splat and footrest were adapted from a CAD reference in the project archive.','依据成品棚拍复原。椅盘、靠背板和脚踏枨参考了项目归档中的 CAD 模型。'),
    rose:t('Reconstructed from front, side and detail photographs. The model shows the visible connections.','依据成品正视、侧视和局部照片复原，模型展示照片中可辨认的构件连接。')
  };
  const note=host.querySelector('.mf-model-note');
  note.textContent=sources[item.id];
  if(item.id==='armchair')note.append(' ',host.querySelector('.mf-board-template').content.cloneNode(true));
  const back=host.querySelector('.mf-back');back.onclick=exit;host.querySelector('h3').focus({preventScroll:true});
  host.querySelector('.ma-status').textContent=t('Loading model…','正在载入模型…');
  try{
    const viewer=await import('./viewer.js?v=25');
    if(current!==mountId)return;
    const ready=await viewer.mount(host,t,item);
    if(current!==mountId){ready.dispose();return;}
    controller=ready;
  }catch{
    if(current!==mountId)return;
    detailFallback(host,item);
  }
  const photos=document.createElement('div');
  photos.className='mf-finished';
  photos.dataset.furniture=item.id;
  photos.append(photoTemplates.get(item.id).content.cloneNode(true));
  detail.append(photos);
}
async function load(){
  const status=browse.querySelector('.ma-status');
  status.replaceChildren();
  root.dataset.rendering='loading';
  status.textContent=t('Loading model…','正在载入模型…');
  root.dataset.view='collection';select(activeIndex);
  for(const tab of tabs)tab.onclick=null;
  try{
    const {mountGallery}=await import('./gallery.js?v=22');
    gallery=await mountGallery(root,{items,activeIndex,onEnter:enter,onSelect:select,t});
    root.dataset.rendering='3d';
    if(!detail.hidden)gallery.hide();
    status.textContent='';
  }catch{
    root.dataset.rendering='unavailable';
    for(const tab of tabs){
      tab.hidden=false;
      tab.onclick=()=>enter(Number(tab.dataset.index));
    }
    status.textContent=t('The 3D gallery could not be loaded. ','3D 展厅暂未载入。');
    const retry=document.createElement('button');retry.type='button';
    retry.textContent=t('Retry','重新载入');retry.onclick=load;status.append(retry);
  }
}
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();load();}
  },{rootMargin:'500px'});
  observer.observe(root);
}else load();
