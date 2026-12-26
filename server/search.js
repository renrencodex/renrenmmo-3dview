import { bowNames, classIds, professions, professionUrl, skills } from '../src/lib/professions.js';

export function buildLinks(config, tracks) {
  const links = [];
  const add = (label, id, group, href) => links.push({ label, id, group, href });
  for (const [kind, label] of Object.entries(professions)) {
    add(label, kind, '职业装备', professionUrl(kind));
    for (const [id, name] of Object.entries(skills[kind] || {})) {
      add(name, id, label + '技能', professionUrl(kind, { skill: id }));
    }
  }
  bowNames.forEach((name, i) => add(name, 'bow_' + (i+1), '游侠装备', professionUrl('bow', { tier: i+1 })));
  const guard = config.equipment?.items.filter(i => i.id.startsWith('wolf_guard_'));
  if (guard?.length === 7) add('银狼卫 · 战士锁甲','wolf_guard','战士装备',
    professionUrl('mail',Object.fromEntries(guard.map(i => [i.slot,i.id]))));
  for (const item of config.equipment?.items || []) {
    if (/^bow_[1-7]$/.test(item.id)) continue;
    for (const [kind,role] of Object.entries(classIds)) {
      if (item.classes.includes(role)) add(item.name,item.id,professions[kind] + '装备',professionUrl(kind,{[item.slot]:item.id}));
    }
  }
  for (const action of [...(config.axeLibrary?.clips || []), ...(config.staffLibrary?.actions || []),
    ...(config.animationLibrary?.clips || []).map(name => ({ name, label: config.animationLibrary.labels[name] }))]) {
    add(action.label || action.name, action.name, '人物动作', '?' + new URLSearchParams({ motion: action.name }));
  }
  for (const t of tracks) add(t.title, t.id, t.category, '?' + new URLSearchParams({ view: 'audio', track: t.id }));
  return links;
}

const normalize = value => value.toLowerCase().replace(/[_\-\s]/g, '');
export function searchCatalog({ files, links }, params) {
  const scope = params.get('scope') || 'model';
  const pack = params.get('pack');
  const format = params.get('format');
  const usage = params.get('usage');
  const profession = params.get('profession');
  const path = params.get('path');
  const terms = (params.get('q') || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const match = text => terms.every(term => text.toLowerCase().includes(term) ||
    (normalize(term) && normalize(text).includes(normalize(term))));
  const recent = params.getAll('recent').slice(0, 20);
  const filtered = files.filter(file => {
    if (usage && (usage === 'equipment' ? !['weapon','clothing'].includes(file.usage) : file.usage !== usage)) return false;
    if (profession && !file.professions?.includes(profession)) return false;
    if (path) return file.path === path;
    if (recent.length && !recent.includes(file.path)) return false;
    if (scope !== 'all' && file.kind !== scope) return false;
    if (pack && file.pack !== pack) return false;
    if (format && file.extension !== format) return false;
    if (!terms.length && !pack && !recent.length && params.get('omitCollision') === '1' && file.pack === '碰撞体') return false;
    return !terms.length || match([file.path, ...(file.names || []), ...(file.keys || [])].join(' '));
  });
  if (recent.length) filtered.sort((a,b) => recent.indexOf(a.path) - recent.indexOf(b.path));
  else if (params.get('sort') === 'size') filtered.sort((a,b) => b.size - a.size);
  else if (params.get('sort') === 'name') filtered.sort((a,b) =>
    (a.names?.[0] || a.name).localeCompare(b.names?.[0] || b.name, 'zh-CN', { numeric:true }));
  const pageSize = Math.min(100, Math.max(1, parseInt(params.get('pageSize')) || 36));
  const page = Math.max(1, parseInt(params.get('page')) || 1);
  const start = (page - 1) * pageSize;
  const related = terms.length && !usage && !profession ? links.filter(link => match([link.label,link.id,link.group].join(' '))).slice(0,24) : [];
  return { total: filtered.length, page, pageSize, items: filtered.slice(start, start + pageSize), related };
}
