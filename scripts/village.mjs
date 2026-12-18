/** 门扇和墙洞是独立构件。敞开的木窗板搭配木框玻璃窗，昼夜改变玻璃的自发光和透光率。 */
export const windowParts = ['WindowShutters_Wide_Flat_Open', 'Window_Wide_Flat1']
  .map(name => ({ name, source: '村庄/门窗/' + name + '.glb' }));
