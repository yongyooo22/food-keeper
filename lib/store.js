import { DEFAULT_SOON_DAYS, SLOTS, isDate } from '../public/shared.js';
import { getPool, transaction } from './db.js';

export class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const MAX_ITEMS = 1000;
const MAX_KINDS = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(value, label, max, { required = false } = {}) {
  if (typeof value !== 'string') throw new InputError(`${label}을(를) 확인해 주세요.`);
  const clean = value.replace(/\u0000/g, '').trim();
  if (required && !clean) throw new InputError(`${label}을(를) 적어 주세요.`);
  if ([...clean].length > max) throw new InputError(`${label}은(는) ${max}자까지 적을 수 있어요.`);
  return clean;
}
function date(value, label) {
  if (!isDate(value)) throw new InputError(`${label} 날짜를 확인해 주세요.`);
  return value;
}
function days(value) {
  if (value === null || value === undefined) return null;
  if (!Number.isInteger(value) || value < 1 || value > 3650) {
    throw new InputError('일수는 1부터 3650 사이로 적어 주세요.');
  }
  return value;
}
function uuid(value) {
  if (typeof value !== 'string' || !UUID.test(value)) throw new InputError('잘못된 요청이에요.');
  return value;
}
function slot(value) {
  if (!SLOTS.some((s) => s.id === value)) throw new InputError('넣을 칸을 골라 주세요.');
  return value;
}

const ITEM_FIELDS = {
  name: ['name', (v) => text(v, '재료 이름', 40, { required: true })],
  amount: ['amount', (v) => text(v, '수량', 20)],
  memo: ['memo', (v) => text(v, '메모', 200)],
  slot: ['slot', slot],
  kindId: ['kind_id', (v) => (v === null ? null : text(v, '종류', 60, { required: true }))],
  putOn: ['put_on', (v) => date(v, '넣은 날')],
  baseOn: ['base_on', (v) => date(v, '기준')],
  dueOn: ['due_on', (v) => (v === null ? null : date(v, '언제까지'))],
};

function readFields(input, required) {
  const out = {};
  for (const [key, [column, check]] of Object.entries(ITEM_FIELDS)) {
    if (input[key] !== undefined) out[column] = check(input[key]);
    else if (required.includes(key)) check(undefined);
  }
  return out;
}

export async function readState() {
  const db = getPool();
  const [items, kinds, names, settings] = await Promise.all([
    db.query(`SELECT id, name, amount, memo, slot, kind_id AS "kindId", put_on::text AS "putOn",
                     base_on::text AS "baseOn", due_on::text AS "dueOn"
              FROM items ORDER BY created_at, id`),
    db.query('SELECT id, grp, name, fridge, freezer, kimchi, guide, source FROM kinds ORDER BY sort, name'),
    db.query('SELECT slot, name FROM slot_names'),
    db.query("SELECT value FROM settings WHERE key = 'soonDays'"),
  ]);
  return {
    items: items.rows,
    kinds: kinds.rows,
    slotNames: Object.fromEntries(names.rows.map((r) => [r.slot, r.name])),
    soonDays: settings.rows[0]?.value ?? DEFAULT_SOON_DAYS,
  };
}

const actions = {
  async addItem({ item }) {
    const id = uuid(item?.id);
    const row = readFields(item, ['name', 'slot', 'putOn']);
    row.base_on ??= row.put_on;
    await transaction(async (db) => {
      await db.query('LOCK TABLE items IN SHARE ROW EXCLUSIVE MODE');
      const { rows } = await db.query('SELECT count(*)::int AS n FROM items');
      if (rows[0].n >= MAX_ITEMS) throw new InputError(`재료는 ${MAX_ITEMS}개까지 넣을 수 있어요.`);
      const columns = ['id', ...Object.keys(row)];
      // 같은 요청이 두 번 와도 한 번만 들어간다.
      await db.query(
        `INSERT INTO items (${columns.join(', ')}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(', ')})
         ON CONFLICT (id) DO NOTHING`,
        [id, ...Object.values(row)],
      );
    });
  },

  // 바뀐 항목만 받아서, 둘이 같은 재료의 다른 항목을 고쳐도 서로 지우지 않는다.
  async updateItem({ id, changes }) {
    uuid(id);
    const row = readFields(changes ?? {}, []);
    const columns = Object.keys(row);
    if (columns.length === 0) return;
    const result = await getPool().query(
      `UPDATE items SET ${columns.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE id = $1`,
      [id, ...Object.values(row)],
    );
    if (result.rowCount === 0) throw new InputError('이미 지워진 재료예요.', 404);
  },

  async removeItem({ id }) {
    await getPool().query('DELETE FROM items WHERE id = $1', [uuid(id)]);
  },

  async renameSlot({ slot: id, name }) {
    slot(id);
    const clean = text(name, '칸 이름', 20);
    if (!clean || clean === SLOTS.find((s) => s.id === id).name) {
      await getPool().query('DELETE FROM slot_names WHERE slot = $1', [id]);
    } else {
      await getPool().query(
        'INSERT INTO slot_names VALUES ($1, $2) ON CONFLICT (slot) DO UPDATE SET name = EXCLUDED.name',
        [id, clean],
      );
    }
  },

  async addKind({ kind }) {
    const id = uuid(kind?.id);
    const values = [
      id, '직접 추가한 종류', text(kind.name, '종류 이름', 30, { required: true }),
      days(kind.fridge), days(kind.freezer), days(kind.kimchi),
    ];
    const { rows } = await getPool().query('SELECT count(*)::int AS n FROM kinds');
    if (rows[0].n >= MAX_KINDS) throw new InputError(`종류는 ${MAX_KINDS}개까지 만들 수 있어요.`);
    await getPool().query(
      `INSERT INTO kinds (id, grp, name, fridge, freezer, kimchi) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO NOTHING`,
      values,
    );
  },

  async updateKind({ id, changes = {} }) {
    const row = {};
    if (changes.name !== undefined) row.name = text(changes.name, '종류 이름', 30, { required: true });
    for (const zone of ['fridge', 'freezer', 'kimchi']) {
      if (changes[zone] !== undefined) row[zone] = days(changes[zone]);
    }
    const columns = Object.keys(row);
    if (columns.length === 0) return;
    const result = await getPool().query(
      `UPDATE kinds SET ${columns.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE id = $1`,
      [text(id, '종류', 60, { required: true }), ...Object.values(row)],
    );
    if (result.rowCount === 0) throw new InputError('이미 지워진 종류예요.', 404);
  },

  async removeKind({ id }) {
    await getPool().query('DELETE FROM kinds WHERE id = $1', [text(id, '종류', 60, { required: true })]);
  },

  async setSoonDays({ days: value }) {
    if (!Number.isInteger(value) || value < 0 || value > 30) {
      throw new InputError('0일부터 30일 사이로 골라 주세요.');
    }
    await getPool().query(
      "INSERT INTO settings VALUES ('soonDays', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
      [value],
    );
  },
};

export async function applyAction(body) {
  if (!body || typeof body !== 'object' || !Object.hasOwn(actions, body.action)) {
    throw new InputError('잘못된 요청이에요.');
  }
  try {
    await actions[body.action](body);
  } catch (err) {
    if (err.code === '23503') throw new InputError('고른 종류가 지워졌어요. 다시 골라 주세요.');
    throw err;
  }
}
