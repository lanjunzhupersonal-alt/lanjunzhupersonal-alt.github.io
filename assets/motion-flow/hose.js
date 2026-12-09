// Shape the free length outside the chair frame and the front edge of the lamp plinth.
export function createAirHose(T,chair,lamp) {
  const chairPoint=(x,y,z)=>chair.group.localToWorld(new T.Vector3(x,y,z));
  const lampPoint=(x,y,z)=>lamp.group.localToWorld(new T.Vector3(x,y,z));
  const path=new T.CurvePath();
  let last=chair.group.localToWorld(chair.hoseOutlet.clone());
  function bend(a,b,end){
    path.add(new T.CubicBezierCurve3(last,a,b,end));
    last=end;
  }
  // Pass above the lower cross rail before dropping to the floor.
  bend(chairPoint(.001,.226,.090),chairPoint(.016,.137,.186),chairPoint(.032,.101,.220));
  bend(chairPoint(.050,.062,.244),chairPoint(.074,.0048,.260),chairPoint(.146,.0048,.260));
  bend(chairPoint(.244,.0048,.260),lampPoint(-.202,.0048,.147),lampPoint(-.145,.0048,.118));
  // Rise in front of the foot, then bow out to the left of the upright as in the photograph.
  bend(lampPoint(-.119,.0048,.104),lampPoint(-.092,.029,.103),lampPoint(-.082,.065,.094));
  bend(lampPoint(-.055,.162,.070),lampPoint(-.111,.318,.059),lampPoint(-.101,.372,.052));
  const end=lamp.group.localToWorld(new T.Vector3(...lamp.group.userData.port));
  bend(lampPoint(-.093,.410,.047),lampPoint(-.068,.4226,.046),end);
  const material=new T.MeshPhysicalMaterial({
    color:0xc9c4ae,roughness:.24,metalness:0,transparent:true,opacity:.72,
    clearcoat:.75,clearcoatRoughness:.18,depthWrite:false
  });
  const hose=new T.Mesh(new T.TubeGeometry(path,112,.0035,10,false),material);
  hose.name='Clear air hose';
  return hose;
}
