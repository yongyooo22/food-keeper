import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_KINDS as K, SLOTS, addDays, daysBetween, dueDate, guessKind, isDate, kindDays, nextBase, status,
} from '../public/shared.js';

const item = (over) => ({ slot: 'fridge-shelf-1', kindId: 'beefpork', putOn: '2026-12-20', baseOn: '2026-12-20', dueOn: null, ...over });

test('냉장고는 냉장 12, 냉동 3, 김치 3으로 모두 18칸', () => {
  const count = (z) => SLOTS.filter((s) => s.zone === z).length;
  assert.deepEqual([count('fridge'), count('freezer'), count('kimchi')], [12, 3, 3]);
  assert.equal(new Set(SLOTS.map((s) => s.id)).size, 18);
});

test('날짜 계산은 해와 달을 넘어가도 맞다', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-12-24', '2027-01-01'), 8);
  assert.ok(!isDate('2026-02-30'));
  assert.ok(!isDate('26-2-3'));
});

test('기한은 칸에 따라 다르고, 직접 적은 날짜가 먼저다', () => {
  assert.equal(dueDate(item(), K), '2026-12-23');
  assert.equal(dueDate(item({ slot: 'freezer-box-1' }), K), addDays('2026-12-20', 120));
  assert.equal(dueDate(item({ dueOn: '2027-01-05' }), K), '2027-01-05');
  assert.equal(dueDate(item({ kindId: 'kimchi' }), K), null);
  assert.equal(dueDate(item({ kindId: null }), K), null);
});

test('김치냉장고 일수가 비어 있으면 냉장 일수를 따른다', () => {
  assert.equal(kindDays({ fridge: 5, freezer: 9, kimchi: null }, 'kimchi'), 5);
  assert.equal(kindDays({ fridge: 5, freezer: 9, kimchi: 60 }, 'kimchi'), 60);
});

test('냉동실을 드나들 때만 기준일이 오늘로 바뀐다', () => {
  const today = '2026-12-24';
  const before = item();
  assert.equal(nextBase(null, item(), today), '2026-12-20');
  assert.equal(nextBase(before, item({ slot: 'freezer-shelf-1' }), today), today);
  assert.equal(nextBase(before, item({ slot: 'kimchi-shelf-1' }), today), '2026-12-20');
  assert.equal(nextBase(before, item({ putOn: '2026-12-18' }), today), '2026-12-18');
  const frozen = item({ slot: 'freezer-shelf-1', putOn: '2026-10-01', baseOn: '2026-10-03' });
  assert.equal(nextBase(frozen, { ...frozen, slot: 'freezer-box-1', putOn: '2026-10-02' }, today), '2026-10-03');
  assert.equal(nextBase(frozen, { ...frozen, slot: 'fridge-shelf-1' }, today), today);
});

test('지남, 곧, 넉넉함을 나눈다', () => {
  assert.equal(status('2026-12-23', '2026-12-24', 3), 'over');
  assert.equal(status('2026-12-24', '2026-12-24', 3), 'soon');
  assert.equal(status('2026-12-27', '2026-12-24', 3), 'soon');
  assert.equal(status('2026-12-28', '2026-12-24', 3), 'ok');
  assert.equal(status(null, '2026-12-24', 3), 'none');
});

test('이름으로 종류를 짐작한다', () => {
  const cases = {
    삼겹살: 'beefpork', '다진 돼지고기': 'ground', 닭가슴살: 'poultry', 고등어조림: 'banchan', 파김치: 'kimchi',
    김치찌개: 'leftover', 소시지볶음: 'banchan', 대파: 'greenonion', 양파: 'onion', 파: 'greenonion', 파프리카: 'pepper',
    방울토마토: 'tomato', 서울우유: 'milk', 새송이버섯: 'mushroom', 새우: 'shrimp', 양배추: 'cabbage', 마요네즈: null, '': null,
  };
  for (const [name, kind] of Object.entries(cases)) assert.equal(guessKind(name, K), kind, name);
});
