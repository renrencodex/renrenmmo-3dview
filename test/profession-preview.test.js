import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { AnimationMixer, Box3, Vector3 } from 'three';
import { helmetFrame } from '../src/lib/armorFocus.ts';
import { AXE_TIP } from '../src/lib/miningPose.ts';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getMaterialRoot } from '../server/material-paths.js';
import { indexEquipment, validateEquipment } from '../server/equipment.js';
import { characterIds } from '../server/characters.js';
import { professionLook, professionState, classIds } from '../src/lib/professions.js';
import { dressProfession, modelPaths } from '../src/lib/professionModel.js';
import { BOW_FLIGHT_MS } from '../src/lib/professionPose.ts';
import { bindPose, humanPoses, retargetClip } from '../src/lib/retarget.ts';
import { gameSocket } from '../src/lib/equipmentFit.js';

const directory = 'material-store-extend/game-preview/';
const snapshot = directory + 'equipment.json';
const available = fs.existsSync(snapshot);
const preview = (name,fn) => test(name,{ skip:available ? false : '未安装职业装备预览包' },fn);
const equipment = available && validateEquipment(JSON.parse(fs.readFileSync(snapshot)));
preview('同一原件的上衣、腰带均可反查，女款腰带不会把女款上衣串到男装原件',()=>{
  const labels = JSON.parse(fs.readFileSync('server/labels.json'));
  const files = ['男/法师/Male_Wizard_Body','女/法师/Female_Wizard_Body','男/骑士/Male_Knight_Body_Cloth']
    .map(key=>({path:'服装/部件/'+key+'.glb',kind:'model',names:[]}));
  indexEquipment({equipment,parts:files,outfits:[],handItems:[]},files,labels);
  assert.ok(['cloth_chest_1','cloth_belt_1'].every(id=>files[0].keys.includes(id)));
  assert.ok(files[1].keys.includes('cloth_chest_1') && !files[1].keys.includes('cloth_belt_1'));
  assert.ok(['mail_chest_2','mail_belt_2','plate_belt_2'].every(id=>files[2].keys.includes(id)));
  assert.ok(!files[2].keys.includes('plate_chest_2'));
});
function library(folder) {
  const result = JSON.parse(fs.readFileSync('generated/animations/' + folder + '/manifest.json'));
  for (const rig of Object.values(result.rigs)) rig.path = '@animations/' + folder + '/' + rig.file;
  return result;
}
const config = { equipment, axeLibrary:library('TwoHandAxe'), staffLibrary:library('Staff') };

preview('战士单手提剑和提锤匹配当前武器，六种体型跑动时右掌握柄、左臂自由摆动', async () => {
  for (const body of characterIds) for (const [mainHand,prefix] of [['blade_4','Blade'],['hammer_3','Hammer']]) {
    const skill = prefix + '_1H_Run';
    const look = professionLook(config,'mail',{body,gear:{mainHand},skill});
    assert.equal(look.action.id,skill);
    const runs = look.actions.filter(a=>a.id.includes('_1H_Run'));
    assert.deepEqual(runs.map(a=>a.id),['','Left','Right','Back'].map(side=>skill+side));
    const {palms,spacing,scale} = look.action.rig;
    const {root,sample,dispose} = await dress(look);
    try {
      const socket = root.getObjectByName('AxeSocket');
      const weapon = root.getObjectByName(mainHand);
      assert.equal(weapon.parent,socket);
      const right = root.getObjectByName('hand_r'), left = root.getObjectByName('hand_l');
      const swing = new Box3();
      for (let i=0;i<56;i++) {
        sample(i/60);
        const grip = socket.localToWorld(new Vector3(0,spacing,0));
        assert.ok(right.localToWorld(new Vector3(...palms[0])).distanceTo(grip) < .005, body+' '+skill);
        swing.expandByPoint(left.getWorldPosition(new Vector3()));
        assert.ok(new Box3().setFromObject(weapon,true).min.y > 0,body+' '+skill+' 触地');
      }
      assert.ok(swing.getSize(new Vector3()).z > .35*scale);
    } finally { dispose(); }
  }
});

// 在内存中省略贴图，保留真实的关节、权重、顶点和轨道。贴图另在浏览器验收。
async function load(file) {
  const data = fs.readFileSync(file);
  const end = 20 + data.readUInt32LE(12);
  const json = JSON.parse(data.toString('utf8',20,end));
  if (json.images) {
    json.materials = json.materials.map(({name}) => ({name}));
    delete json.images;
    delete json.textures;
    delete json.extensionsRequired;
    data.fill(32,20,end);
    data.write(JSON.stringify(json),20,end-20);
  }
  return new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset + data.length),'');
}
const models = new Map();
async function dress(look, steel) {
  const {body,gear,action} = look;
  for (const key of modelPaths(body,gear,action,steel)) {
    if (!models.has(key)) models.set(key,await load(key.replace('@preview/',directory).replace('@animations/','generated/animations/')));
  }
  return dressProfession(models,body,gear,action,steel);
}

preview('成年女性持杖时右手指节环绕杖柄，跑动和施法都保持腕部挂点', async () => {
  for (const body of equipment.bodies.filter(b=>b.fit)) {
    const look = professionLook(config,'staff',{body:body.id,gear:{mainHand:'mage_staff_1',hands:''}});
    const sampled = new Set();
    for (const action of look.actions) {
      const model = await dress({ ...look, action });
      try {
        const socket = model.root.getObjectByName('StaffSocket');
        assert.equal(socket.parent.name,'hand_r');
        assert.equal(model.root.getObjectByName('mage_staff_1').parent,socket);
        for (const name of action.sequence) sampled.add(name);
        for (let frame=0;frame<=12;frame++) {
          model.sample(model.duration*frame/12);
          for (const finger of ['thumb','index','middle','ring','pinky']) {
            const joint = model.root.getObjectByName(finger+'_03_r');
            const p = socket.worldToLocal(joint.getWorldPosition(new Vector3()));
            // 右手覆盖处的杖柄半径约 32 mm，末节骨心应在外侧一指厚度以内。
            const radius = Math.hypot(p.x,p.z);
            assert(radius>.036 && radius<.050, [body.id,action.id,frame,finger,radius].join(' '));
          }
        }
      } finally { model.dispose(); }
    }
    for (const name of ['Staff_Idle','Staff_Run','Staff_Charge_Loop','Staff_Channel_Loop','Staff_Area_Release','Staff_Fireball_Release'])
      assert(sampled.has(name),name);
  }
});

preview('背包环顾和低头只影响成年女性的上身，时间轴跨过站姿循环后仍可回放', async () => {
  for (const body of equipment.bodies) {
    const state = { body:body.id, gear:{ mainHand:'', offHand:'' } };
    const rest = professionLook(config,'mail',state);
    const gestures = rest.actions.filter(a => a.bagIdle);
    if (!body.fit) {
      assert.equal(gestures.length,0);
      continue;
    }
    assert.deepEqual(gestures.map(a => a.id),['Idle_LookAround_Loop','Idle_Tired_Loop']);
    const baseline = await dress(rest);
    try {
      for (const action of gestures) {
        const model = await dress({ ...rest, action });
        try {
          let changed = false;
          for (const t of [.2,model.duration*.92,model.duration*.5,.2]) {
            model.sample(t);
            baseline.sample(t % baseline.duration);
            for (const name of ['pelvis','thigh_l','thigh_r','calf_r','foot_l','foot_r']) {
              const a = model.root.getObjectByName(name), b = baseline.root.getObjectByName(name);
              assert.ok(a.position.distanceTo(b.position) < 1e-6, name);
              assert.ok(1-Math.abs(a.quaternion.dot(b.quaternion)) < 1e-6, name);
            }
            const head = model.root.getObjectByName('Head'), restHead = baseline.root.getObjectByName('Head');
            if (head.quaternion.angleTo(restHead.quaternion) > .05) changed = true;
          }
          assert.ok(changed, action.label);
        } finally { model.dispose(); }
      }
    } finally { baseline.dispose(); }
  }
});

preview('从游戏物品 ID 恢复职业搭配，拒绝跨职业装备、道具、路径和失效动作', () => {
  assert.deepEqual(equipment.classes.map(c => equipment.items.filter(i => i.classes.includes(c.id)).length),[154,147,132,147]);
  assert.deepEqual(equipment.items.filter(i => i.classes.length > 1).map(i => i.id),
    ['scavenger_head','scavenger_chest','scavenger_hands','scavenger_legs','scavenger_feet']);
  const query = new URLSearchParams('kind=bow&sex=female&tier=7&skill=flurry&chest=plate_chest_2&legs=../legs');
  const legacy = professionLook(config,'bow',professionState({},query).bow);
  assert.equal(legacy.body.id,'Regular_Female');
  assert.equal(legacy.gear.mainHand.id,'bow_7');
  assert.equal(legacy.action.id,'flurry');
  assert.equal(legacy.ids.chest,'woodland_chest');
  assert.equal(legacy.ids.legs,'woodland_legs');
  const invalid = professionLook(config,'staff',{ gear:{ mainHand:'potion', offHand:'shield_1', chest:'', head:'scavenger_head' }, skill:'taunt' });
  assert.equal(invalid.ids.mainHand,'mage_staff_1');
  assert.equal(invalid.ids.head,'scavenger_head');
  assert.equal(invalid.gear.offHand,undefined);
  assert.equal(invalid.gear.chest,undefined);
  assert.equal(invalid.action.id,'Staff_Idle');
  const pistol = professionLook(config,'bow',{ gear:{mainHand:'mage_pistol_7'}, skill:'arrowRain' });
  assert.equal(pistol.action.id,'Pistol_Idle_Loop');
  assert.ok(pistol.actions.some(a=>a.id === 'Pistol_Reload'));
  assert.ok(!pistol.actions.some(a=>a.id === 'arrowRain'));
  assert.throws(() => validateEquipment({...equipment,items:[{...equipment.items[0],file:'../other.glb'},...equipment.items.slice(1)]}));
});

preview('银狼卫七件仅供战士，六种体型可独立穿戴和混搭，跑动与挥剑共用人物骨架', async () => {
  const pieces = equipment.items.filter(i => i.id.startsWith('wolf_guard_'));
  const guard = Object.fromEntries(pieces.map(i => [i.slot,i.id]));
  assert.equal(pieces.length,7);
  for (const item of pieces) {
    assert.equal(item.material,'mail');
    assert.equal(item.requiredLevel,15);
    assert.deepEqual(item.classes,['adventurer']);
    assert.equal(item.icon.file,item.id+'.webp');
    for (const ref of Object.values(item.worn)) {
      assert.equal(ref.file,'wolf_guard.glb');
      assert.deepEqual(ref.parts,['Outfit_'+item.slot]);
    }
  }
  for (const body of characterIds) {
    for (const skill of ['Blade_1H_Run','Axe_2H_Swing']) {
      const look = professionLook(config,'mail',{body,skill,gear:{...guard,mainHand:'blade_4'}});
      assert.equal(look.action.id,skill);
      const model = await dress(look);
      try {
        model.sample(model.duration*.42);
        model.root.updateMatrixWorld(true);
        for (const {id} of pieces) {
          const part = model.root.getObjectByName(id);
          assert.ok(part,body+' '+id);
          let count = 0;
          part.traverse(m => {
            if (!m.isSkinnedMesh) return;
            count++;
            assert.ok(m.skeleton.bones.every(b => model.root.getObjectByName(b.name) === b));
            assert.ok(Number.isFinite(m.getVertexPosition(0,new Vector3()).length()));
          });
          assert.ok(count>0);
        }
        model.root.traverse(m => {
          if (m.material?.name === 'Skin') assert.equal(m.geometry.index.count,0);
          if (['Eyes','Hair'].includes(m.material?.name)) assert.equal(m.material.visible,false);
        });
      } finally { model.dispose(); }
    }
    const mixed = await dress(professionLook(config,'mail',{body,gear:{...guard,head:'',chest:'breaker_chest'}}));
    try {
      assert.ok(mixed.root.getObjectByName('breaker_chest'));
      assert.ok(!mixed.root.getObjectByName(guard.head));
      mixed.root.traverse(m => {
        if (m.material?.name === 'Skin') assert.ok(m.geometry.index.count>0);
      });
    } finally { mixed.dispose(); }
  }
});

preview('银狼卫跑步时披风向后扬起，暂停拖动可复现，站立时还原', async () => {
  const gear = { chest:'wolf_guard_chest', legs:'wolf_guard_legs', feet:'wolf_guard_feet', mainHand:'blade_4' };
  for (const body of characterIds) {
    for (const skill of ['Blade_1H_Run','Blade_1H_RunBack','Axe_2H_RunLeft','Axe_2H_RunRight','Axe_2H_Swing']) {
      const model = await dress(professionLook(config,'mail',{body,skill,gear}));
      try {
        const mantle = model.root.getObjectByName('WolfGuard_Mantle');
        const w = mantle.morphTargetInfluences;
        const sample = t => {
          model.sample(model.duration*t);
          model.root.updateMatrixWorld(true);
          return [...w];
        };
        const start = sample(.5);
        if (skill==='Axe_2H_Swing') {
          assert.ok(start.every(value=>value===0));
          continue;
        }
        assert.equal(w[0],1);
        // 用真实发布模型比较同一姿势下的后摆，包含量化、骨骼重绑和体型缩放。
        const tip = new Vector3(), base = new Vector3();
        const offsets = mantle.geometry.morphAttributes.position[0];
        let index = 0;
        for (let i=1;i<offsets.count;i++) if (offsets.getZ(i)<offsets.getZ(index)) index=i;
        mantle.getVertexPosition(index,tip);
        w.fill(0);
        mantle.getVertexPosition(index,base);
        assert.ok(base.z-tip.z>.15,body+' '+skill+' 后摆不足');
        assert.notDeepEqual(sample(.75),sample(.25));
        assert.deepEqual(sample(.5),start);
      } finally { model.dispose(); }
    }
  }
});

preview('银狼卫跳起竖劈在收腿前展开，腾空让开后靴，落地后完整收回', async () => {
  const pieces = equipment.items.filter(i=>i.id.startsWith('wolf_guard_'));
  const gear = Object.fromEntries(pieces.map(i=>[i.slot,i.id]));
  for (const body of characterIds) {
    const look = professionLook(config,'mail',{body,skill:'Axe_2H_JumpChop',gear:{...gear,mainHand:'axe_4'}});
    assert.equal(look.action.id,'Axe_2H_JumpChop');
    const actor = await dress(look);
    try {
      checkShoulders(actor.root.getObjectByName(gear.shoulders).children[0],look.body,look.gear.shoulders);
      const cloth = actor.root.getObjectByName('WolfGuard_Mantle');
      const offsets = cloth.geometry.morphAttributes.position[0];
      let tip = 0;
      for (let i=1; i<offsets.count; i++) if (offsets.getZ(i)<offsets.getZ(tip)) tip=i;
      const sample = frame => {
        actor.sample(actor.duration*frame/50);
        actor.root.updateMatrixWorld(true);
        return [...cloth.morphTargetInfluences];
      };
      assert.ok(sample(0).every(w=>w===0));
      const takeoff = sample(10)[0];
      assert.ok(takeoff>0 && takeoff<1);
      const apex = sample(19);
      const p = new Vector3();
      for (const frame of [18,19,20,21]) {
        sample(frame);
        // 直接测量同一世界坐标系内的蒙皮顶点，包含六种体型的装备重绑。
        const hem = cloth.localToWorld(cloth.getVertexPosition(tip,p)).z;
        let heel = Infinity;
        actor.root.getObjectByName(gear.feet).traverse(mesh=>{
          if (!mesh.isSkinnedMesh) return;
          for (let i=0; i<mesh.geometry.attributes.position.count; i++) {
            const z = mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).z;
            heel = Math.min(heel,z);
          }
        });
        assert.ok(Number.isFinite(heel) && hem<heel-.02,body+' 第 '+frame+' 帧披风未让开后靴');
      }
      const landing = sample(28)[0];
      assert.ok(landing>0 && landing<apex[0]);
      assert.ok(sample(35)[0]<landing);
      assert.ok(sample(50).every(w=>w===0));
      assert.deepEqual(sample(19),apex);
    } finally { actor.dispose(); }
  }
});

preview('七档弓和六体型的松弦帧跟随握点，直接跳到飞行中和倒放得到同一条直线', async () => {
  for (const body of characterIds) for (let tier = 1; tier <= 7; tier++) {
    const look = professionLook(config,'bow',{body,tier:String(tier)});
    const ids = ['attack','runShot','backShot','leftShot','rightShot','powerShot','multiShot','flurry'];
    const shotActions = look.actions.filter(a => a.shot);
    assert.deepEqual(shotActions.map(a=>a.id).sort(),ids.sort());
    for (const action of shotActions) {
      const { root,sample,dispose } = await dress({...look, action});
      const release = root.getObjectByName('BowRelease');
      assert.equal(release.parent.name,'bow_' + tier);
      const effect = root.getObjectByName('BowFlight');
      const { cycleMs,count,releaseMs } = action.shot;
      for (let i=count-1; i>=0; --i) {
        const ms = i*cycleMs + releaseMs;
        const frame = time => {
          sample(time/1000);
          return effect.children[0].getWorldPosition(new Vector3());
        };
        const mid = frame(ms + BOW_FLIGHT_MS/2);
        const start = frame(ms);
        assert.ok(start.distanceTo(release.parent.getWorldPosition(new Vector3())) < 1e-5, body+' '+action.id);
        const before = frame(ms-65);
        assert.ok(before.distanceTo(release.getWorldPosition(new Vector3())) < 1e-5);
        assert.ok(mid.distanceTo(frame(ms + BOW_FLIGHT_MS/2)) < 1e-5);
        assert.ok(frame(ms + BOW_FLIGHT_MS/4).distanceTo(start.lerp(mid,.5)) < 1e-5);
        frame(ms + BOW_FLIGHT_MS);
        assert.equal(effect.visible,false);
      }
      dispose();
    }
  }
});

preview('四职业六体型、完整套装和全部技能能往返定位，蒙皮直接引用当前人物骨骼', async () => {
  let combinations = 0;
  for (const kind of Object.keys(classIds)) for (const body of characterIds) {
    const look = professionLook(config,kind,{body});
    assert.equal(look.body.id,body);
    assert.deepEqual(Object.values(look.ids).filter(id=>look.role.start.includes(id)),look.role.start);
    assert.ok(Object.values(look.role.series[0].items).every(id => Object.values(look.ids).includes(id)));
    combinations++;
    for (const action of look.actions) {
      const instance = await dress({...look,action});
      const {root,duration} = instance;
      const at = time => {
        instance.sample(time);
        root.updateMatrixWorld(true);
        return root.getObjectByName(look.ids.mainHand).getWorldPosition(new Vector3());
      };
      const first = at(duration*.45);
      assert.ok(Number.isFinite(at(duration*.9).length()),action.id);
      assert.ok(first.distanceTo(at(duration*.45)) < 1e-5,body + ' ' + action.id);
      for (const item of Object.values(look.gear)) {
        const part = root.getObjectByName(item.id);
        assert.ok(part, item.id);
        if (!item.worn) continue;
        part.traverse(mesh => {
          if (!mesh.isSkinnedMesh) return;
          assert.ok(mesh.skeleton.bones.every(b => root.getObjectByName(b.name) === b));
          assert.ok(Number.isFinite(mesh.getVertexPosition(0,new Vector3()).length()));
        });
      }
      instance.dispose();
    }
  }
  assert.equal(combinations,24);
});

preview('逐件装配 565 件装备，核对男女部件、图标、挂点及共用外观的独立物品', async () => {
  const seen = new Set(), grips = new Map();
  for (const kind of Object.keys(classIds)) {
    const initial = professionLook(config,kind);
    assert.equal(initial.role.sets.length, 7);
    assert.equal(initial.role.series.length, 6);
    for (const set of [...initial.role.sets, ...initial.role.series]) {
      const look = professionLook(config,kind,{gear:set.items});
      assert.equal(Object.keys(set.items).length,7);
      for (const [slot,id] of Object.entries(set.items)) assert.equal(look.ids[slot],id);
    }
    for (const item of initial.items) {
      assert.ok(fs.statSync(directory + item.icon.file).size > 0);
      if (item.held) {
        if (grips.has(item.file)) assert.deepEqual(item.held,grips.get(item.file),item.id);
        grips.set(item.file,item.held);
      }
      for (const body of ['Teen_Female','Superhero_Male']) {
        const look = professionLook(config,kind,{ body, gear:{ [item.slot]:item.id } });
        assert.equal(look.gear[item.slot],item);
        const instance = await dress(look);
        instance.sample(instance.duration / 2);
        const node = instance.root.getObjectByName(item.id);
        assert.ok(node,item.id);
        if (item.worn) assert.ok(node.children.length >= item.worn[look.body.sex].parts.length);
        else assert.equal(node.parent.name,item.motion ? item.kind === 'staff' ? 'StaffSocket' : 'AxeSocket' : item.socket);
        instance.dispose();
      }
      seen.add(item.id);
    }
  }
  assert.equal(seen.size,565);
});

const humanDir = 'generated/animations/Human/';
const human = JSON.parse(fs.readFileSync(humanDir+'manifest.json'));

test('两套人物动作去除网格与多余头骨，250 个片段都能适配六种身体', async () => {
  const root = getMaterialRoot();
  assert.deepEqual(human.sources.map(s => s.file),['男性人物动作.glb','女性人物动作.glb']);
  assert.equal(new Set(human.clips.map(c => c.name)).size,250);
  const targets = await Promise.all(characterIds.map(async id => ({
    gender:id.split('_')[1], rest:bindPose((await load(path.join(root,'人物/体型/',id+'_FullBody.glb'))).scene),
  })));
  for (const [pack,hash] of Object.entries(human.packs)) {
    const file = humanDir+pack+'.glb';
    assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash);
    const {scene,animations,parser} = await load(file);
    assert.ok(!parser.json.meshes && !parser.json.images && !parser.json.skins);
    const poses = humanPoses(scene);
    assert.equal(poses.Male.size,65);
    assert.equal(poses.Female.size,65);
    assert.ok(poses.Male.get('clavicle_l').world.angleTo(poses.Female.get('clavicle_l').world) > .001);
    const records = human.clips.filter(c => c.pack === pack);
    assert.deepEqual(animations.map(c => c.name),records.map(c => c.name));
    for (const [i,clip] of animations.entries()) {
      assert.ok(records[i].label && clip.duration === records[i].duration && clip.duration > 0,clip.name);
      assert.ok(clip.tracks.some(t => t.name === 'Head.quaternion'));
      for (const {gender,rest} of targets) {
        const action = retargetClip(clip,poses[gender],rest);
        assert.equal(action.tracks.length,clip.tracks.length,clip.name);
        assert.ok(action.tracks.every(t => t.values.every(Number.isFinite)),clip.name);
      }
    }
  }
});

preview('重定向保留骨长，六种体型通用动作的三处挂点偏差均小于 1 毫米', async t => {
  const raw = getMaterialRoot();
  const library = await load(path.join(raw,'动作/UAL1.glb'));
  const source = bindPose(library.scene);
  const player = await load(humanDir+'player.glb');
  const sources = humanPoses(player.scene);
  const imported = new Map(human.clips.filter(c => c.game).map(c => [c.game,c.name]));
  assert.equal(imported.size,18);
  let max = 0;
  for (const body of equipment.bodies) {
    const {scene} = await load(path.join(raw,'人物/体型/',body.id + '_FullBody.glb'));
    const reference = await load(directory + body.file);
    const target = bindPose(scene);
    for (const name of Object.keys(body.sockets)) gameSocket(scene,body,name);
    for (const name of [...imported.keys(),'Jog_Fwd_Loop','Pistol_Shoot']) {
      const id = imported.get(name);
      const a = id ? retargetClip(player.animations.find(c => c.name === id),sources[body.id.split('_')[1]],target)
        : retargetClip(library.animations.find(c => c.name === name),source,target);
      const b = reference.animations.find(c => c.name === name);
      assert.ok(a.tracks.every(t => t.name.endsWith('.quaternion') || /^(root|pelvis)\.position$/.test(t.name)));
      const mixer = new AnimationMixer(scene), game = new AnimationMixer(reference.scene);
      mixer.clipAction(a).play();
      game.clipAction(b).play();
      for (const time of [0,.15,.36,.48,.6]) {
        // 游戏烘焙时对齐原事件长度，图鉴保留源时间轴。比较同一进度。
        mixer.setTime(time*a.duration/b.duration);
        game.setTime(time);
        for (const socket of Object.keys(body.sockets)) {
          const point = root => root.getObjectByName(socket).getWorldPosition(new Vector3());
          const error = point(scene).distanceTo(point(reference.scene));
          max = Math.max(max,error);
          assert.ok(error < .001,[body.id, name, time, socket, error].join(' '));
        }
      }
      mixer.stopAllAction();
      game.stopAllAction();
    }
  }
  t.diagnostic('最大挂点误差 ' + (max * 1000).toFixed(4) + ' 毫米');
});

preview('六种体型卸下鞋靴后，裤脚与小腿之间保留膝盖以下的原面', async () => {
  for (const body of characterIds) {
    const look = professionLook(config,'shield',{body,gear:{feet:'',hands:''}});
    const model = await dress(look);
    const layers = {};
    model.root.traverse(node => { if (node.isSkinnedMesh) layers[node.material.name] = node; });
    const {Skin,Pants,Boots,UpperSleeves} = layers;
    assert.ok(!Pants.material.visible && Boots.material.visible && UpperSleeves.material.visible);
    const knee = model.root.getObjectByName('calf_l').getWorldPosition(new Vector3()).y;
    const points = Pants.geometry.attributes.position;
    const visible = new Set(Skin.geometry.index.array);
    const midCalf = [...Pants.geometry.index.array].filter(i => points.getY(i) < knee * .85);
    assert.ok(midCalf.length && midCalf.every(i => visible.has(i)),body);
    model.dispose();
  }
});

preview('军衔套装分档试穿，散件没有光环，大元帅金粒、肩饰、钢锭可重复预览', async () => {
  for (const kind of Object.keys(classIds)) {
    const {role} = professionLook(config,kind);
    const plain = await dress(professionLook(config,kind,{ gear:role.series.at(-1).items }));
    assert.equal(plain.root.children.some(c => c.name.startsWith('set_glow_')),false);
    plain.dispose();
    const { shoulders, belt, head } = role.sets.at(-1).items;
    const partial = await dress(professionLook(config,kind,{ gear:{ shoulders, belt, head } }));
    assert.equal(partial.root.children.some(c => c.name.startsWith('set_glow_')),false);
    partial.dispose();
    for (const set of role.sets) {
      const look = professionLook(config,kind,{ gear:set.items });
      const model = await dress(look,equipment.steel);
      assert.ok(model.root.getObjectByName('military_steel'));
      const glow = model.root.getObjectByName('set_glow_' + set.id);
      assert.equal(!!glow,set.tier > 1);
      for (const slot of ['chest','shoulders','belt']) {
        const part = model.root.getObjectByName(set.items[slot]);
        assert.ok(part.children.some(c => c.material?.userData?.militaryTier === set.tier));
        assert.equal(look.gear[slot].countsForSet,slot === 'chest');
      }
      if (set.tier === 7) {
        assert.equal(set.rank, '大元帅');
        assert.equal(look.gear.chest.style,'黑金');
        const particles = glow.children.filter(c => c.isSprite);
        assert.equal(particles.length,20);
        assert.equal(glow.children.filter(c => c.isMesh).length,2);
        model.sample(.15);
        const y = particles[0].position.y;
        model.sample(.55);
        assert.notEqual(particles[0].position.y,y);
        model.sample(.15);
        assert.equal(particles[0].position.y,y);
      }
      model.dispose();
    }
  }
});

preview('青铜镐、钢镐和伐木斧预览复用六种游戏骨架，拖动时间轴不漂移', async () => {
  for (const body of characterIds) for (const skill of ['pickaxe_bronze','pickaxe_steel','logging_axe','split_wood']) {
    const look = professionLook({...config,miningPreview:true,forestPreview:true},'bow',{body,skill});
    assert.equal(look.action.id, skill);
    const {root,duration,sample,dispose} = await dress(look);
    assert.equal(duration,4);
    assert.ok(!root.getObjectByName(look.ids.mainHand));
    const grip = t => {
      sample(t);
      const tool = root.getObjectByName(skill);
        const axe = skill==='logging_axe' || skill==='split_wood';
        for (const [id,x,y] of [['Shield_L',-.036,-.245],['Weapon_R',.003,.005]]) {
          const hand = root.getObjectByName(id).getWorldPosition(new Vector3());
          assert.ok(tool.worldToLocal(hand).distanceTo(new Vector3(axe ? x : 0,y,0)) < .005, body+' '+skill+' '+id);
        }
      return tool.getWorldPosition(new Vector3());
    };
    const raised = grip(.56);
      grip(.82);
      const block = root.getObjectByName('SplittingBlock');
      assert.equal(!!block,skill==='split_wood');
      if (block) {
        const billet = block.children[1];
        billet.updateWorldMatrix(true,true);
        const bounds = new Box3().setFromObject(billet,true);
        const top = bounds.getCenter(new Vector3());
        top.y = bounds.max.y;
        const tip = root.getObjectByName(skill).localToWorld(AXE_TIP.clone());
        assert.ok(tip.distanceTo(top)<.001,body+' 斧刃偏离木段顶面 '+tip.distanceTo(top));
        grip(.86);
        assert.ok(Math.abs(billet.rotation.x)>.01);
        grip(.54);
        assert.equal(billet.rotation.x,0);
      }
    assert.ok(raised.distanceTo(grip(2.85)) > .2);
    assert.ok(raised.distanceTo(grip(.56)) < 1e-5);
    dispose();
  }
});

preview('远景切换在原动作帧上完成，保留职业挂点、衣物遮盖和所有原始顶点属性', async () => {
  const { simplifyPlayer } = await import('../src/lib/playerLodSimplify.ts');
  const was = globalThis.Worker;
  globalThis.Worker = class {
    terminate() {}
    async postMessage(job) { this.onmessage({ data: await simplifyPlayer(job) }); }
  };
  try {
    for (const kind of ['shield','bow','staff','mail']) {
      const model = await dress(professionLook(config,kind,{ gear:{ feet:'', hands:'' } }));
      model.sample(model.duration/2);
      const meshes = [];
      model.root.traverse(m => { if (m.isSkinnedMesh) meshes.push([m,m.geometry,m.visible]); });
      const hand = model.root.getObjectByName('hand_l');
      const before = hand.getWorldPosition(new Vector3());
      let note = model.previewLod(true);
      for (let i=0; i<100 && note === '正在准备远景'; i++) {
        await new Promise(r => setTimeout(r,5));
        note = model.previewLod(true);
      }
      assert.match(note,/身体与护甲 \d+ → \d+ 面/);
      assert.ok(meshes.some(([m,g]) => m.geometry !== g));
      assert.ok(meshes.every(([m,g]) => m.geometry.attributes.position === g.attributes.position &&
        m.geometry.attributes.skinWeight === g.attributes.skinWeight));
      assert.ok(before.equals(hand.getWorldPosition(new Vector3())));
      model.previewLod(false);
      assert.ok(meshes.every(([m,g,v]) => m.geometry === g && m.visible === v));
      model.previewLod(true);
      model.dispose();
    }
  } finally {
    if (was === undefined) delete globalThis.Worker;
    else globalThis.Worker = was;
  }
});

// 同一件银狼卫会被不同性别共享。图鉴不得把一位角色的肩宽写入缓存模型。
function checkShoulders(part, body, item) {
  const ref = (body.type === 'teen' && item.teenWorn || item.worn)[body.sex];
  const source = models.get('@preview/' + ref.file).scene.getObjectByName(ref.parts[0]);
  let raw;
  source.traverse(node => { if (node.isSkinnedMesh && node.name === part.name) raw = node; });
  assert.ok(raw, item.id + ' 原件');
  const { bones, boneInverses } = part.skeleton;
  const adjusted = [];
  for (const [index, bone] of bones.entries()) {
    if (!/^(clavicle|upperarm)_[lr]$/.test(bone.name)) continue;
    if (!boneInverses[index].equals(raw.skeleton.boneInverses[index])) adjusted.push(bone.name);
  }
  const expected = body.sex !== 'female' ? [] : part.name === 'Outfit_shoulders'
    ? ['clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r'] : ['upperarm_l', 'upperarm_r'];
  assert.deepEqual(adjusted.sort(), expected, body.id + ' ' + item.id);
}

preview('52 套成年防具逐套装配，常规与健壮男女使用对应模型，少年沿用原版', async () => {
  const published = JSON.parse(fs.readFileSync('generated/armor-v1.json'));
  const expected = new Map(published.sets.map(s => [s.id,s]));
  const items = new Set();
  const used = new Set();
  let looks = 0;
  for (const kind of Object.keys(classIds)) {
    const {role} = professionLook(config,kind);
    for (const design of [...role.series,...role.sets]) {
      const rule = expected.get(design.id);
      assert.equal(rule.role,role.id);
      assert.deepEqual(design.items,rule.items);
      for (const id of characterIds) {
        const look = professionLook(config,kind,{body:id,gear:design.items});
        const {body,gear,action} = look;
        const teen = body.type === 'teen';
        const file = '@preview/' + body.sex + '_' + rule.code + '.glb';
        const paths = [...modelPaths(body,gear,action)];
        assert.equal(paths.filter(p=>p===file).length,teen ? 0 : 1);
        assert.equal(paths.some(p=>p.endsWith('_fit.glb')),body.sex==='female' && !teen);
        assert.equal(paths.some(p=>p.startsWith('@preview/hair_')),!teen && rule.hair);
        if (!teen) used.add(file);
        assert.equal(gear.feet.heel,rule.heel);
        const instance = await dress(look);
        try {
          instance.sample(instance.duration*.31);
          instance.root.updateMatrixWorld(true);
          if (!teen) {
            assert.equal(instance.root.getObjectByName('Eyebrows')?.material.visible, rule.face, id+' '+rule.code+' 眉毛');
            assert.equal(instance.root.getObjectByName('Eyes')?.material.visible, rule.face, id+' '+rule.code+' 眼睛');
          }
          const center = new Vector3();
          const span = helmetFrame(instance.root,center);
          assert.ok(span > 0 && span < 1.2, id+' '+rule.code+' 头部画幅');
          for (const [slot,key] of Object.entries(design.items)) {
            items.add(key);
            const node = instance.root.getObjectByName(key);
            assert.ok(node?.children.length,key);
            const part = node.children[0];
            if (slot === 'shoulders') checkShoulders(part,body,gear.shoulders);
            if (slot === 'head') {
              // 镜头垂直视角 36°，绕目标任意方向旋转时，外接球仍在画幅内。
              const point = new Vector3();
              const radius = span * Math.cos(Math.PI/10) / 2;
              let max = 0;
              for (let i=0; i<part.geometry.attributes.position.count; i++) {
                part.getVertexPosition(i,point).applyMatrix4(part.matrixWorld);
                max = Math.max(max,point.distanceToSquared(center));
              }
              assert.ok(max <= radius*radius,id+' '+rule.code+' 头部边缘超出画面');
            }
            assert.equal(part.material.name === 'RRA_Armor',!teen,key);
            if (!teen) {
              assert.equal(part.name,'Outfit_'+slot);
              assert.ok(part.skeleton.bones.every(b=>instance.root.getObjectByName(b.name) === b));
              const point = part.getVertexPosition(0,new Vector3()).applyMatrix4(part.matrixWorld);
              assert.ok(Number.isFinite(point.length()) && point.length()<5, key);
            }
          }
        } finally { instance.dispose(); }
        looks++;
      }
    }
  }
  assert.equal(looks,312);
  assert.equal(used.size,104);
  assert.equal(items.size,364);
});
preview('装配数据不允许错版、错部件、错图标或异常跟高', () => {
  for (const change of [
    gear=>{gear.worn.female.file=gear.worn.male.file;},
    gear=>{gear.worn.male.parts=['Outfit_chest'];},
    gear=>{gear.teenWorn.female.file=gear.worn.female.file;},
    gear=>{gear.heel=12;},
    gear=>{gear.icon.file='armor-CW1-head.webp';},
  ]) {
    const value = structuredClone(equipment);
    const gear = value.items.find(i=>i.slot==='feet' && i.armor==='MM6');
    change(gear);
    assert.throws(()=>validateEquipment(value),/职业装配数据错误/);
  }
});

preview('两款成年女体卸盔后按游戏默认发型显示，封闭头盔仍按物品规则遮发', async () => {
  for (const id of ['Regular_Female','Superhero_Female']) {
    const look = professionLook(config,'mail',{body:id,gear:{head:''}});
    const {body,gear,action} = look;
    assert.equal(gear.head,undefined);
    const paths = modelPaths(body,gear,action);
    assert.ok(paths.includes('@preview/'+body.fit));
    assert.ok(paths.includes('@preview/hair_long.glb'));
    const outfit = await dress(look);
    try {
      outfit.sample(.2);
      const socket = outfit.root.getObjectByName('Hair_female');
      assert.ok(socket?.children.some(child=>child.getObjectByName('Hair_Long')));
    } finally {
      outfit.dispose();
    }
    const head = equipment.items.find(i=>i.slot==='head' && i.worn?.female.covers.includes('Skin'));
    assert.ok(head);
    const helmet = { ...gear, head };
    assert.ok(!modelPaths(body,helmet,action).includes('@preview/hair_long.glb'));
  }
});
