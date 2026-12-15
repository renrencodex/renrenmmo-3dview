export const professions = { bow: '游侠', shield: '骑士', mail: '战士', staff: '法师' };
export const bowNames = ['白蜡短弓', '绿荫猎弓', '风语长弓', '暮影猎弓', '苍鹰之翼', '龙牙战弓', '裂隙追风弓'];
export const skills = {
  bow: { powerShot: '强力射击', flurry: '疾风连射', arrowRain: '箭雨', backstep: '后跃' },
  shield: { shieldBash: '盾击', taunt: '群体嘲讽', bastion: '神圣壁垒' },
};
export const sounds = {
  bow: ['bowString'], shield: ['shield', 'taunt', 'guard', 'block', 'shieldBreak'],
  mail: ['slash', 'heavy', 'battleFury', 'slam'], staff: ['spellCast', 'fireCast', 'iceCast', 'channel', 'burst'],
};
export function professionUrl(kind, extra = {}) {
  return '?' + new URLSearchParams({ view: 'professions', kind, ...extra });
}
