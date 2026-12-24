import { ensureSchema, NoDatabaseError } from '../lib/db.js';
import { applyAction, InputError, readState } from '../lib/store.js';

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function handle(work) {
  try {
    await ensureSchema();
    await work?.();
    return json(await readState());
  } catch (err) {
    if (err instanceof NoDatabaseError) return json({ error: 'no_database' }, 503);
    if (err instanceof InputError) return json({ error: 'input', message: err.message }, err.status);
    console.error(err);
    return json({ error: 'server' }, 500);
  }
}

// GET /api: 전체 내용. POST /api: { action, ... }를 적용하고 바뀐 전체 내용을 돌려준다.
export function GET() {
  return handle();
}

export function POST(request) {
  return handle(async () => {
    // JSON만 받으면 다른 사이트에서 몰래 보내는 요청을 브라우저가 막는다.
    if (!request.headers.get('content-type')?.startsWith('application/json')) {
      throw new InputError('잘못된 요청이에요.', 415);
    }
    const raw = await request.text();
    if (raw.length > 10000) throw new InputError('내용이 너무 길어요.', 413);
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new InputError('잘못된 요청이에요.');
    }
    await applyAction(body);
  });
}
