// Colour-corrected grain from the exhibition photograph, sampled per timber face.
export function timberMaterial(T,name,file,roughness=.63) {
  const material=new T.MeshStandardMaterial({color:0xbea080,roughness});
  material.name=name;
  if(typeof document!=='undefined'){
    const map=new T.TextureLoader().load(new URL(file,import.meta.url).href);
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
    map.anisotropy=4;
    material.map=map;
    material.color.set(0xffffff);
  }
  return material;
}
