import test from 'node:test';
import assert from 'node:assert/strict';
import { create, spend } from '../engine.mjs';
import {
  people, personInfo, residents, relation, socialPage, socialNight, socialYears,
  socialSummary, bondUp, inheritSocial, heirInfo,
} from '../social.mjs';

const placeIds = ['home','farm','market','street','square','woods','river','tea'];
const free = overrides => create('许小满', 'free', {
  playerAge: true, npcAge: true, speed: 1,
  romance: false, birth: false, death: false, heir: false, ...overrides,
}, 7);
function next(s) {
  s.days++;
  s.minute = 420;
  s.energy = 100;
  return socialNight(s);
}
function action(screen, name) {
  const item = screen.items.find(o => o.label.includes(name));
  assert.ok(item, name + ' / ' + screen.items.map(o => o.label).join(' '));
  return item;
}
function run(s, o) {
  assert.ok(!o.disabled, o.disabled);
  assert.equal(spend(s, o), '');
  return o.run();
}
const meet = (s, id, label) => run(s, action(socialPage(s,id),label));
function friend(s,id) {
  for (let i = 0; i < 8; i++) {
    meet(s,id,'聊几句');
    const btn = socialPage(s,id).items.find(o => o.label.startsWith('往事') && !o.disabled);
    if (btn) run(s, run(s, btn).items[i % 2]);
    next(s);
  }
}

test('三十二位街坊在各时段恰好各出现一次，十名可恋爱角色全为成年人', () => {
  const s = create('小安');
  assert.equal(people.length, 32);
  assert.equal(people.filter(p=>p.romance).length,10)
  assert.deepEqual(people.slice(0,8).map(p=>p.romance), [true,true,true,true,false,false,false,false]);
  for (const p of people) {
    assert.ok(p.age >= 18 && p.name && p.desc);
    assert.ok(relation(s,p.id));
  }
  const ids = people.map(p => p.id).sort();
  for (let day = 0; day < 8; day++) {
    for (const m of [420, 800, 1130, 1340]) {
      s.minute = m;
      assert.deepEqual(placeIds.flatMap(place=>residents(s,place)).sort(), ids);
    }
    next(s);
  }
});

test('赠礼先扣库存，每人每日一次，旧页面和存读档不能再领好感', () => {
  const s = create('小安');
  const p = people[0];
  const record = s.social.byId[p.id];
  const gift = p.likes[0];
  s.bag[gift] = 2;
  const btn = action(meet(s,p.id,'送份心意'), gift);
  run(s,btn);
  assert.equal(s.bag[gift],1);
  const first = record.bond;
  assert.ok(first > 0);
  btn.run();
  assert.equal(record.bond, first);
  const restore = JSON.parse(JSON.stringify(s));
  assert.ok(action(socialPage(restore,p.id),'送份心意').disabled);
  assert.equal(restore.social.byId[p.id].bond,first);
  assert.equal(record.days,1);
  assert.ok(action(socialPage(restore,p.id),'表白').disabled);
});

test('无钱仍可读完三十二条人生故事，互动被限制在不同日期，选项留存', () => {
  for (const p of people) {
    const s = create('小安');
    s.money = 0;
    const r = s.social.byId[p.id];
    friend(s,p.id);
    assert.equal(r.step,6);
    assert.equal(r.step,r.choices.length);
    assert.equal(r.days,8);
    assert.ok(socialSummary(s).includes(p.name));
    assert.ok(!JSON.stringify(s).includes('function'));
  }
});

test('恋爱需要多天相处，求婚和孩子须亲自确认，分开后孩子仍能长大', () => {
  const s = create('小安');
  const [a,b] = people;
  bondUp(s,a.id,999);
  assert.ok(action(socialPage(s,a.id),'表白').disabled);
  friend(s,a.id);
  const yes = action(socialPage(s,a.id),'表白');
  assert.ok(yes.confirm);
  run(s,yes);
  assert.equal(s.social.partner,a.id);
  assert.ok(!socialPage(s,b.id).items.some(o=>o.label.includes('表白') && !o.disabled));
  assert.ok(action(socialPage(s,a.id),'求婚').disabled);
  for (let i=0;i<4;i++) { next(s); meet(s,a.id,'约会'); }
  meet(s,a.id,'求婚');
  assert.equal(s.social.married,true);
  socialYears(s,5);
  assert.deepEqual(s.social.children,[]);
  for (let i=0;i<3;i++) next(s);
  meet(s,a.id,'孩子');
  assert.equal(s.social.children.length,1);
  assert.ok(action(socialPage(s,a.id),'孩子').disabled);
  next(s);
  meet(s,a.id,'分开');
  assert.equal(s.social.partner,null);
  socialYears(s,20);
  const heir = heirInfo(s);
  assert.equal(heir.age,20);
  assert.equal(inheritSocial(s),heir.name);
  assert.ok(!personInfo(s,a.id).romance);
  assert.equal(s.social.children.length,0);
});

test('自由模式开关独立生效，年速、居民婚育、老人换户与无子女交接', () => {
  const a = free({npcAge:false});
  socialYears(a,30);
  for(const p of people) {
    assert.equal(personInfo(a,p.id).age,p.age);
    assert.equal(a.social.byId[p.id].family,null);
  }
  const b = free({speed:0.5,romance:true,birth:true});
  socialYears(b,10);
  assert.equal(personInfo(b,people[0].id).age, people[0].age+5);
  assert.ok(Object.values(b.social.byId).some(r=>r.family?.child));
  const c = free({death:true,heir:true});
  const old = people[5];
  assert.ok(socialYears(c,35).join('').includes(old.name));
  assert.notEqual(personInfo(c,old.id).name,old.name);
  const heir = heirInfo(c);
  assert.ok(heir.age >= 18 && heir.name);
  assert.equal(inheritSocial(c),heir.name);
});

test('赴约和未赴约各有后续，跨天读取旧按钮不会改写故事', () => {
  const a = create('小安');
  const b = structuredClone(a);
  const {id} = a.social.invite;
  const btn = action(socialPage(a,id),'赴约');
  run(b,action(socialPage(b,id),'赴约'));
  assert.notDeepEqual(next(a),next(b));
  const before = JSON.stringify(a.social);
  btn.run();
  assert.equal(JSON.stringify(a.social),before);
});

test('前一次选择改变下一次故事开场，读档后保留', () => {
  const openings = [];
  for(const pick of [0,1]) {
    let s = create('小安');
    const id = people[0].id;
    meet(s,id,'聊几句');
    const scene = meet(s,id,'往事');
    run(s,scene.items[pick]);
    assert.equal(socialPage(s,id).items.some(item=>item.label.startsWith('往事')),false);
    s=JSON.parse(JSON.stringify(s));
    next(s);
    meet(s,id,'聊几句');
    openings.push(meet(s,id,'往事').text);
  }
  assert.notEqual(...openings);
});
