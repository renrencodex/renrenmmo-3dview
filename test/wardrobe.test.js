import assert from 'node:assert/strict';
import test from 'node:test';
import { actionList, currentMotion, equip, fitBody, newLook } from '../src/lib/wardrobe.js';

const male = { id:'Regular_Male',gender:'Male',teen:false };
const female = { id:'Regular_Female',gender:'Female',teen:false };
const part = (gender,variant) => ({ gender,variant,path:gender + '/' + variant,slot:'Acc',style:'Knight' });
const config = {
  characters:[male,female], parts:[part('Male','Acc_Pauldron_Round'),part('Female','Acc_Pauldrons_Round')],
  hair:[], outfits:[], handItems:[{ path:'shield.glb',shield:true }],
  staffLibrary:{ rigs:{ Regular_Male:{} }, variants:[{ path:'staff.glb' }], actions:[{ name:'Staff_Run',loop:true }] },
  animationLibrary:{ clips:['Idle_Loop'] },
};

test('切换体型时适配同款肩甲，保留盾牌，未支持的动作回到待机', () => {
  const original = equip(config,newLook(config),'shield.glb');
  original.animation = 'Staff_Run';
  assert.equal(currentMotion(config,original).variant.path,'staff.glb');
  assert.equal(actionList(config,original.id).length,2);
  const { look,removed } = fitBody(config,original,female);
  assert.deepEqual(look.selection.accessories,['Female/Acc_Pauldrons_Round']);
  assert.equal(look.selection.leftHand,'shield.glb');
  assert.equal(look.animation,'Idle_Loop');
  assert.deepEqual(removed,['动作']);
  assert.equal(original.animation,'Staff_Run');
});

test('分享搭配只能恢复当前索引中兼容的路径', () => {
  const supplied = { animation:'invalid',staffPath:'x',selection:{ slots:{ Body:'not-in-catalog' },
    hair:'missing', rightHand:'shield.glb', leftHand:'../other', accessories:['x','Male/Acc_Pauldron_Round','Male/Acc_Pauldron_Round'] } };
  const { look } = fitBody(config,supplied,male);
  assert.deepEqual(look.selection,{ style:'',slots:{},hair:'',rightHand:'',leftHand:'',accessories:['Male/Acc_Pauldron_Round'] });
  assert.equal(look.staffPath,'');
});

test('人物动作可与同名通用动作共存，换体型后保持选择与循环偏好', () => {
  const human = { name:'Human_Interact', label:'交互', loop:true, duration:2.5, path:'@animations/Human/player.glb' };
  const data = { ...config, humanLibrary:[human], animationLibrary:{ clips:['Idle_Loop','Interact'] } };
  const options = actionList(data,male.id);
  assert.equal(options.filter(c => c.name.endsWith('Interact')).length,2);
  assert.equal(options.find(c => c.name === human.name).group,'人物动作');
  const {look} = fitBody(data,{...newLook(data,male),animation:human.name},female);
  assert.equal(currentMotion(data,look).human,human);
  assert.equal(currentMotion(data,look).loop,true);
  assert.equal(currentMotion(data,{...look,loop:false}).loop,false);
});

test('通用动作默认按列表标识单次或循环，手动切换优先', () => {
  const data = { ...config, animationLibrary:{ clips:['Idle_Loop','Celebration'] } };
  for (const action of actionList(data,male.id)) {
    const look = { ...newLook(data), animation:action.name };
    assert.equal(currentMotion(data,look).loop,action.loop);
    assert.equal(currentMotion(data,{ ...look, loop:!action.loop }).loop,!action.loop);
  }
});

test('健壮体型试穿衣服、部件和发型时保留骨架，跨性别试穿优先同系列', () => {
  const bodies = [male,female].map(body => ({ ...body, id:'Superhero_' + body.gender }));
  const data = {
    ...config, characters:[male,female,...bodies],
    outfits:bodies.map(({ gender }) => ({ gender, path:gender + '/Knight', style:'Knight' })),
    hair:bodies.map(({ gender }) => ({ gender, teen:false, path:gender + '/hair', name:'Hair' })),
  };
  for (const body of bodies) {
    let look = newLook(data,body);
    for (const set of [data.hair,data.outfits,data.parts]) {
      look = equip(data,look,set.find(item => item.gender === body.gender).path);
      assert.equal(look.id,body.id);
    }
    assert.equal(look.selection.hair,body.gender + '/hair');
    const other = bodies.find(item => item.gender !== body.gender);
    assert.equal(equip(data,look,other.gender + '/Knight').id,other.id);
  }
});

test('旧搭配过滤背包物品、矿镐、仅限职业预览的弓和仅限持物动作的装备', () => {
  const data = { ...config, handItems:[...config.handItems,{path:'bow',bowTier:3,shield:false},{path:'axe',dedicated:true,shield:false}] };
  for (const path of ['potion','道具/工具/Pickaxe_Bronze.glb','bow','axe']) {
    const look = newLook(data);
    look.selection.rightHand = path;
    assert.equal(fitBody(data,look,male).look.selection.rightHand,'');
  }
  const original = newLook(data);
  assert.equal(equip(data,original,'potion'),original);
  assert.equal(equip(data,original,'axe').animation,'Axe_2H_Idle');
});
