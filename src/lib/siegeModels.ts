// 人人大陆图鉴维护。游戏用 node tools/models/import-siege.mjs 生成副本。
import * as THREE from 'three';

export type SiegeModel = 'tower' | 'barrier' | 'ballista' | 'catapult' | 'ram';
export type Launcher = Exclude<SiegeModel, 'barrier'>;
type Piece = SiegeModel | 'stone' | 'bolt' | 'head' | 'impact' | 'arm' | 'string' | 'chains' | 'wheels';
type Vec = [number, number, number];
const timber = 0x875132, end = 0xd29755, beam = 0x593924, oak = 0xac6635, grain = 0xbb814c;
const steel = 0x607585, iron = 0x303d4e, edge = 0xb9c8c9, brass = 0xe8ac52, hemp = 0xf3d29b;
const sides = [-1, 1], up = new THREE.Vector3(0, 1, 0), forward = new THREE.Vector3(1, 0, 0);

const wheelRadius = .4, ramAxle = .86;
const chainLength = .74, hinge = 1.91, tip = 2.17, windup = .83, contact = .32;
const omega = Math.sqrt(9.81 / chainLength), releaseTime = Math.acos(-contact / windup) / omega;

// 一次装配合并一整件。所有阵位共用一个顶点色材质，不为铆钉、车轮和弹道逐个提交绘制。
class Builder {
  private points: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private v = new THREE.Vector3();
  private color = new THREE.Color();
  private rotation = new THREE.Quaternion();
  private axis = new THREE.Vector3();
  private cube = new THREE.BoxGeometry(1, 1, 1);
  private rod = new THREE.CylinderGeometry(.5, .5, 1, 10);
  private point = new THREE.ConeGeometry(.5, 1, 5);
  private rock = new THREE.DodecahedronGeometry(.5);
  private pyramid = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);

  private part(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const start = this.points.length / 3, pos = g.getAttribute('position'), idx = g.index;
    this.color.setHex(color);
    for (let i = 0; i < pos.count; i++) {
      this.v.fromBufferAttribute(pos, i);
      const light = .92 + .16 * this.v.y;
      this.v.set(this.v.x * w, this.v.y * h, this.v.z * d).applyQuaternion(this.rotation);
      this.points.push(x + this.v.x, y + this.v.y, z + this.v.z);
      this.colors.push(this.color.r * light, this.color.g * light, this.color.b * light);
    }
    for (let i = 0; i < (idx?.count ?? pos.count); i++) this.indices.push(start + (idx ? idx.getX(i) : i));
  }

  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
    this.rotation.setFromAxisAngle(this.axis.set(0, 0, 1), tilt);
    this.part(this.cube, c, x, y, z, w, h, d);
  }
  roof(c: number, y: number, w: number, h: number) {
    this.rotation.identity();
    this.part(this.pyramid, c, 0, y, 0, w, h, w);
  }
  stone(c: number, x: number, y: number, z: number, d: number) {
    this.rotation.setFromAxisAngle(up, y * 2);
    this.part(this.rock, c, x, y, z, d, d, d);
  }
  link(c: number, a: Vec, b: Vec, width: number, shape: 'square' | 'tip' | 'round' = 'square') {
    this.axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = this.axis.length();
    this.rotation.setFromUnitVectors(up, this.axis.normalize());
    this.part(shape === 'tip' ? this.point : shape === 'round' ? this.rod : this.cube, c,
      (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, width, length, width);
  }
  finish() {
    const g = new THREE.BufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.points, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    this.points = []; this.colors = []; this.indices = [];
    return g;
  }
  dispose() {
    for (const g of [this.cube, this.rod, this.rock, this.point, this.pyramid]) g.dispose();
  }
}

// 架空木楼，四面交叉加固。檐下留出射孔，屋顶用三层叠瓦压住金属包边。
function tower(b: Builder, cloth: number) {
  for (const i of sides) for (const j of sides) {
    const x = i * .84, z = j * .84;
    b.box(0x66686a, x, .17, z, .56, .34, .56);
    b.box(0x989082, x, .42, z, .47, .18, .47);
    b.box(timber, x, 2.12, z, .23, 3.44, .23);
    b.box(iron, x, .68, z, .27, .23, .27);
    b.link(oak, [x, .74, z], [x, 2.29, -z], .13);
    b.link(grain, [x, .74, z], [-x, 2.29, z], .13);
    b.link(beam, [x, 1.74, z], [x * 1.47, 2.35, z * 1.47], .19);
    b.box(brass, x, 3.77, z, .29, .11, .29);
  }
  b.box(beam, 0, 2.43, 0, 2.57, .22, 2.57);
  b.box(grain, 0, 2.58, 0, 2.7, .12, 2.7);
  for (const s of sides) {
    for (let i = -3; i <= 3; i++) {
      const h = i % 2 ? .7 : .46, c = i % 2 ? timber : oak;
      b.box(c, 1.17 * s, 2.6 + h / 2, .35 * i, .14, h, .33);
      b.box(c, .35 * i, 2.6 + h / 2, 1.17 * s, .33, h, .14);
    }
    b.box(iron, s * 1.25, 2.81, 0, .05, .09, 2.5);
    b.box(iron, 0, 2.81, s * 1.25, 2.5, .09, .05);
    b.box(cloth, 0, 2.21, s * 1.37, .79, 1.47, .06);
    b.box(brass, 0, 2.91, s * 1.38, .9, .1, .09);
    b.box(brass, 0, 2.17, s * 1.41, .39, .39, .03, Math.PI / 4);
    b.box(cloth, 0, 2.17, s * 1.43, .21, .21, .03, Math.PI / 4);
    b.box(brass, 0, 1.58, s * 1.41, .8, .055, .04);
    b.link(end, [-1.62, 0, s * .32], [-1.28, 2.62, s * .32], .09);
  }
  for (let j = 0; j < 8; j++) b.box(oak, -1.6 + .04 * j, .22 + j * .31, 0, .1, .08, .72);
  b.box(beam, 0, 3.91, 0, 2.69, .17, 2.69);
  b.roof(iron, 4.46, 3.15, 1.03);
  b.roof(cloth, 4.61, 2.68, .94);
  b.roof(iron, 4.8, 1.93, .67);
  b.link(brass, [0, 5, 0], [0, 5.55, 0], .32, 'tip');
}

function barrier(b: Builder, cloth: number) {
  // 两段拒马之间留人行缺口。尖桩朝外，背侧涂本方颜色。
  for (const s of sides) {
    const z = s * 1.94;
    b.link(timber, [0, .58, z - 1.48], [0, .58, z + 1.48], .29, 'round');
    b.box(cloth, -.11, .8, z, .16, .19, 2.79);
    for (let i = -2; i <= 2; i++) {
      const p = z + i * .56;
      for (const dir of sides) {
        b.link(dir > 0 ? oak : beam, [-.6 * dir, .06, p], [.49 * dir, 1.1, p], .16);
        b.link(dir > 0 ? edge : steel, [.49 * dir, 1.1, p], [.77 * dir, 1.42, p], .21, 'tip');
      }
      b.box(iron, 0, .61, p, .38, .34, .12);
      b.box(brass, .21, .61, p, .07, .1, .1);
    }
  }
}

function wheels(b: Builder, x: number) {
  for (const j of sides) {
    const z = j * .78;
    for (const [color, d, w] of [[iron, 2 * wheelRadius, .18], [oak, .69, .21], [beam, .54, .23], [steel, .29, .31], [brass, .15, .37]]) {
      b.link(color, [x, wheelRadius, z - w / 2], [x, wheelRadius, z + w / 2], d, 'round');
    }
    for (let i = 0; i < 4; i++) {
      const dx = .31 * Math.cos(i * Math.PI / 4), dy = .31 * Math.sin(i * Math.PI / 4);
      b.link(grain, [x - dx, wheelRadius - dy, z + j * .113], [x + dx, wheelRadius + dy, z + j * .113], .048);
    }
  }
}

function carriage(b: Builder, cloth: number, axle: number, rolling = false) {
  for (const s of sides) {
    b.box(timber, 0, .52, .54 * s, axle * 2 + .84, .21, .18);
    b.box(cloth, 0, .67, .54 * s, axle * 2 + .84, .11, .19);
    b.box(beam, s * axle, wheelRadius, 0, .16, .16, 1.95);
    if (!rolling) wheels(b, s * axle);
  }
  for (let i = -2; i <= 2; i++) b.box(i % 2 ? grain : oak, 0, .63, .21 * i, 2 * axle + .4, .1, .2);
}

function bolt(b: Builder) {
  b.box(end, 0, 0, 0, 1.87, .075, .075);
  b.link(edge, [.82, 0, 0], [1.34, 0, 0], .22, 'tip');
  b.box(brass, -.8, 0, 0, .32, .18, .055);
  b.box(brass, -.8, 0, 0, .32, .055, .18);
}

function ballista(b: Builder, cloth: number) {
  carriage(b, cloth, .61);
  b.link(iron, [0, .66, 0], [0, 1.08, 0], .62, 'round');
  b.box(oak, 0, 1.12, 0, 2.58, .19, .48);
  b.box(iron, 0, 1.24, 0, 2.71, .07, .33);
  for (const s of sides) {
    b.box(end, 0, 1.31, s * .18, 2.48, .12, .075);
    const tip: Vec = [-.12, 1.26, 1.72 * s], joint: Vec = [.47, 1.26, 1.04 * s];
    b.link(timber, [.73, 1.26, .19 * s], joint, .22);
    b.link(steel, joint, tip, .14);
    b.box(brass, tip[0], tip[1], tip[2], .19, .23, .15);
    b.link(iron, [.67, .98, .39 * s], [.67, 1.58, .39 * s], .31, 'round');
    b.link(brass, [.67, 1.53, .39 * s], [.67, 1.63, .39 * s], .35, 'round');
  }
}

function catapult(b: Builder, cloth: number) {
  carriage(b, cloth, .81);
  for (const s of sides) {
    const z = s * .48;
    b.link(beam, [-.71, .64, z], [.36, 1.93, z], .18);
    b.link(grain, [.98, .64, z], [.36, 1.93, z], .18);
    b.link(iron, [.36, 1.78, 0], [.36, 1.78, .74 * s], .32, 'round');
    b.link(brass, [.36, 1.78, .74 * s], [.36, 1.78, .8 * s], .21, 'round');
  }
  b.link(beam, [-.93, .88, -.67], [-.93, .88, .67], .24, 'round');
  b.link(hemp, [-.93, .88, -.31], [-.93, .88, .31], .31, 'round');
}

function arm(b: Builder, cloth: number) {
  b.link(oak, [-1.32, 2.31, 0], [1.19, 1.5, 0], .23);
  b.box(iron, 1.08, 1.27, 0, .56, .59, .67);
  b.box(cloth, 1.09, 1.27, 0, .57, .28, .69);
  b.link(steel, [-1.31, 2.24, 0], [-1.21, 2.48, 0], .75, 'round');
  b.link(iron, [-.99, 2.21, 0], [-.88, 2.17, 0], .28, 'round');
  b.link(brass, [.8, 1.64, 0], [.92, 1.6, 0], .28, 'round');
}

function ramHead(b: Builder) {
  b.link(timber, [-1.51, 0, 0], [1.46, 0, 0], .49, 'round');
  for (const x of [-1.28, -.81, .81, 1.34])
    b.link(iron, [x - .08, 0, 0], [x + .08, 0, 0], .56, 'round');
  b.link(steel, [1.39, 0, 0], [1.81, 0, 0], .65, 'round');
  b.link(brass, [1.75, 0, 0], [1.84, 0, 0], .69, 'round');
  b.link(edge, [1.83, 0, 0], [tip, 0, 0], .63, 'tip');
}

function ram(b: Builder, cloth: number) {
  carriage(b, cloth, ramAxle, true);
  for (const s of sides) {
    const x = .81 * s;
    for (const j of sides) {
      b.box(oak, x, 1.26, j * .52, .17, 1.31, .18);
      b.link(beam, [x, 1.81, j * .76], [x, 2.31, 0], .15);
    }
    b.box(end, x, 1.89, 0, .13, .14, 1.27);
    for (let j = 0; j < 4; j++)
      b.box(j === 3 ? brass : j === 0 ? iron : cloth, 0, 2.34 - j * .14, s * (.11 + j * .22), 2.62, .2, .22);
  }
}

export const siegeLabels: Record<SiegeModel, number> = { tower: 5.8, barrier: 1.67, ballista: 1.96, catapult: 3.24, ram: 2.82 };

export class SiegeModels {
  private builder?: Builder;
  private readonly shapes = new Map<string, THREE.BufferGeometry>();
  private readonly material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, flatShading: true });

  private piece(kind: Piece, west = true) {
    const key = kind + (west ? '-west' : '-east');
    let geometry = this.shapes.get(key);
    if (!geometry) {
      const b = this.builder ??= new Builder();
      const cloth = west ? 0x247596 : 0xb44326;
      switch (kind) {
        case 'tower': tower(b, cloth); break;
        case 'barrier': barrier(b, cloth); break;
        case 'ballista': ballista(b, cloth); break;
        case 'catapult': catapult(b, cloth); break;
        case 'ram': ram(b, cloth); break;
        case 'head': ramHead(b); break;
        case 'wheels': wheels(b, 0); break;
        case 'arm': arm(b, cloth); break;
        case 'string':
          for (const s of sides) b.link(hemp, [0, 1.26, 1.72 * s], [-1.09, 1.35, 0], .036);
          break;
        case 'chains':
          for (const s of sides) for (const j of sides)
            b.link(steel, [.81 * s, -chainLength, j * .21], [.81 * s, 0, j * .44], .066);
          break;
        case 'bolt': bolt(b); break;
        case 'stone': b.stone(0x706d62, 0, 0, 0, .7); break;
        case 'impact':
          for (let i = 0; i < 11; i++) {
            const dx = Math.sin(i * 2.4), dz = Math.cos(i * 2.4);
            b.link(i % 2 ? brass : end, [dx * .45, .11, dz * .45], [dx, .4 + i % 3 * .31, dz], .14, 'tip');
          }
          break;
      }
      geometry = b.finish();
      if (kind === 'arm') geometry.translate(-.36, -1.78, 0);
      if (kind === 'wheels') geometry.translate(0, -wheelRadius, 0);
      this.shapes.set(key, geometry);
    }
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.name = kind;
    return mesh;
  }

  create(kind: SiegeModel, west: boolean) {
    const root = new THREE.Group();
    root.add(this.piece(kind, west));
    if (kind === 'ram') {
      const head = this.piece('head');
      head.position.y = hinge - chainLength;
      const links = this.piece('chains');
      links.position.y = hinge;
      root.add(head, links);
      for (const side of sides) {
        const pair = this.piece('wheels');
        pair.position.set(side * ramAxle, wheelRadius, 0);
        root.add(pair);
      }
    } else if (kind === 'ballista') {
      const string = this.piece('string'), loaded = this.piece('bolt');
      string.position.x = -.12;
      loaded.name = 'loaded';
      loaded.position.set(.04, 1.35, 0);
      loaded.scale.setScalar(1.15);
      root.add(string, loaded);
    } else if (kind === 'catapult') {
      const arm = this.piece('arm', west), loaded = this.piece('stone');
      arm.position.set(.36, 1.78, 0);
      loaded.name = 'loaded';
      loaded.position.set(-1.55, .87, 0);
      arm.add(loaded);
      root.add(arm);
    }
    root.rotation.y = west ? 0 : Math.PI;
    return root;
  }

  flight(kind: Launcher, from: THREE.Vector3, to: THREE.Vector3, mount?: THREE.Group, target?: THREE.Group) {
    const projectile = kind === 'ram' ? undefined : this.piece(kind === 'catapult' ? 'stone' : 'bolt');
    if (kind === 'tower') projectile!.scale.setScalar(.59);
    const end = kind === 'ram' ? ramContact(from, to, target) : to;
    return new SiegeFlight(kind, from, end, this.piece('impact'), projectile, mount);
  }

  dispose() {
    for (const g of this.shapes.values()) g.dispose();
    this.shapes.clear();
    this.builder?.dispose();
    this.builder = undefined;
    this.material.dispose();
  }
}

// 只为画面取一次实际接触点。瞄准拒马靠近的一排尖桩，避开正中的空隙。
function ramContact(from: THREE.Vector3, end: THREE.Vector3, prop?: THREE.Group) {
  const point = end.clone().setY(hinge - chainLength * Math.cos(contact));
  if (!prop) return point;
  if (prop.getObjectByName('barrier')) point.z += from.z < end.z ? -.82 : .82;
  const origin = from.clone().setY(point.y);
  const direction = point.clone().sub(origin).normalize();
  prop.updateWorldMatrix(true, true);
  const ray = new THREE.Raycaster(origin, direction, 0, origin.distanceTo(point) + .4);
  return ray.intersectObject(prop)[0]?.point ?? point;
}

/** 车架推进时向后拉锤，放手后按悬长摆向目标。轮缘滚动距离等于车架行程。 */
class RamStroke {
  readonly seconds: number;
  private readonly mount: THREE.Group;
  private readonly head: THREE.Object3D;
  private readonly links: THREE.Object3D;
  private readonly axles: THREE.Object3D[];
  private readonly base: THREE.Vector3;
  private readonly axis: THREE.Vector3;
  private readonly travel: number;
  private readonly yaw: number;

  constructor(mount: THREE.Group, from: THREE.Vector3, hit: THREE.Vector3) {
    this.mount = mount;
    this.head = mount.getObjectByName('head')!;
    this.links = mount.getObjectByName('chains')!;
    this.axles = mount.children.filter(o => o.name === 'wheels');
    this.base = mount.position.clone();
    this.yaw = mount.rotation.y;
    this.axis = hit.clone().sub(from).setY(0);
    this.travel = Math.max(0, this.axis.length() - tip - chainLength * Math.sin(contact));
    this.axis.normalize();
    this.seconds = Math.min(1.28, .75 + this.travel / 7);
  }

  sample(elapsed: number) {
    const t = elapsed - this.seconds, retreat = this.seconds * .9;
    const progress = t < 0 ? THREE.MathUtils.smoothstep(elapsed, 0, this.seconds) :
      1 - THREE.MathUtils.smoothstep(t, 0, retreat);
    const distance = this.travel * progress;
    this.mount.position.copy(this.base).addScaledVector(this.axis, distance);
    this.mount.rotation.y = t < retreat ? Math.atan2(-this.axis.z, this.axis.x) : this.yaw;
    for (const pair of this.axles) pair.rotation.z = -distance / wheelRadius;
    const rebound = Math.min(1, t / .55);
    const swing = t < -releaseTime ? -windup * THREE.MathUtils.smoothstep(elapsed, 0, this.seconds - releaseTime)
      : t < 0 ? -windup * Math.cos(omega * (t + releaseTime))
      : contact * (1 - rebound) ** 2 * Math.cos(rebound * 6);
    this.head.position.set(chainLength * Math.sin(swing), hinge - chainLength * Math.cos(swing), 0);
    this.links.rotation.z = swing;
    return t < retreat;
  }
}

// 以秒为单位采样。石弹按重力加速度飞行，弩矢沿速度切线转向，攻城锤绕悬点摆动。
export class SiegeFlight {
  readonly root = new THREE.Group();
  readonly seconds: number;
  landed = false;
  private readonly start: THREE.Vector3;
  private readonly delta: THREE.Vector3;
  private readonly velocity = new THREE.Vector3();
  private readonly gravity: number;
  private readonly missile?: THREE.Mesh;
  private readonly impact: THREE.Mesh;
  private readonly stroke?: RamStroke;
  private readonly arm?: THREE.Object3D;
  private readonly string?: THREE.Object3D;
  private readonly loaded?: THREE.Object3D;
  private readonly delay: number;

  constructor(kind: Launcher, from: THREE.Vector3, to: THREE.Vector3, impact: THREE.Mesh,
    missile?: THREE.Mesh, mount?: THREE.Group) {
    this.impact = impact;
    this.missile = missile;
    this.arm = mount?.getObjectByName('arm');
    this.string = mount?.getObjectByName('string');
    this.loaded = mount?.getObjectByName('loaded');
    if (kind === 'ram' && mount) this.stroke = new RamStroke(mount, from, to);
    this.delay = this.arm ? .22 : this.string ? .08 : 0;
    this.start = from.clone();
    // 从实际箭槽或转过发射角的投臂取起点。阵位朝向已经按本次目标旋转。
    if (this.arm) this.arm.rotation.z = -.62;
    if (this.loaded) {
      this.loaded.getWorldPosition(this.start);
      missile?.scale.copy(this.loaded.scale);
    }
    if (this.arm) this.arm.rotation.z = 0;
    this.delta = to.clone().sub(this.start);
    this.seconds = kind === 'ram' ? this.stroke?.seconds ?? .9 : kind === 'catapult' ? 2.05 :
      Math.max(.12, this.delta.length() / (kind === 'tower' ? 34 : 47));
    this.gravity = 9.81 * this.seconds * this.seconds / 2;
    if (missile) this.root.add(missile);
    impact.position.copy(to);
    this.root.add(impact);
    this.sample(0);
  }

  sample(elapsed: number) {
    const time = elapsed - this.delay;
    const t = Math.max(0, Math.min(1, time / this.seconds));
    const m = this.missile, age = (time - this.seconds) / .28;
    if (this.loaded) this.loaded.visible = time < 0 || age >= 1;
    const release = time < 0 ? (elapsed / this.delay) ** 2 : 1 - t * t * (3 - 2 * t);
    if (this.arm) this.arm.rotation.z = -.62 * release;
    if (this.string) this.string.scale.x = 1 - .97 * release;
    if (m) {
      m.visible = age < 0 && time >= 0;
      m.position.copy(this.start).addScaledVector(this.delta, t);
      m.position.y += this.gravity * t * (1 - t);
      this.velocity.copy(this.delta);
      this.velocity.y += this.gravity * (1 - 2 * t);
      m.quaternion.setFromUnitVectors(forward, this.velocity.normalize());
    }
    const returning = this.stroke?.sample(elapsed);
    this.landed = age >= 0;
    this.impact.visible = this.landed && age < 1;
    if (this.impact.visible) this.impact.scale.setScalar(.25 + .83 * Math.sin(Math.PI * age));
    return age < 1 || !!returning;
  }
}
