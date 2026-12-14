import * as THREE from 'three';
import { assetUrl } from './assets.js';

const { smoothstep, clamp } = THREE.MathUtils;
const frac = n => n - Math.floor(n);
const glow = {
  depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false,
};
const planeVertex = `
  varying vec2 st;
  void main() {
    st = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const billboard = `
  varying vec2 st;
  void main() {
    st = uv;
    vec4 c = modelViewMatrix * vec4(0.,0.,0.,1.);
    c.xy += position.xy * length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * c;
  }`;
// Build the beam in view space so the luminous threads remain visible from
// every orbit. The endpoints remain locked to the animated staff and target.
const beamVertex = `
  varying vec2 st;
  uniform vec3 destination;
  void main() {
    st = uv;
    vec4 a = modelViewMatrix * vec4(0.,0.,0.,1.);
    vec4 b = modelViewMatrix * vec4(destination,1.);
    vec4 p = mix(a,b,uv.x);
    vec2 d = normalize(b.xy - a.xy + vec2(0.00001));
    p.xy += vec2(-d.y,d.x) * position.y * .52 * length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * p;
  }`;

function light(geometry, vertexShader, fragment) {
  const uniforms = {
    hue: { value: new THREE.Color() }, opacity: { value: 1 }, clock: { value: 0 },
    destination: { value: new THREE.Vector3() },
  };
  const material = new THREE.ShaderMaterial({
    ...glow, side: THREE.DoubleSide, uniforms, vertexShader,
    fragmentShader: `
      varying vec2 st;
      uniform vec3 hue;
      uniform float clock;
      uniform float opacity;
      const float PI = 3.14159265;
      float line(float x, float width) {
        return 1.-smoothstep(width,width+max(fwidth(x),.001),abs(x));
      }
      void main() {
        vec3 rgb = vec3(0.);
        ${fragment}
        gl_FragColor = vec4(rgb,opacity);
        #include <colorspace_fragment>
        // Keep unlit parts transparent when composited over the CSS backdrop.
        float coverage = clamp(max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b)),0.,1.);
        if (coverage < .002) discard;
        gl_FragColor.rgb /= coverage;
        gl_FragColor.a *= coverage;
      }`,
  });
  material.forceSinglePass = true;
  const mesh = new THREE.Mesh(geometry,material);
  mesh.frustumCulled = false;
  return mesh;
}

const halo = `
  vec2 p = 2.*st-1.;
  float r = length(p);
  float a = atan(p.y,p.x);
  float f = r * (1.+.12*sin(7.*a+clock*9.)+.09*cos(4.*a-clock*13.));
  rgb = hue*(.48*exp(-6.*r*r)+.82*exp(-29.*f*f))
      + vec3(1.,.89,.71)*exp(-114.*r*r);
  rgb *= 1.-smoothstep(.68,1.,r);`;
const fireball = `
  vec2 p = st*2.-1.;
  float r = length(p);
  float a = atan(p.y,p.x);
  float edge = r + .028*sin(a*7.-clock*18.) + .017*cos(a*13.+clock*15.);
  float rim = 1.-smoothstep(.26,.33,edge);
  float core = 1.-smoothstep(.12,.24,edge);
  rgb = vec3(1.,.07,.004)*(.82*exp(-5.*r*r)+rim)
      + vec3(1.,.46,.027)*core + vec3(1.,.81,.35)*exp(-74.*r*r);
  rgb *= 1.-smoothstep(.68,1.,r);`;
const threads = `
  float x = st.x;
  float y = st.y*2.-1.;
  float arc = sin(x*PI);
  float wave = sin(25.*x-clock*22.);
  float kink = sin(83.*x+clock*11.)*.038+sin(47.*x-clock*23.)*.07;
  float center = y - arc*kink*.35;
  float pulse = pow(.5+.5*cos(13.*x-clock*15.71),6.);
  float filaments = line(y-arc*(wave*.38+kink),.021)
                  + line(y+arc*(wave*.25+kink*1.5),.015);
  rgb = hue*(.58*exp(-11.*center*center)+.95*filaments+1.3*pulse*exp(-24.*center*center))
      + vec3(.73,.96,1.)*line(center,.05+.014*wave+.07*pulse);
  rgb *= 1.-smoothstep(.78,1.,abs(y));`;
const glyph = `
  vec2 p = st*2.-1.;
  float r = length(p);
  float a = atan(p.y,p.x) + clock*.65;
  float b = a - clock*1.35;
  float ring = line(r-.94,.005)+line(r-.89,.003)+line(r-.71,.004)
             + line(r-.53,.003)+line(r-.39,.007);
  float sigil = line(r*cos(mod(b,PI/3.)-PI/6.)-.60,.004)
              + line(r*cos(mod(b+PI/6.,PI/3.)-PI/6.)-.60,.004);
  vec2 cell = vec2((fract(a*6./PI)-.5)*.31,r-.797);
  float mark = line(abs(cell.x)+abs(cell.y)-.065,.006)
             + line(cell.x,.005)*step(abs(cell.y),.055);
  float rays = line(sin(24.*a),.045)*step(.85,r)*step(r,.94);
  float glow = exp(-25.*abs(r-.9))+.3*exp(-3.*r);
  rgb = hue*(ring+sigil+mark+rays+.28*glow)+vec3(.54,.23,.53)*(mark+.38*ring);
  rgb *= 1.-smoothstep(.95,1.,r);`;
const shaft = `
  float a = st.x*2.*PI;
  float y = st.y;
  float stripe = pow(.5+.5*cos(17.*a+clock*3.+y*1.7),14.);
  float waves = .5+.5*sin(a*7.+clock*4.+y*2.);
  rgb = hue*(.12+.56*stripe+.35*waves)*pow(1.-y,2.)*(.72+.28*sin(y*20.-clock*14.));`;

export function createMagic(particles) {
  const object = new THREE.Group();
  object.name = 'SpellEffects';
  const add = (name, mesh) => {
    mesh.name = name;
    object.add(mesh);
    return mesh;
  };
  const plane = new THREE.PlaneGeometry(1,1);
  const orb = name => add(name,light(plane,billboard,halo));
  const head = orb('Focus'), palm = orb('GuidingHand'), flash = orb('Impact');
  const shot = add('Fireball',light(plane,billboard,fireball));
  const beam = add('Channel', light(plane,beamVertex,threads));
  const rune = add('Sigil', light(plane,planeVertex,glyph));
  const pillar = add('Column', light(new THREE.CylinderGeometry(.7,.9,1,48,1,true),planeVertex,shaft));
  const loader = new THREE.TextureLoader();
  function sprite(name) {
    const mat = new THREE.SpriteMaterial({ ...glow });
    const node = add(name,new THREE.Sprite(mat));
    if (particles[name]) {
      mat.map = loader.load(assetUrl(particles[name]), undefined, undefined, () => {
        mat.map = null;
        mat.needsUpdate = true;
      });
    }
    return node;
  }
  const stars = sprite('magic_01'), flare = sprite('flare_01'), flame = sprite('flame_02'), sparks = sprite('spark_01');
  const dust = add('Motes',new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({ ...glow }),100));
  dust.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dust.frustumCulled = false;
  const piece = new THREE.Object3D();
  const p = new THREE.Vector3();
  const tint = new THREE.Color();
  let count;
  function mote(point, size, length, angle) {
    if (size < 0.0001 || count >= dust.instanceMatrix.count) return;
    piece.position.copy(point);
    piece.scale.set(size, length, size);
    piece.rotation.set(angle,angle*.7,0);
    piece.updateMatrix();
    dust.setMatrixAt(count++,piece.matrix);
  }
  function show(mesh, point, size, opacity = 1, color = tint) {
    if (opacity <= 0 || size <= 0) return;
    const mat = mesh.material;
    if (mesh.isSprite && !mat.map) return;
    mesh.visible = true;
    mesh.position.copy(point);
    mesh.scale.setScalar(size);
    if (mat.uniforms) {
      mat.uniforms.opacity.value = opacity;
      mat.uniforms.hue.value.copy(color);
    } else {
      mat.opacity = opacity;
      mat.color.copy(color);
    }
  }
  const chargeColor = new THREE.Color(), fireCore = new THREE.Color('#ffb132');
  const shotPos = new THREE.Vector3();
  function update({ action, phase, frame, events, time, tip, hand, launch, target, ground, color }) {
    count = 0;
    for (const mesh of object.children) {
      mesh.visible = false;
      if (mesh.material.uniforms) mesh.material.uniforms.clock.value = time;
    }
    const fire = action === 'Staff_Fireball', channel = action === 'Staff_Channel', area = action === 'Staff_Area';
    tint.set(fire ? '#ff570d' : channel ? '#45bcff' : area ? '#bc63ff' : color);
    const flicker = .91+.09*Math.sin(time*12);
    let power = 1;
    if (phase === 'Staff_Idle' || phase === 'Staff_Run') power = 0;
    if (phase === 'Staff_Charge_Enter') power = smoothstep(frame,0,12);
    if (phase.endsWith('_Exit')) power = 1-smoothstep(frame,0,10);
    if (fire && events.fireballRelease != null) power = 1-smoothstep(frame,events.fireballRelease,12);
    if (area && events.areaCast != null) power = 1-smoothstep(frame,events.areaCast,25);
    chargeColor.set(color).lerp(tint,power);
    show(head,tip,(.29+.36*power)*flicker,.55+.42*power,chargeColor);
    show(flare,tip,.34+.67*power,.52+.43*power,chargeColor);
    show(palm,hand,.34*power,.87);
    show(stars,hand,.4*power,.9);
    stars.material.rotation = -time*1.7;
    if (power > 0) {
      for (let i=0;i<28;i++) {
        const u = frac(i*.637-time*.94), a = i*2.4+time*3.7;
        p.set(Math.cos(a)*.32,Math.sin(a)*.3,Math.sin(i)*.26).multiplyScalar(u).add(tip);
        const r = .009 * power * Math.sin(Math.PI*u);
        mote(p,r,2*r,a);
      }
    }
    if (fire && events.fireballRelease != null) {
      const { fireballRelease:release, fireballImpact:hit } = events;
      const progress = (frame-release)/(hit-release);
      if (progress >= 0) {
        const u = Math.min(progress,1);
        shotPos.lerpVectors(launch,target,u);
        shotPos.y += .11*Math.sin(Math.PI*u);
        const alpha = 1-smoothstep(progress,1,1.34);
        show(shot,shotPos,.93,alpha);
        show(flame,shotPos,.68,alpha,fireCore);
        flame.material.rotation = time*7;
        for (let i=0;i<43;i++) {
          const t = frac(i*.618+time*1.9);
          p.lerpVectors(launch,target,clamp(progress-t*.55,0,1));
          p.x += Math.cos(i*19)*.104*t;
          p.y += .09*Math.sin(Math.PI*u)+.108*t*Math.sin(i*4);
          const r = .025*(1-t)*alpha;
          mote(p,r,3*r,1.95);
        }
        if (frame >= hit) {
          const f = (frame-hit)/6;
          show(flash,target,1.45,.98*(1-f));
          for (let i=0;i<29;i++) {
            const a = i*2.4;
            p.set(Math.sin(3*a),Math.cos(a)-.6*f,Math.sin(a)).multiplyScalar(.5*Math.sqrt(f)).add(target);
            mote(p,.014*(1-f),.064*(1-f),a);
          }
        }
      }
    }
    if (channel) {
      let intensity = phase === 'Staff_Channel_Loop' ? 1 : 0;
      if (events.channelStart != null) intensity = smoothstep(frame,events.channelStart,9);
      if (events.channelStop != null) intensity = 1-smoothstep(frame,events.channelStop,4);
      if (intensity) {
        show(beam,tip,1,intensity);
        beam.material.uniforms.destination.value.copy(target).sub(tip);
        show(flash,target,.72*flicker,intensity);
        show(sparks,target,.95,intensity);
        sparks.material.rotation = Math.floor(time*20)*1.71;
        for (let i=0;i<42;i++) {
          const t = frac(i*.618+time*1.72);
          p.lerpVectors(tip,target,t);
          p.y += Math.cos(i*3.17)*.16;
          p.x += Math.sin(i*7)*.16;
          mote(p,.009*intensity,.06*intensity,1.98);
        }
      }
    }
    if (area) {
      const casting = events.areaCast != null;
      const age = casting ? frame-events.areaImpact : -30;
      const strength = smoothstep(time,0.25,1.12)*(1-smoothstep(age,5,13));
      const burst = smoothstep(age,-1,1.5)*(1-smoothstep(age,3,13));
      const radius = .92*strength;
      p.set(target.x,ground+.017,target.z);
      show(rune,p,2.2*radius,strength);
      rune.rotation.x = -Math.PI/2;
      const h = .25*strength+2.14*burst;
      p.y += h/2;
      show(pillar,p,radius,.2*strength+.38*burst);
      pillar.scale.y = h;
      show(flash,target,2.3,burst*.8);
      for (let i=0;i<68;i++) {
        const a = i*2.4+time, t=frac(i*.638+time*(.54+burst));
        p.set(target.x+radius*Math.cos(a)*.81,ground+.03+t*(.56+1.82*burst),target.z+radius*Math.sin(a)*.81);
        mote(p,.01*strength*(1-t),(.04+.17*burst)*strength*(1-t),0);
      }
    }
    dust.material.color.copy(tint);
    dust.count = count;
    dust.visible = count>0;
    dust.instanceMatrix.needsUpdate = true;
  }
  return { object,update };
}
