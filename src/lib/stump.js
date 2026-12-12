import * as THREE from 'three';

// Unit-height, faceted wood block. Bake bark, bevel, growth rings and roots into
// a single vertex-coloured mesh so toggling the reference adds only one draw call.
export function createStump() {
  const positions = [], colors = [];
  const count = 18;
  const bark = [0x563624, 0x452a1f, 0x623e29, 0x59382a, 0x70482e];
  function point(i, radius, y, variation = 1) {
    const theta = 2 * Math.PI * i / count;
    const r = radius * (1 + variation * (0.037 * Math.cos(5 * theta) + 0.023 * Math.sin(3 * theta)));
    return [r * Math.cos(theta), y, r * Math.sin(theta)];
  }
  function triangle(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    const rgb = new THREE.Color(color).toArray();
    colors.push(...rgb, ...rgb, ...rgb);
  }
  function strip(a, b, c, d, color) {
    triangle(a, b, c, color);
    triangle(c, d, a, color);
  }
  const rings = [[0.216, 0x875336], [0.193, 0xc08652], [0.181, 0xa76e40],
    [0.134, 0xc99059], [0.125, 0xad7346], [0.078, 0xc78b55], [0.069, 0xac7142]];
  for (let i = 0; i < count; i++) {
    const j = i + 1;
    const bottom = k => point(k, k % 3 === 0 ? 0.34 : 0.26, 0, 2);
    const mid = k => point(k, 0.25, k % 3 === 0 ? 0.39 : 0.23);
    const top = k => point(k, 0.238, k % 4 === 0 ? 0.94 : 0.975);
    strip(bottom(i), mid(i), mid(j), bottom(j), bark[(i + 1) % bark.length]);
    strip(mid(i), top(i), top(j), mid(j), bark[i % bark.length]);
    strip(top(i), point(i, 0.216, 1), point(j, 0.216, 1), top(j), 0x815032);
    for (let k = 0; k < rings.length; k++) {
      const [outer, color] = rings[k];
      const inner = rings[k + 1]?.[0];
      if (inner) strip(point(i, outer, 1), point(i, inner, 1), point(j, inner, 1), point(j, outer, 1), color);
      else triangle(point(i, outer, 1), [0, 1, 0], point(j, outer, 1), 0xc28851);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const stump = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }));
  stump.name = 'PreviewStump';
  stump.castShadow = stump.receiveShadow = true;
  return stump;
}
