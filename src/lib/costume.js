// One clock drives all the clothing. The outfits use adult skeletons even on a
// smaller avatar; compensate for their top-level scale when copying translations.
export function costumeSync(base, parts) {
  const bones = new Map();
  base.traverse(node => { if (node.isBone) bones.set(node.name, node); });
  const pairs = [];
  for (const part of parts) {
    const factor = 1 / part.scale.x;
    part.traverse(target => {
      const source = bones.get(target.name);
      if (target.isBone && source) pairs.push({ source, target, factor });
    });
  }
  return () => {
    for (const { source, target, factor } of pairs) {
      target.position.copy(source.position).multiplyScalar(factor);
      target.quaternion.copy(source.quaternion);
    }
  };
}
