// 同一个躯干源文件可用于两格，每次只保留这一格的网格及原骨架。
// 骑士内衬的皮带和扣环是独立的连通片。按原始位置跨过 UV 接缝，避免按高度切断衣服。
function selectKnightCloth(primitive, belt) {
  const pos = primitive.getAttribute('POSITION'), indices = primitive.getIndices();
  const parent = Array.from({ length:pos.getCount() }, (_,i) => i);
  const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
  const join = (a,b) => { parent[root(a)] = root(b); };
  const points = new Map();
  for (let i=0; i<pos.getCount(); i++) {
    const key = pos.getElement(i,[]).map(n => Math.round(n*100000)).join('/');
    if (points.has(key)) join(i,points.get(key));
    else points.set(key,i);
  }
  const tri = indices.getArray();
  for (let i=0; i<tri.length; i+=3) {
    join(tri[i],tri[i+1]);
    join(tri[i],tri[i+2]);
  }
  const bounds = new Map();
  for (let i=0; i<pos.getCount(); i++) {
    const id = root(i), y = pos.getElement(i,[])[1];
    const range = bounds.get(id) ?? [Infinity,-Infinity];
    bounds.set(id,[Math.min(y,range[0]),Math.max(y,range[1])]);
  }
  const bands = new Set([...bounds].filter(([, [lo,hi]]) => lo>1.07 && hi<1.16).map(([id])=>id));
  if (bounds.size!==3 || bands.size!==2) throw Error('骑士内衬的腰带、扣环或衣身不完整');
  indices.setArray(tri.filter(i => bands.has(root(i)) === belt));
}

// 板甲腰间比内衬更厚，腰带要覆盖护腹。女法师原件没有单独的腰带，复用男款的饰件和蒙皮。
function fitBelt(primitive, style, female) {
  if (style!=='knight' && !(style==='wizard' && female)) return;
  const [sx,sz,dy,dz] = style==='wizard' ? [.9,.95,-.008,.008] :
    female ? [1.23,1.29,-.035,-.012] : [1.16,1.24,-.006,-.013];
  const positions = primitive.getAttribute('POSITION');
  for (let i=0; i<positions.getCount(); i++) {
    const [x,y,z] = positions.getElement(i,[]);
    positions.setElement(i,[x*sx,y+dy,z*sz+dz]);
  }
  for (const attr of ['NORMAL','TANGENT']) {
    const vectors = primitive.getAttribute(attr);
    if (!vectors) continue;
    for (let i=0; i<vectors.getCount(); i++) {
      const [x,y,z,...rest] = vectors.getElement(i,[]);
      const u=attr==='NORMAL'?x/sx:x*sx, w=attr==='NORMAL'?z/sz:z*sz;
      const length=Math.hypot(u,y,w)||1;
      vectors.setElement(i,[u/length,y/length,w/length,...rest]);
    }
  }
}

export function selectOutfitPart(doc, bundle, slot) {
  const [sex,style] = bundle.split('_');
  if (style==='peasant' || (slot!=='belt' && slot!=='chest')) return;
  const belt = slot==='belt';
  const nodes = doc.getRoot().listNodes().filter(n=>n.getMesh());
  if (style==='mail' || (style==='knight' && belt)) {
    if (nodes.length!==1 || !nodes[0].getName().endsWith('_Knight_Body_Cloth')) throw Error('缺少骑士内衬');
    for (const p of nodes[0].getMesh().listPrimitives()) selectKnightCloth(p,belt);
    if (belt) nodes[0].setName(sex==='female'?'Female_Knight_Belt':'Male_Knight_Belt');
  } else {
    for (const node of nodes) {
      if (node.getName().includes('_Body_Belt')!==belt) node.dispose();
    }
  }
  const kept = doc.getRoot().listNodes().filter(n=>n.getMesh());
  if (kept.length!==(belt && (style==='ranger' || style==='wizard') ? 2 : 1) ||
      kept.some(n=>!n.getSkin())) throw Error('服装分件不完整 '+bundle+' '+slot);
  if (belt) for (const n of kept) {
    for (const p of n.getMesh().listPrimitives()) fitBelt(p,style,sex==='female');
  }
}
