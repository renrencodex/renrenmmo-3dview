import * as THREE from 'three';

export const groundHeight = -0.04;
const radius = 2.65;

export function createStageFloor(scene, renderer) {
  const floor = new THREE.Group();
  floor.visible = false;
  floor.position.y = groundHeight;
  scene.add(floor);

  const geometry = new THREE.CylinderGeometry(radius, 2.8, 0.12, 96);
  const positions = geometry.attributes.position;
  const colors = new THREE.BufferAttribute(new Float32Array(positions.count * 3), 3);
  const center = new THREE.Color('#33423b');
  const edge = new THREE.Color('#141f1c');
  for (let i = 0; i < positions.count; ++i) {
    const color = positions.getY(i) > 0 && positions.getX(i) === 0 && positions.getZ(i) === 0 ? center : edge;
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  geometry.setAttribute('color', colors);
  const platform = new THREE.Mesh(geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.88 }));
  platform.position.y = -0.06;
  platform.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.01, 0.009, 8, 128),
    new THREE.MeshBasicMaterial({ color: '#b99455', transparent: true, opacity: 0.6 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.005;
  const grid = new THREE.GridHelper(5.2, 18, '#7c745d', '#5c6862');
  // End grid lines at the rim instead of drawing beyond the platform.
  const lines = grid.geometry.attributes.position;
  for (let i = 0; i < lines.count; i += 2) {
    const alongX = lines.getX(i) !== lines.getX(i + 1);
    const offset = alongX ? lines.getZ(i) : lines.getX(i);
    const span = Math.sqrt(radius * radius - offset * offset);
    const axis = alongX ? 0 : 2;
    lines.setComponent(i, axis, -span);
    lines.setComponent(i + 1, axis, span);
  }
  grid.position.y = 0.01;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  floor.add(platform, rim, grid);

  // Look up from the floor to capture the closest surface within 42 cm.
  // A lifted foot fades out naturally and a jump leaves no fixed footprint.
  const camera = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 0, 0.42);
  camera.position.y = groundHeight - 0.01;
  camera.up.set(0, 0, 1);
  camera.lookAt(0, 1, 0);
  camera.layers.set(1);
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  const target = new THREE.WebGLRenderTarget(256, 256, {
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  });
  // Two mip levels give a tight contact edge plus a soft ambient shadow.
  const contact = new THREE.Mesh(new THREE.CircleGeometry(radius, 96), new THREE.ShaderMaterial({
    uniforms: { footprint: { value: target.texture } },
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 floorUV;
      void main() {
        floorUV = vec2(uv.x, 1.0 - uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D footprint;
      varying vec2 floorUV;
      void main() {
        float close = textureLod(footprint, floorUV, 1.2).r;
        float soft = textureLod(footprint, floorUV, 3.1).r;
        gl_FragColor = vec4(0., 0., 0., 0.36 * close + 0.29 * soft);
      }`,
  }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.002;
  contact.renderOrder = -1;
  floor.add(contact);

  return {
    floor, grid,
    update(model) {
      if (!model) return;
      model.traverse(node => {
        if (node.isMesh && node.castShadow) node.layers.enable(1);
      });
      scene.overrideMaterial = depth;
      renderer.setRenderTarget(target);
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(null);
        scene.overrideMaterial = null;
      }
    },
    dispose() {
      depth.dispose();
      target.dispose();
    },
  };
}
