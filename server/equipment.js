import { characterIds } from './characters.js';
import { armorSlots, armorIcon, armorModel } from './armor-files.js';
import armorManifest from '../generated/armor-v1.json' with { type:'json' };
import legacy from '../scripts/outfit-catalog.json' with { type:'json' };
import { equipmentFiles, equipmentIcons } from './preview-files.js';

const roles = ['adventurer','knight','mage','archer'];
const suitSlots = ['head','chest','hands','legs','feet'];
const armor = [...suitSlots,'shoulders','belt'];
const designByItem = new Map(armorManifest.sets.flatMap(set => armorSlots.map(slot => [set.items[slot],set])));
const coverage = { chest:['Shirt'],hands:['UpperSleeves','LowerSleeves','Hands'],legs:['Pants'],feet:['Boots'] };
const match = (a,b) => Array.isArray(a) && a.length === b.length && b.every((s,i) => s === a[i]);
const numbers = (value, n) => value?.length === n && Array.isArray(value) && value.every(Number.isFinite);

// 不接受清单指定的 URL、任意文件或越职业的初始搭配。
export function validateEquipment(data) {
  const check = (ok, key) => { if (!ok) throw Error('职业装配数据错误 ' + key); };
  check(data.version === 2 && data.items.length === 565 && data.bodies.length === 6 && data.classes.length === 4, '清单');
  check(data.steel?.file === 'item_refined_iron.glb' && data.steel.icon === 'advanced-items.webp' &&
    numbers(data.steel.tint,3) && data.steel.id === 'military_steel', '军用钢锭');
  const files = new Set(equipmentFiles);
  const known = file => files.has(file) && file.endsWith('.glb');
  for (const id of characterIds) {
    const body = data.bodies.find(b => b.id === id);
    check(body && known(body.file) && body.scale > 0 && numbers(body.quiver.position,3), id);
    const expected = body.sex === 'female' && body.type !== 'teen'
      ? (body.type === 'regular' ? 'human_female_regular_fit.glb' : 'human_female_fit.glb') : undefined;
    check(body.fit === expected && (!expected || known(expected)), id + ' 体型');
    for (const name of ['Weapon_R','Pistol_R','Shield_L']) {
      const socket = body.sockets[name];
      check(numbers(socket.position,3) && numbers(socket.rotation,4), name);
    }
  }
  const ids = new Map();
  let authored = 0;
  for (const item of data.items) {
    const {id, slot, classes, icon, file, worn} = item;
    check(/^[a-z][a-z0-9_]+$/.test(id) && !ids.has(id) && classes.length && classes.every(c => roles.includes(c)) &&
      equipmentIcons.includes(icon.file) && numbers(item.tint,3), id);
    const design = designByItem.get(id);
    if (design) {
      authored++;
      check(item.armor === design.code && design.items[slot] === id && classes.includes(design.role) &&
        (design.code[0] === 'C' ? item.series : item.set) === design.id &&
        icon.file === armorIcon(design.code,slot) && icon.index === undefined && item.teenWorn &&
        item.hair === (slot === 'head' ? design.hair : undefined) && item.heel === (slot === 'feet' ? design.heel : undefined),id);
    } else check(!item.armor && !item.teenWorn && !item.hair && !item.heel && !icon.file.startsWith('armor-'), id);
    const guard = id.startsWith('wolf_guard_');
    if (guard) check(armor.includes(slot) && id === 'wolf_guard_' + slot && item.material === 'mail' &&
      classes.length === 1 && classes[0] === 'adventurer' && icon.file === id + '.webp', id);
    if (armor.includes(slot)) {
      if (item.set) check(item.countsForSet === suitSlots.includes(slot), id);
      for (const sex of ['male','female']) {
        const ref = worn[sex];
        if (design) {
          const covers = slot === 'head' ? design.hair ? [] : design.face ? ['Hair'] : ['Skin','Eyes','Hair'] : coverage[slot] || [];
          check(known(ref.file) && ref.file === armorModel(design.code,sex) &&
            match(ref.parts,['Outfit_'+slot]) && match(ref.covers,covers),id);
        }
        // 少年使用图鉴维护的原分件。未换版的装备也要保持原有材质和节点对应关系。
        const base = design ? item.teenWorn[sex] : ref;
        const kind = legacy.armor[item.material];
        check(kind && base && known(base.file),id);
        const style = slot === 'head' ? kind.headStyle : slot === 'shoulders' ? kind.shoulderStyle : kind.style;
        const part = !guard && slot === 'shoulders' ? kind.shoulderParts[item.tier >= 2 ? 1 : 0] : slot;
        check(base.file === (guard ? 'wolf_guard.glb' : sex+'_'+style+'.glb') &&
          match(base.parts,['Outfit_'+part]) && match(base.covers,guard && slot === 'head' ?
            ['Skin','Eyes','Hair'] : coverage[slot] || []),id);
        if (slot === 'shoulders' || slot === 'belt') check(ref.covers.length === 0 && item.set !== 'scavenger', id);
      }
    } else {
      check(known(file) && file.startsWith('item_') && (slot === 'offHand' ? item.kind === 'shield' :
        slot === 'mainHand' && numbers(item.scales,6) && Number.isFinite(item.held.grip) && item.held.scale > 0) &&
        ['Weapon_R','Pistol_R','Shield_L'].includes(item.socket), id);
      if (item.motion) check(numbers(item.motion.position,3) && numbers(item.motion.rotation,4) && item.motion.scale > 0, id);
    }
    ids.set(id, item);
  }
  check(authored === 364 && authored === designByItem.size, '职业装与军装七部位');
  check(armor.every(slot => ids.has('wolf_guard_' + slot)), '银狼卫七件');
  for (const role of roles) {
    const group = data.classes.find(c => c.id === role);
    const allowed = (id, slot) => ids.get(id)?.slot === slot && ids.get(id).classes.includes(role);
    check(group?.sets.length === 7 && group.series.length === 6 &&
      group.start.every((id,i) => allowed(id, i ? 'offHand' : 'mainHand')) &&
      group.series.every(series => Object.keys(series.items).length === armor.length && armor.every(slot => allowed(series.items[slot], slot) &&
        ids.get(series.items[slot]).series === series.id && !ids.get(series.items[slot]).set)) &&
      group.sets.every((set,i) => set.tier === i+1 && set.id === 'mil_' + role + '_' + set.tier &&
        Number.isInteger(set.requiredRank) && set.requiredRank >= 0 && set.requiredRank <= 15 &&
        typeof set.rank === 'string' && set.rank && Object.keys(set.items).length === armor.length && armor.every(slot => {
          const item = ids.get(set.items[slot]);
          return allowed(set.items[slot], slot) && item.set === set.id && item.tier === set.tier &&
            !item.series && item.rank === set.rank && item.requiredRank === set.requiredRank &&
            item.requiredLevel === set.requiredLevel && item.style;
        })), role);
  }
  return data;
}

// 同一原件可对应多阶或多个职业。用途以实际物品和专用动作判定，不能用目录名推断是否能拿在手上。
export function indexEquipment(config, files, labels) {
  const handSources = new Set(labels.handSources);
  const items = config.equipment?.items || [];
  const variants = new Set((config.axeLibrary?.variants || []).filter(v => !/\/Pickaxe_/.test(v.path)).map(v => v.path));
  const wearables = new Set([...config.parts,...config.outfits].map(p => p.path));
  for (const file of files) {
    if (file.kind !== 'model') continue;
    const keys = file.keys || [];
    if (wearables.has(file.path)) {
      file.usage = 'clothing';
      // 旧对照表中的套装 ID 曾指向别的模型。保留原件名称，按现用模型和节点重建物品关联。
      const sources = labels.outfitSources[file.path];
      const matches = sources ? items.filter(i => i.worn && Object.values(i.teenWorn || i.worn).some(ref =>
        ref.parts.some(part => sources[ref.file]?.includes(part)))) : [];
      file.professions = [...new Set(matches.flatMap(i => i.classes))];
      if (matches.length) {
        const nodes = Object.entries(sources).flatMap(([model,parts]) => [...parts,'outfits-v2/' + model]);
        file.keys = [...new Set([...nodes, ...keys.filter(k => k === '战士锁甲'), ...matches.map(i => i.id)])];
        file.names = [...new Set([...file.names.slice(0,1), ...matches.map(i => i.name)])];
      }
    } else if (file.pack === '人物') file.usage = 'character';
    else if (/^(装备|道具)\//.test(file.path) || variants.has(file.path)) {
      if (!variants.has(file.path) && !handSources.has(file.path)) {
        file.usage = 'prop';
        continue;
      }
      const matches = items.filter(i => i.file && keys.includes(i.id));
      const special = variants.has(file.path);
      const tier = Number(keys.find(k => /^bow_[1-7]$/.test(k))?.slice(4));
      const regular = matches.find(i => i.classes.includes('knight')) || matches.find(i => i.id === keys[0]) || matches[0];
      const shield = /^Shield_/.test(file.stem) && keys.some(k => /^shield_\d+$/.test(k));
      file.usage = 'weapon';
      file.professions = [...new Set([...matches.flatMap(i => i.classes), ...(special ? ['adventurer'] : [])])];
      if (!regular && !special && !shield) continue;
      config.handItems.push({ path:file.path, pack:file.path.split('/')[1], name:file.stem, shield,
        itemId:regular?.id, bowTier:tier || undefined, dedicated:special && !regular });
    }
  }
  config.handItems.sort((a,b) => a.name.localeCompare(b.name));
}
