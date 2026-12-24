// 실제 Postgres에 붙여 본다. 비어 있는 시험용 데이터베이스 주소를 TEST_DATABASE_URL로 준다.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const url = process.env.TEST_DATABASE_URL;
const opts = { skip: url ? false : 'TEST_DATABASE_URL이 없어서 건너뜀' };
let api;
let db;

const call = async (body, type = 'application/json') => {
  const res = await api.POST(new Request('http://x/api', {
    method: 'POST', headers: { 'Content-Type': type }, body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
  return { status: res.status, body: await res.json() };
};
const milk = (over) => ({ id: randomUUID(), name: '우유', slot: 'fridge-left-1', kindId: 'milk', putOn: '2026-12-20', ...over });

before(async () => {
  if (!url) return;
  delete process.env.POSTGRES_URL;
  delete process.env.DATABASE_URL;
  api = await import('../api/index.js');
  db = await import('../lib/db.js');
});
after(async () => { await db?.closePool(); });

test('데이터베이스가 연결되지 않으면 그렇게 알려 준다', opts, async () => {
  const res = await api.GET();
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { error: 'no_database' });
  process.env.DATABASE_URL = url;
  await db.getPool().query('DROP TABLE IF EXISTS items, kinds, slot_names, settings');
});

test('처음 여러 요청이 한꺼번에 와도 표와 기본값은 한 번만 생긴다', opts, async () => {
  const all = await Promise.all([api.GET(), api.GET(), api.GET()]);
  const state = await all[0].json();
  assert.equal(state.kinds.length, 36);
  assert.equal(state.soonDays, 3);
  await db.closePool();
  assert.equal((await (await api.GET()).json()).kinds.length, 36);
});

test('재료를 넣고, 고치고, 지우고, 되돌린다', opts, async () => {
  const item = milk();
  let res = await call({ action: 'addItem', item });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items, [{ ...item, amount: '', memo: '', baseOn: '2026-12-20', dueOn: null }]);
  assert.equal((await call({ action: 'addItem', item })).body.items.length, 1);

  // 두 사람이 서로 다른 항목을 동시에 고쳐도 둘 다 남는다.
  await Promise.all([
    call({ action: 'updateItem', id: item.id, changes: { amount: '1팩' } }),
    call({ action: 'updateItem', id: item.id, changes: { dueOn: '2026-12-31' } }),
  ]);
  res = await call({ action: 'updateItem', id: item.id, changes: {} });
  assert.equal(res.body.items[0].amount, '1팩');
  assert.equal(res.body.items[0].dueOn, '2026-12-31');

  const saved = res.body.items[0];
  assert.equal((await call({ action: 'removeItem', id: item.id })).body.items.length, 0);
  assert.equal((await call({ action: 'updateItem', id: item.id, changes: { memo: 'x' } })).status, 404);
  assert.deepEqual((await call({ action: 'addItem', item: saved })).body.items, [saved]);
  await call({ action: 'removeItem', id: item.id });
});

test('잘못된 입력은 저장하지 않는다', opts, async () => {
  const bad = [
    { action: 'addItem', item: milk({ name: '  ' }) },
    { action: 'addItem', item: milk({ slot: 'nowhere' }) },
    { action: 'addItem', item: milk({ putOn: '2026-02-30' }) },
    { action: 'addItem', item: milk({ kindId: 'gone' }) },
    { action: 'addItem', item: milk({ id: '1' }) },
    { action: 'addItem' },
    { action: 'constructor' },
    { action: 'setSoonDays', days: 99 },
    { action: 'updateKind', id: 'milk', changes: { fridge: 0 } },
    'not json',
    'null',
  ];
  for (const body of bad) assert.equal((await call(body)).status, 400, JSON.stringify(body));
  assert.equal((await call({ action: 'removeItem', id: randomUUID() }, 'text/plain')).status, 415);
  assert.equal((await (await api.GET()).json()).items.length, 0);
});

test('칸 이름, 기한, 기준 일수를 바꾼다', opts, async () => {
  let s = (await call({ action: 'renameSlot', slot: 'fridge-shelf-2', name: '반찬 칸' })).body;
  assert.deepEqual(s.slotNames, { 'fridge-shelf-2': '반찬 칸' });
  s = (await call({ action: 'renameSlot', slot: 'fridge-shelf-2', name: '' })).body;
  assert.deepEqual(s.slotNames, {});

  s = (await call({ action: 'updateKind', id: 'kimchi', changes: { fridge: 30, kimchi: 90 } })).body;
  const kimchi = s.kinds.find((k) => k.id === 'kimchi');
  assert.deepEqual([kimchi.fridge, kimchi.freezer, kimchi.kimchi], [30, null, 90]);
  s = (await call({ action: 'updateKind', id: 'kimchi', changes: { fridge: null } })).body;
  assert.equal(s.kinds.find((k) => k.id === 'kimchi').fridge, null);

  assert.equal((await call({ action: 'setSoonDays', days: 5 })).body.soonDays, 5);
});

test('종류를 지우면 그 재료는 종류 없이 남는다', opts, async () => {
  const kind = { id: randomUUID(), name: '떡', fridge: 2, freezer: 60, kimchi: null };
  await call({ action: 'addKind', kind });
  await call({ action: 'addItem', item: milk({ name: '가래떡', kindId: kind.id }) });
  const s = (await call({ action: 'removeKind', id: kind.id })).body;
  assert.equal(s.items.at(-1).kindId, null);
  assert.ok(!s.kinds.some((k) => k.id === kind.id));
});
