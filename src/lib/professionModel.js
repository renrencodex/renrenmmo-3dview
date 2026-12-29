import { bagIdleClips, femaleShoulderFit, fitArmorMotion, freeHandIdle } from './armorMotion.ts';
import { professionLod } from './professionLod.js';
import { splittingBlock, woodContact } from './forestScene.ts';
import { seamPoint } from './isleOre.ts';
import { MiningSwing, STRIKE_TIME, strikeNumber } from './miningPose.ts';
import { MilitaryGlow } from './militaryGlow.ts';
import { MILITARY_STYLES } from './militaryStyles.ts';
import { AnimationMixer, Box3, Color, Group, LoopOnce, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { makeArmor, handModel, mountQuiver, shieldFingers } from './equipmentFit.js';
import { BOW_FLIGHT_MS, mountBowRelease, ProfessionPose } from './professionPose.ts';
import { skinSeams } from './skinSeams.ts';
import { skillSeconds } from './professions.js';
import { gameSideStep, runGait } from './gameGait.js';
import { WolfMantle } from './wolfMantle.ts';

const preview = file => '@preview/' + file;

// 时间轴允许直接跳到飞行中或倒放。预先用同一套骨骼动作求每次松弦的位置。
function previewShots(root, bow, action, samplePose) {
  const anchor = mountBowRelease(bow);
  const { cycleMs, count, releaseMs } = action.shot;
  const releases = Array.from({ length:count }, (_, i) => {
    samplePose((i*cycleMs + releaseMs)/1000);
    return root.worldToLocal(anchor.getWorldPosition(new Vector3()));
  });
  const effect = new Group();
  effect.name = 'BowFlight';
  root.add(effect);
  const geometry = new SphereGeometry(action.pose === 'powerShot' ? .065 : .043, 12, 8);
  const trails = (action.pose === 'multiShot' ? [0,-.78,.78] : [0]).map(x => ({
    end:new Vector3(x,1.16,2.6),
    dots:Array.from({ length:7 }, (_,i) => {
      const dot = new Mesh(geometry, new MeshBasicMaterial({ color:i ? 0x4de194 : 0xfff5ae }));
      dot.scale.setScalar(1 - i*.1);
      effect.add(dot);
      return dot;
    }),
  }));
  const point = new Vector3();
  return {
    dispose:() => geometry.dispose(),
    sample(time) {
      const ms = time*1000, index = Math.min(count-1,Math.floor(ms/cycleMs));
      const t = (ms - index*cycleMs - releaseMs) / BOW_FLIGHT_MS;
      effect.visible = t < 1;
      if (!effect.visible) return;
      const start = t < 0 ? root.worldToLocal(anchor.getWorldPosition(point)) : releases[index];
      for (const { end,dots } of trails) dots.forEach((dot,i) => {
        dot.visible = !i || t > (i-1)*.05;
        if (dot.visible) dot.position.lerpVectors(start,end,Math.max(0,t-i*.05));
      });
    },
  };
}

// 装配引用来自游戏导出表，加载与挂载始终走同一套选择逻辑。
function clothingFor(body,item) {
  return body.type === 'teen' && item.teenWorn ? { ...item, worn:item.teenWorn } : item;
}

function crownHair(body,gear) {
  if (body.type === 'teen') return;
  // 适配女体的发型与游戏一样单独挂在头骨上。卸下头饰后恢复默认发型。
  if (!gear.head && body.sex === 'female' && body.fit) return 'hair_long.glb';
  if (!gear.head?.hair) return;
  return body.sex === 'female' ? 'hair_long.glb' : 'hair_simple-parted.glb';
}

export function modelPaths(body, gear, action, steel) {
  const paths = new Set([preview(body.fit || body.file)]);
  const hair = crownHair(body,gear);
  if (hair) paths.add(preview(hair));
  for (const item of Object.values(gear)) paths.add(preview(clothingFor(body,item).worn?.[body.sex].file || item.file));
  if (gear.mainHand?.kind === 'bow') paths.add(preview('quiver.glb'));
  if (steel) paths.add(preview(steel.file));
  if (action.tool) paths.add(preview(action.tool));
  if (action.id==='split_wood') paths.add(preview('item_wood_log.glb'));
  if (action.rig) paths.add(action.rig.path);
  return [...paths];
}

function copyMaterials(root, hidden = new Set()) {
  root.traverse(node => {
    if (!node.isMesh) return;
    const copy = material => {
      const next = material.clone();
      // 眉毛和发型均叫 Hair。遮头发时，眉毛跟眼睛一起判断是否可见。
      const layer = node.name === 'Eyebrows' && material.name === 'Hair' ? 'Eyes' : material.name;
      next.visible = material.name === 'Skin' || !hidden.has(layer);
      if (/^(Skin|Shirt|UpperSleeves|LowerSleeves|Hands|Pants|Boots)$/.test(material.name)) {
        next.color.setHex(0xeccfb8);
        next.metalness = 0;
      }
      return next;
    };
    node.material = Array.isArray(node.material) ? node.material.map(copy) : copy(node.material);
    if (node.isSkinnedMesh) node.frustumCulled = false;
  });
}

// 待全部文件就绪后再替换上一个完整实例。换装时保留源 GLB，实例只拥有自己的骨架和材质。
export function dressProfession(models, body, gear, action, steel) {
  const source = file => models.get(preview(file));
  const human = source(body.fit || body.file);
  const root = clone(human.scene);
  const armor = Object.values(gear).filter(i => i.worn).map(i => clothingFor(body,i));
  const hidden = new Set(armor.flatMap(i => i.worn[body.sex].covers));
  copyMaterials(root,hidden);
  const seams = skinSeams(root);
  seams?.update(hidden);
  const mixer = new AnimationMixer(root);
  let glow, shots, lod;
  function dispose() {
    shots?.dispose();
    glow?.dispose();
    mixer.stopAllAction();
    mixer.uncacheRoot(root);
    root.removeFromParent();
    lod?.dispose();
    seams?.dispose();
    root.traverse(node => {
      node.skeleton?.dispose();
      if (node.material) for (const material of [node.material].flat()) material.dispose();
    });
  }
  try {
    const hairstyle = crownHair(body,gear);
    if (hairstyle) {
      const anchor = root.getObjectByName('Hair_' + body.sex);
      if (!anchor) throw Error('人物缺少发型挂点 '+body.id);
      const hair = source(hairstyle).scene.clone();
      copyMaterials(hair);
      hair.traverse(n => {
        if (n.isMesh) for (const mat of [n.material].flat()) mat.color?.setHex(0x52362d);
      });
      anchor.add(hair);
    }
    const clothing = [];
    for (const item of armor) {
      const group = makeArmor(root,source(item.worn[body.sex].file).scene,item,body.sex);
      if (body.sex === 'female' && item.slot === 'shoulders') {
        femaleShoulderFit(group, body.type)?.(hidden.has('Shirt'), hidden.has('UpperSleeves'));
      }
      clothing.push(group);
      root.add(group);
    }
    const mantle = gear.chest?.id === 'wolf_guard_chest' ? WolfMantle.bind(root) : undefined;
    const uniforms = armor.filter(item => item.style && item.countsForSet).sort((a,b) => b.tier - a.tier);
    const second = uniforms[1];
    if (second && MILITARY_STYLES[second.tier - 1].glow.layers) {
      glow = new MilitaryGlow(root, { set:second.set, tier:second.tier,
        pieces:uniforms.filter(i => i.tier >= second.tier).length, glow:MILITARY_STYLES[second.tier - 1].glow },root);
      glow.setForeground(true);
    }
    if (steel) {
      const prop = source(steel.file).scene.clone();
      copyMaterials(prop);
      prop.name = steel.id;
      prop.traverse(node => {
        if (node.material) for (const material of [node.material].flat())
          material.color?.multiply(new Color(...steel.tint));
      });
      const size = new Box3().setFromObject(prop).getSize(new Vector3());
      prop.scale.multiplyScalar(.35 / Math.max(size.x,size.y,size.z));
      const box = new Box3().setFromObject(prop), center = box.getCenter(new Vector3());
      prop.position.set(.54 - center.x,.02 - box.min.y,.32 - center.z);
      root.add(prop);
    }
    const library = action.rig ? models.get(action.rig.path) : human;
    const tool = action.tool && source(action.tool).scene.clone();
    const swing = tool && new MiningSwing(root);
    // 只展示木墩与待劈木段，省去火塘旁的柴垛。游戏木墩朝 -Z，预览角色朝 +Z。
    const block = action.id==='split_wood' && splittingBlock(
      {x:0,z:0,at:{x:0,z:0}},source('item_wood_log.glb').scene,new Group());
    if (block) {
      block.root.name = 'SplittingBlock';
      block.root.rotation.y = Math.PI;
      copyMaterials(block.root);
      root.add(block.root);
    }
    if (tool) {
      copyMaterials(tool);
      tool.name = action.id;
      root.add(tool);
    }
    let bow, hold;
    for (const item of tool ? [] : [gear.mainHand,gear.offHand].filter(Boolean)) {
      const mount = handModel(source(item.file).scene.clone(),item,body,action.rig?.scale);
      let socket = root.getObjectByName(item.socket);
      if (action.rig && item.motion) {
        const name = item.kind === 'staff' ? 'StaffSocket' : 'AxeSocket';
        const marker = library.scene.getObjectByName(name);
        socket = marker.clone(false);
        root.getObjectByName(marker.parent.name).add(socket);
      }
      socket.add(mount);
      if (item.kind === 'shield') hold = shieldFingers(root,socket.userData.shieldGripPose);
      if (item.kind === 'bow') {
        bow = mount;
        const bag = source('quiver.glb').scene.clone();
        copyMaterials(bag);
        mountQuiver(root,bag,body);
      }
    }
    const pose = new ProfessionPose(root);
    const idle = action.bagIdle ? bagIdleClips(human) : undefined;
    if (action.bagIdle && !idle) throw Error('背包预览缺少站姿分层');
    // 站姿可以比上身动作短，循环和拖动时间轴时均按自己的时长取样。
    if (idle) mixer.clipAction(idle.stance).play();
    const sequence = action.sequence.map(name => {
      const clip = idle ? idle.gestures.get(name) : library.animations.find(c => c.name === name);
      if (!clip) throw Error('缺少动作 ' + name);
      if (body.fit && !gear.mainHand && !gear.offHand && !tool && !action.rig)
        return freeHandIdle(clip, human.scene);
      const fitted = action.rig && body.fit ? fitArmorMotion(clip,library.scene,human.scene) : clip;
      return action.rig ? gameSideStep(fitted,body.id) : fitted;
    });
    const duration = tool ? 4 : action.shot ? action.shot.cycleMs*action.shot.count/1000 :
      skillSeconds[action.id] || sequence.reduce((sum,c) => sum + c.duration,0);
    let active;
    function samplePose(time) {
      swing?.restore();
      pose.restore();
      let index = 0, local = time;
      while (index < sequence.length - 1 && local >= sequence[index].duration) local -= sequence[index++].duration;
      const clip = sequence[index];
      if (active?.getClip() !== clip) {
        active?.stop();
        active = mixer.clipAction(clip).reset().setLoop(LoopOnce,1).play();
        active.clampWhenFinished = true;
      }
      active.paused = false;
      const position = tool || action.shot && clip.name.startsWith('Jog_') ? local % clip.duration : local;
      mixer.setTime(Math.max(0,Math.min(position,clip.duration - 1e-6)));
      if (action.pose || bow) {
        pose.start(action.pose || '');
        pose.apply(action.pose ? time : 1,root,bow);
      }
      if (swing) {
        const axe = action.tool==='logging_axe.glb';
        const tip = block ? block.point : axe ? woodContact({x:0,z:1.13,at:{x:0,z:0},treeHeight:5})
          : seamPoint({x:0,z:1.5,at:{x:0,z:0}});
        // 职业预览正面固定朝 +Z，游戏按落脚点朝向树或木墩。
        const point=root.localToWorld(new Vector3(0,tip.y,Math.hypot(tip.x,tip.z)));
        swing.apply(root,tool,time,{x:point.x,y:point.y,z:point.z,chop:tip.chop},axe);
        if (block) {
          // 按时间轴重算最近一次撞击，倒放或循环回起点时不残留上一击的晃动。
          const beat = strikeNumber(time);
          block.hit(beat ? (beat-1+STRIKE_TIME)*1000 : -Infinity);
          block.update(time*1000,false);
        }
      }
      if (mantle) {
        const running = runGait(clip.name) || clip.name === 'Jog_Free_Loop';
        mantle.sample(position / clip.duration, running ? 1 : 0, 0, clip.name);
      }
      hold?.();
    }
    if (bow && action.shot) shots = previewShots(root,bow,action,samplePose);
    function sample(time) {
      glow?.sample(time);
      samplePose(time);
      shots?.sample(time);
    }
    function previewLod(reduced) {
      if (reduced) lod ??= professionLod(root,clothing);
      return lod?.setReduced(reduced) ?? '';
    }
    return { root, duration, sample, previewLod, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
