// A cord with fixed endpoints. Reuse the same short segments as its sag changes.
export function makeCord(T, name, material, radius, count=24) {
  const cord=new T.InstancedMesh(new T.CylinderGeometry(radius,radius,1,8),material,count);
  cord.name=name;
  cord.instanceMatrix.setUsage(T.DynamicDrawUsage);
  cord.frustumCulled=false;
  const up=new T.Vector3(0,1,0);
  const last=new T.Vector3(), point=new T.Vector3(), delta=new T.Vector3(), across=new T.Vector3();
  const segment=new T.Object3D();
  cord.setSpan=(start,end,drop=0,sideBow=0,minHeight=-Infinity)=>{
    across.set(end.z-start.z,0,start.x-end.x).normalize();
    last.copy(start);
    for(let i=1;i<=count;i++){
      const t=i/count, bow=4*t*(1-t);
      point.lerpVectors(start,end,t).addScaledVector(across,bow*sideBow);
      point.y=Math.max(minHeight,point.y-bow*drop);
      delta.subVectors(point,last);
      segment.scale.y=delta.length();
      segment.position.addVectors(last,point).multiplyScalar(.5);
      segment.quaternion.setFromUnitVectors(up,delta.normalize());
      segment.updateMatrix();
      cord.setMatrixAt(i-1,segment.matrix);
      last.copy(point);
    }
    cord.instanceMatrix.needsUpdate=true;
  };
  return cord;
}
