import {
  SLOTS, SOURCES, ZONES, daysBetween, dueDate, guessKind, kindDays, localToday, nextBase, slotZone, status,
} from './shared.js';
import { foodArt, foodFor } from './foods.js';
import { peekingRabbit, rabbit } from './rabbit.js';

const $ = (id) => document.getElementById(id);
const main = $('main');
const slotDialog = $('slot-dialog');
const itemDialog = $('item-dialog');

let state = null;
let query = '';
let showAll = false;
let openSlot = null;
let renaming = false;

let shownDay = '';

/* ---------- 도우미 ---------- */

function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key in el && key !== 'list') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const newId = () => crypto.randomUUID();

// 받침에 맞춰 '을/를'을 붙인다. 한글로 끝나지 않으면 '을(를)'.
function eul(word) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}을(를)`;
  return word + (code % 28 ? '을' : '를');
}

const slotName = (id) => state.slotNames[id] ?? SLOTS.find((s) => s.id === id).name;
const place = (id) => `${ZONES[slotZone(id)]} ${slotName(id)}`;
const kindOf = (id) => state.kinds.find((k) => k.id === id);

function koreanDate(date) {
  const [y, m, d] = date.split('-').map(Number);
  return `${y === new Date().getFullYear() ? '' : `${y}년 `}${m}월 ${d}일`;
}
function leftText(due) {
  if (!due) return '기한 미정';
  const left = daysBetween(localToday(), due);
  if (left < 0) return `${-left}일 지남`;
  if (left === 0) return '오늘까지';
  return `${left}일 남음`;
}
function agoText(putOn) {
  const days = daysBetween(putOn, localToday());
  return days <= 0 ? '오늘 넣음' : `넣은 지 ${days}일`;
}
const dueOf = (item) => dueDate(item, state.kinds);
const artOf = (item) => foodArt(foodFor(item.name, item.kindId), statusOf(item));
const statusOf = (item) => status(dueOf(item), localToday(), state.soonDays);
// 기한이 빠른 것부터, 기한 미정은 맨 뒤.
const byDue = (a, b) => (dueOf(a) ?? '9999').localeCompare(dueOf(b) ?? '9999') || a.name.localeCompare(b.name, 'ko');

/* ---------- 서버와 주고받기 ---------- */

class ApiError extends Error {}
let changes = 0;
let pending = 0;

async function request(body) {
  let res;
  try {
    res = await fetch('/api', body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('인터넷 연결을 확인해 주세요.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;
  const err = new ApiError(data.message ?? '저장 공간에 연결하지 못했어요. 잠시 뒤 다시 해 주세요.');
  err.code = data.error;
  err.status = res.status;
  throw err;
}

async function send(body) {
  const turn = ++changes;
  pending++;
  try {
    const next = await request(body);
    // 먼저 보낸 요청의 답이 늦게 오면 최신 내용을 덮지 않게 버린다.
    if (turn === changes) accept(next);
    return next;
  } finally {
    pending--;
    if (pending === 0 && turn !== changes) refresh();
  }
}

async function refresh() {
  const seen = changes;
  try {
    const next = await request();
    if (seen === changes && pending === 0) accept(next);
  } catch (err) {
    if (err.code === 'no_database') return showSetup();
    if (state) notice(`${err.message} 지금 보이는 내용은 마지막으로 받은 것이에요.`);
    else {
      main.replaceChildren(h('div', { class: 'setup' },
        rabbit('alarm'),
        h('h2', {}, '냉장고를 열지 못했어요'),
        h('p', {}, err.message),
        h('button', { class: 'btn main', onclick: refresh }, '다시 열기')));
    }
  }
}

function accept(next) {
  notice('');
  const same = shownDay === localToday() && JSON.stringify(next) === JSON.stringify(state);
  state = next;
  if (!same || main.querySelector('.loading, .setup')) render();
}

function notice(text) {
  $('notice').textContent = text;
  $('notice').hidden = !text;
}

const toastBox = $('toast');
let toastTimer;
function toast(text, action) {
  const box = toastBox;
  clearTimeout(toastTimer);
  if (box.matches(':popover-open')) box.hidePopover();
  // 창이 열려 있으면 바깥은 눌리지 않으므로 그 창 안에 띄운다.
  ([itemDialog, slotDialog].find((d) => d.open) ?? document.body).append(box);
  box.replaceChildren(h('span', {}, text), action
    ? h('button', { type: 'button', onclick: () => { box.hidePopover(); action.run(); } }, action.label) : '');
  box.showPopover();
  toastTimer = setTimeout(() => box.matches(':popover-open') && box.hidePopover(), action ? 7000 : 3500);
}

// 버튼 하나로 끝나는 일. 실패하면 이유를 알려 준다.
async function run(button, body) {
  if (button) button.disabled = true;
  try {
    return await send(body);
  } catch (err) {
    toast(err.message);
    if (err.status === 404) refresh();
    return null;
  } finally {
    if (button) button.disabled = false;
  }
}

async function finishItem(item, button) {
  if (!(await run(button, { action: 'removeItem', id: item.id }))) return false;
  toast(`냠냠! ${eul(item.name)} 비웠어요.`, {
    label: '되돌리기',
    run: () => run(null, { action: 'addItem', item }),
  });
  return true;
}

/* ---------- 첫 화면 ---------- */

function itemRow(item, { showPlace = true } = {}) {
  const due = dueOf(item);
  return h('li', { class: 'row' },
    artOf(item),
    h('button', { class: 'open', type: 'button', onclick: () => editItem(item) },
      h('span', { class: 'line' },
        h('strong', {}, item.name),
        item.amount && h('span', { class: 'amount' }, item.amount),
        h('span', { class: `badge ${statusOf(item)}` }, leftText(due))),
      showPlace && h('small', {}, place(item.slot)),
      h('small', {}, [agoText(item.putOn), due && `${koreanDate(due)}까지`].filter(Boolean).join(' · ')),
      item.memo && h('small', {}, item.memo)),
    h('button', {
      class: 'btn', type: 'button', 'aria-label': `${item.name} 다 먹음`,
      onclick: (e) => finishItem(item, e.currentTarget),
    }, '다 먹음'));
}

// 지키미 토끼가 오늘 가장 먼저 할 일을 한마디로 알려 준다.
function guard() {
  const items = [...state.items].sort(byDue);
  const over = items.filter((i) => statusOf(i) === 'over');
  const soon = items.filter((i) => statusOf(i) === 'soon');
  if (!items.length) return { mood: 'idle', title: '냉장고가 텅 비었어요', text: '첫 재료를 넣어 주면 제가 지킬게요!' };
  if (over.length) {
    return {
      mood: 'alarm', title: `기한 지난 재료 ${over.length}개 발견!`,
      text: `${over[0].name}부터 확인해 주세요.`,
    };
  }
  if (soon.length) {
    const left = daysBetween(localToday(), dueOf(soon[0]));
    return {
      mood: 'hurry', title: left === 0 ? `오늘은 ${soon[0].name} 먹는 날!` : `${soon[0].name}부터 요리해요!`,
      text: left === 0 ? '오늘까지예요. 맛있게 먹어요.' : `이제 ${left}일 남았어요.`,
    };
  }
  return { mood: 'happy', title: '냉장고 이상 무!', text: '서둘러 먹을 재료가 없어요.' };
}

function guardBlock() {
  const { mood, title, text } = guard();
  return h('section', { class: 'guard', 'aria-label': '식재료 지키미의 한마디' },
    rabbit(mood), h('div', { class: 'bubble' }, h('strong', {}, title), h('p', {}, text)));
}

function urgentBlock() {
  const items = state.items.filter((i) => ['over', 'soon'].includes(statusOf(i))).sort(byDue);
  const undated = state.items.filter((i) => statusOf(i) === 'none');
  const shown = showAll ? items : items.slice(0, 5);
  let empty = null;
  if (state.items.length === 0) empty = '냉장고 그림에서 칸을 누르거나 ‘재료 넣기’를 눌러 시작하세요.';
  else if (items.length === 0) empty = '지금은 없어요. 모두 싱싱해요!';
  return h('section', { class: 'block' },
    h('header', {},
      h('h2', {}, '빨리 먹을 재료'),
      h('p', {}, state.soonDays === 0 ? '오늘까지인 것' : `${state.soonDays}일 안에 먹을 것`)),
    empty ? h('div', { class: 'empty' }, foodArt('broccoli'), h('p', {}, empty)) : h('ul', { class: 'rows' }, shown.map((i) => itemRow(i))),
    items.length > 5 && h('button', {
      class: 'btn more', type: 'button', onclick: () => { showAll = !showAll; render(); },
    }, showAll ? '접기' : `${items.length}개 모두 보기`),
    undated.length > 0 && h('button', {
      class: 'btn plain', type: 'button', onclick: () => { query = '기한 미정'; render(); },
    }, `기한을 못 정한 재료 ${undated.length}개 보기`));
}

function cell(id, look, limit) {
  const items = state.items.filter((i) => i.slot === id).sort(byDue);
  const shown = items.slice(0, limit);
  const rest = items.length - shown.length;
  const spoken = items.length ? items.map((i) => `${i.name} ${leftText(dueOf(i))}`).join(', ') : '비어 있음';
  return h('button', {
    class: `cell ${look}`, type: 'button', 'data-slot': id, 'aria-label': `${place(id)}: ${spoken}`,
    onclick: () => showSlot(id),
  },
  // 문 이름은 위에 적혀 있으니 그림에서는 '위 칸'처럼 짧게 쓴다.
  h('span', { class: 'label' }, slotName(id).replace(/^(왼쪽|오른쪽) 문 /, '')),
  h('span', { class: 'things' },
    shown.map((i) => h('span', { class: 'thing' }, artOf(i), h('span', { class: `tag ${statusOf(i)}` }, i.name))),
    rest > 0 && h('span', { class: 'rest' }, `+${rest}`)));
}

function fridgeBlock() {
  const range = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix}-${i + 1}`);
  const door = (side, title) => h('div', { class: 'room fridge-room' },
    h('h3', {}, title), range(`fridge-${side}`, 3).map((id) => cell(id, 'bin', 4)));
  const lower = (zone) => h('div', { class: `room ${zone}-room` },
    h('h3', {}, ZONES[zone]),
    range(`${zone}-shelf`, 2).map((id) => cell(id, 'shelf', 6)),
    cell(`${zone}-box-1`, 'box', 6));
  return h('section', { class: 'block fridge-block' },
    h('header', {}, h('h2', {}, '냉장고'), h('p', {}, `모두 ${state.items.length}개`)),
    h('div', { class: 'fridge' },
      peekingRabbit(guard().mood),
      h('div', { class: 'upper' },
        door('left', '왼쪽 문'),
        h('div', { class: 'room fridge-room' },
          h('h3', {}, ZONES.fridge),
          range('fridge-shelf', 4).map((id) => cell(id, 'shelf', 6)),
          h('div', { class: 'boxes' }, range('fridge-box', 2).map((id) => cell(id, 'box', 4)))),
        door('right', '오른쪽 문')),
      h('div', { class: 'lower' }, lower('freezer'), lower('kimchi'))),
    h('div', { class: 'legend', 'aria-label': '표정 설명' }, [
      ['ok', '싱싱해요'],
      ['soon', state.soonDays === 0 ? '오늘까지' : `${state.soonDays}일 안에 먹기`],
      ['over', '기한 지남'],
      ['none', '기한 미정'],
    ].map(([mood, text]) => h('span', { class: 'key' }, foodArt('egg', mood), text))));
}

function found() {
  const words = query.trim().toLowerCase();
  const items = state.items.filter((i) =>
    [i.name, i.memo, place(i.slot), kindOf(i.kindId)?.name ?? '', dueOf(i) ? '' : '기한 미정']
      .some((t) => t.toLowerCase().includes(words))).sort(byDue);
  return h('section', { class: 'block' },
    h('header', {}, h('h2', {}, `찾은 재료 ${items.length}개`),
      h('button', { class: 'btn plain', type: 'button', onclick: () => { query = ''; render(); } }, '찾기 닫기')),
    items.length ? h('ul', { class: 'rows' }, items.map((i) => itemRow(i)))
      : h('div', { class: 'empty' }, rabbit('idle'), h('p', {}, '냉장고를 다 뒤졌는데 없어요.')));
}

function renderHome() {
  let home = main.querySelector('.home');
  if (!home) {
    // 찾기 칸은 다시 그리지 않아야 한글 입력이 끊기지 않는다.
    const search = h('input', {
      class: 'search', type: 'search', placeholder: '재료 찾기', 'aria-label': '재료 찾기',
      oninput: (e) => { query = e.target.value; renderHome(); },
    });
    home = h('div', { class: 'home' }, search);
    main.replaceChildren(home);
  }
  const search = home.querySelector('.search');
  if (search.value !== query) search.value = query;
  const finding = query.trim() !== '';
  home.classList.toggle('finding', finding);
  const focused = document.activeElement?.dataset?.slot;
  [...home.children].slice(1).forEach((el) => el.remove());
  home.append(...(finding ? [found()] : [guardBlock(), urgentBlock(), fridgeBlock()]));
  if (focused) home.querySelector(`[data-slot="${focused}"]`)?.focus();
}

/* ---------- 칸 하나 ---------- */

function fillSheet(dialog, content) {
  const old = dialog.querySelector('.sheet-in');
  if (old) old.replaceWith(content);
  else dialog.prepend(content);
}

function showSlot(id) {
  openSlot = id;
  renaming = false;
  renderSlot();
  slotDialog.showModal();
}

function renderSlot() {
  const id = openSlot;
  const items = state.items.filter((i) => i.slot === id).sort(byDue);
  const input = renaming && h('input', { value: slotName(id), maxLength: 20, 'aria-label': '칸 이름' });
  fillSheet(slotDialog, h('div', { class: 'sheet-in' },
    h('div', { class: 'sheet-head' },
      h('h2', { id: 'slot-title' }, place(id)),
      h('button', { class: 'btn plain', type: 'button', onclick: () => slotDialog.close() }, '닫기')),
    renaming && h('form', {
      class: 'rename',
      onsubmit: async (e) => {
        e.preventDefault();
        if (await run(e.submitter, { action: 'renameSlot', slot: id, name: input.value })) {
          renaming = false;
          if (openSlot) renderSlot();
        }
      },
    }, input, h('button', { class: 'btn main' }, '저장')),
    items.length ? h('ul', { class: 'rows' }, items.map((i) => itemRow(i, { showPlace: false })))
      : h('div', { class: 'empty' }, rabbit('idle'), h('p', {}, '이 칸은 텅 비어 있어요.')),
    h('button', { class: 'btn main', type: 'button', onclick: () => editItem(null, id) }, '이 칸에 넣기'),
    !renaming && h('button', {
      class: 'btn plain', type: 'button',
      onclick: () => { renaming = true; renderSlot(); slotDialog.querySelector('.rename input').select(); },
    }, '칸 이름 바꾸기')));
}
slotDialog.addEventListener('close', () => { openSlot = null; renaming = false; });

/* ---------- 재료 넣기·고치기 ---------- */

let lastSlot = 'fridge-shelf-1';

function editItem(original, slot = lastSlot) {
  const today = localToday();
  let id = original?.id ?? newId();
  let kindPicked = Boolean(original);

  const name = h('input', { value: original?.name ?? '', maxLength: 40, required: true, autocomplete: 'off', placeholder: '예: 두부' });
  const amount = h('input', { value: original?.amount ?? '', maxLength: 20, autocomplete: 'off', placeholder: '예: 2팩' });
  const memo = h('input', { value: original?.memo ?? '', maxLength: 200, autocomplete: 'off' });
  const where = h('select', {}, Object.entries(ZONES).map(([zone, label]) => h('optgroup', { label },
    SLOTS.filter((s) => s.zone === zone).map((s) => h('option', { value: s.id }, `${label} ${slotName(s.id)}`)))));
  where.value = original?.slot ?? slot;
  const groups = [...new Set(state.kinds.map((k) => k.grp))];
  const kind = h('select', {}, h('option', { value: '' }, '기타'), groups.map((grp) => h('optgroup', { label: grp },
    state.kinds.filter((k) => k.grp === grp).map((k) => h('option', { value: k.id }, k.name)))));
  kind.value = original?.kindId ?? '';
  const putOn = h('input', { type: 'date', value: original?.putOn ?? today, max: today, required: true });
  const auto = h('input', { type: 'radio', name: 'due', checked: !original?.dueOn });
  const manual = h('input', { type: 'radio', name: 'due', checked: Boolean(original?.dueOn) });
  const dueOn = h('input', { type: 'date', value: original?.dueOn ?? '', 'aria-label': '언제까지 먹을지 날짜' });
  const result = h('div', { class: 'result', 'aria-live': 'polite' });
  const face = h('span', { class: 'preview' });
  const error = h('p', { class: 'error', role: 'alert', hidden: true });

  const read = () => {
    const item = {
      name: name.value.trim(), amount: amount.value.trim(), memo: memo.value.trim(),
      slot: where.value, kindId: kind.value || null, putOn: putOn.value,
      dueOn: manual.checked ? dueOn.value : null,
    };
    item.baseOn = nextBase(original, item, today);
    return item;
  };

  const update = () => {
    dueOn.hidden = !manual.checked;
    const item = read();
    face.replaceChildren(item.putOn ? artOf(item) : '');
    if (!item.putOn) return result.replaceChildren('넣은 날을 골라 주세요.');
    if (manual.checked) {
      return result.replaceChildren(...(item.dueOn
        ? [h('strong', {}, `${koreanDate(item.dueOn)}까지 · ${leftText(item.dueOn)}`)]
        : ['포장지에 적힌 날짜나 원하는 날짜를 골라 주세요.']));
    }
    const picked = kindOf(item.kindId);
    const zone = slotZone(item.slot);
    const days = kindDays(picked, zone);
    if (days == null) {
      return result.replaceChildren(h('strong', {}, '기한 미정'), h('span', {}, picked
        ? `‘${picked.name}’의 ${ZONES[zone]} 기한이 비어 있어요. 설정에서 정하거나 날짜를 직접 골라 주세요.`
        : '종류를 고르거나 날짜를 직접 골라 주세요.'));
    }
    const due = dueDate(item, state.kinds);
    const from = item.baseOn === item.putOn ? '넣은 날부터'
      : `${zone === 'freezer' ? '냉동실에 넣은' : '냉동실에서 꺼낸'} ${koreanDate(item.baseOn)}부터`;
    return result.replaceChildren(
      h('strong', {}, `${koreanDate(due)}까지 · ${leftText(due)}`),
      h('span', {}, `${picked.name}, ${ZONES[zone]} ${days}일 기준으로 ${from} 셌어요.`));
  };

  name.addEventListener('input', () => {
    if (!kindPicked) kind.value = guessKind(name.value, state.kinds) ?? '';
  });
  kind.addEventListener('change', () => { kindPicked = true; });

  const form = h('form', {
    class: 'sheet-in',
    oninput: update,
    onsubmit: async (e) => {
      e.preventDefault();
      const again = e.submitter?.value === 'again';
      const item = read();
      const problem = !item.name ? [name, '재료 이름을 적어 주세요.']
        : !item.putOn ? [putOn, '넣은 날을 골라 주세요.']
          : manual.checked && !item.dueOn ? [dueOn, '언제까지 먹을지 날짜를 골라 주세요.'] : null;
      error.hidden = !problem;
      if (problem) {
        error.textContent = problem[1];
        return problem[0].focus();
      }
      const buttons = form.querySelectorAll('.actions button');
      buttons.forEach((b) => { b.disabled = true; });
      try {
        if (original) {
          const diff = Object.fromEntries(Object.entries(item).filter(([k, v]) => v !== original[k]));
          if (Object.keys(diff).length) await send({ action: 'updateItem', id, changes: diff });
        } else {
          await send({ action: 'addItem', item: { id, ...item } });
        }
        lastSlot = item.slot;
        if (!again) {
          itemDialog.close();
          toast(original ? `${eul(item.name)} 고쳤어요.` : `${place(item.slot)}에 ${eul(item.name)} 넣었어요.`);
          return;
        }
        toast(`${eul(item.name)} 넣었어요. 다음 재료를 적어 주세요.`);
        id = newId();
        kindPicked = false;
        name.value = amount.value = memo.value = kind.value = dueOn.value = '';
        auto.checked = true;
        update();
        name.focus();
      } catch (err) {
        error.textContent = err.message;
        error.hidden = false;
        if (err.status === 404) refresh();
      } finally {
        buttons.forEach((b) => { b.disabled = false; });
      }
    },
  },
  h('div', { class: 'sheet-head' },
    face,
    h('h2', { id: 'item-title' }, original ? '재료 고치기' : '재료 넣기'),
    h('button', { class: 'btn plain', type: 'button', onclick: () => itemDialog.close() }, '닫기')),
  h('div', { class: 'pair' },
    h('label', { class: 'field' }, h('span', {}, '재료 이름'), name),
    h('label', { class: 'field' }, h('span', {}, '수량 ', h('i', {}, '(선택)')), amount)),
  h('label', { class: 'field' }, h('span', {}, '넣을 칸'), where),
  h('div', { class: 'pair' },
    h('label', { class: 'field' }, h('span', {}, '넣은 날'), putOn),
    h('label', { class: 'field' }, h('span', {}, '종류'), kind)),
  h('fieldset', {},
    h('legend', {}, '언제까지 먹을까요?'),
    h('div', { class: 'modes' },
      h('label', {}, auto, '종류별 기한'),
      h('label', {}, manual, '날짜 직접')),
    dueOn, result),
  h('label', { class: 'field' }, h('span', {}, '메모 ', h('i', {}, '(선택)')), memo),
  error,
  h('div', { class: 'actions' },
    original
      ? h('button', {
        class: 'btn danger', type: 'button',
        onclick: async (e) => { if (await finishItem(original, e.currentTarget)) itemDialog.close(); },
      }, '다 먹음')
      : h('button', { class: 'btn', value: 'again' }, '넣고 하나 더'),
    h('button', { class: 'btn main', value: 'save' }, original ? '저장' : '넣기')));
  // 엔터를 누르면 '하나 더'가 아니라 기본 저장이 되게 한다.
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.target.matches('input')) {
      e.preventDefault();
      form.requestSubmit(form.querySelector('[value=save]'));
    }
  });
  form.noValidate = true;

  fillSheet(itemDialog, form);
  update();
  itemDialog.showModal();
  if (!original) name.focus();
}

/* ---------- 설정 ---------- */

const toDays = (input) => (input.value.trim() === '' ? null : Number(input.value));

function dayInput(kind, zone) {
  return h('input', {
    type: 'number', inputMode: 'numeric', min: 1, max: 3650, step: 1,
    'data-key': `${kind.id}/${zone}`, 'aria-label': `${kind.name} ${ZONES[zone]} 일수`,
    onchange: async (e) => {
      const input = e.target;
      const days = toDays(input);
      if (!input.validity.valid || Number.isNaN(days)) {
        toast('일수는 1부터 3650 사이로 적어 주세요.');
      } else {
        await run(null, { action: 'updateKind', id: kind.id, changes: { [zone]: days } });
      }
      fillSettings(input);
    },
  });
}

function twoStep(label, sure, onclick) {
  return h('button', {
    class: 'btn plain danger', type: 'button',
    onclick: (e) => {
      const button = e.currentTarget;
      if (button.dataset.sure) return onclick(button);
      button.dataset.sure = '1';
      button.textContent = sure;
      return setTimeout(() => { delete button.dataset.sure; button.textContent = label; }, 4000);
    },
  }, label);
}

function kindRow(kind) {
  const source = SOURCES[kind.source];
  return h('div', { class: 'kind' },
    h('span', { class: 'name' }, foodArt(foodFor(kind.name, kind.id)), kind.name),
    ['fridge', 'freezer', 'kimchi'].map((zone) => dayInput(kind, zone)),
    source && h('small', {}, `${kind.guide} · `, h('a', { href: source.url, target: '_blank', rel: 'noreferrer' }, source.name)),
    kind.grp === '직접 추가한 종류' && twoStep('이 종류 지우기', '한 번 더 누르면 지워요',
      (button) => run(button, { action: 'removeKind', id: kind.id })));
}

function newKindForm() {
  const name = h('input', { maxLength: 30, placeholder: '예: 떡' });
  const inputs = Object.fromEntries(Object.keys(ZONES).map((zone) => [zone,
    h('input', { type: 'number', inputMode: 'numeric', min: 1, max: 3650, step: 1 })]));
  return h('form', {
    class: 'new-kind', noValidate: true,
    onsubmit: async (e) => {
      e.preventDefault();
      const kind = { id: newId(), name: name.value };
      for (const [zone, input] of Object.entries(inputs)) {
        if (!input.validity.valid) return toast('일수는 1부터 3650 사이로 적어 주세요.');
        kind[zone] = toDays(input);
      }
      if (await run(e.submitter, { action: 'addKind', kind })) toast(`${kind.name.trim()} 종류를 추가했어요.`);
      return undefined;
    },
  },
  h('label', { class: 'field' }, h('span', {}, '새 종류 이름'), name),
  h('div', { class: 'trio' }, Object.entries(inputs).map(([zone, input]) =>
    h('label', { class: 'field' }, h('span', {}, `${ZONES[zone]} 일수`), input))),
  h('button', { class: 'btn' }, '종류 추가'));
}

let kindsShown = '';
function renderSettings() {
  const ids = state.kinds.map((k) => k.id).join();
  if (!main.querySelector('.settings') || kindsShown !== ids) {
    kindsShown = ids;
    const scroll = window.scrollY;
    const groups = [...new Set(state.kinds.map((k) => k.grp))];
    main.replaceChildren(h('div', { class: 'settings' },
      h('section', {},
        h('h2', {}, '빨리 먹을 재료 기준'),
        h('p', { class: 'lead' }, '기한이 이만큼 남으면 첫 화면 위쪽에 보여요.'),
        h('select', {
          class: 'soon-pick', 'data-key': 'soon', 'aria-label': '빨리 먹을 재료 기준',
          onchange: async (e) => {
            await run(null, { action: 'setSoonDays', days: Number(e.target.value) });
            fillSettings(e.target);
          },
        }, [0, 1, 2, 3, 4, 5, 7, 10, 14].map((n) => h('option', { value: n }, n ? `${n}일 이내` : '오늘까지')))),
      h('section', {},
        h('h2', {}, '종류별 보관 기한'),
        h('p', { class: 'lead' }, '숫자는 며칠 동안 먹을지예요. 고치면 이미 넣은 재료에도 바로 적용돼요. ',
          '처음 값은 아래 적힌 미국 식품안전 자료에서 짧은 쪽을 골랐어요. 참고용이니 냄새나 색이 이상하면 날짜가 남아도 먹지 마세요. ',
          '집 반찬과 김치는 직접 정해 주세요. 김치냉장고 칸을 비우면 냉장실과 같게 계산해요.'),
        groups.map((grp) => [
          h('h3', {}, grp),
          h('div', { class: 'kinds' },
            h('div', { class: 'kind head', 'aria-hidden': 'true' }, h('span', {}), h('span', {}, '냉장'), h('span', {}, '냉동'), h('span', {}, '김치')),
            state.kinds.filter((k) => k.grp === grp).map(kindRow)),
        ]),
        h('h3', {}, '종류 더하기'),
        newKindForm()),
      h('section', {},
        h('h2', {}, '칸 이름'),
        h('p', { class: 'lead' }, '비워 두면 처음 이름으로 돌아가요.'),
        Object.entries(ZONES).map(([zone, label]) => [
          h('h3', {}, label),
          h('div', { class: 'slot-names' }, SLOTS.filter((s) => s.zone === zone).map((s) => h('label', { class: 'field' },
            h('span', {}, s.name),
            h('input', {
              maxLength: 20, 'data-key': `slot/${s.id}`, placeholder: s.name,
              onchange: async (e) => {
                await run(null, { action: 'renameSlot', slot: s.id, name: e.target.value });
                fillSettings(e.target);
              },
            })))),
        ]))));
    window.scrollTo(0, scroll);
  }
  fillSettings();
}

// 적고 있는 칸은 건드리지 않고 나머지만 저장된 값으로 맞춘다.
function fillSettings(force) {
  const values = { soon: state.soonDays };
  for (const s of SLOTS) values[`slot/${s.id}`] = state.slotNames[s.id] ?? '';
  for (const k of state.kinds) for (const zone of Object.keys(ZONES)) values[`${k.id}/${zone}`] = k[zone] ?? '';
  for (const input of main.querySelectorAll('[data-key]')) {
    if (input === document.activeElement && input !== force) continue;
    input.value = values[input.dataset.key];
    const [id, zone] = input.dataset.key.split('/');
    if (zone === 'kimchi') input.placeholder = kindOf(id)?.fridge ?? '';
  }
}

/* ---------- 전체 ---------- */

function showSetup() {
  $('add').hidden = true;
  main.replaceChildren(h('div', { class: 'setup' },
    rabbit('hurry'),
    h('h2', {}, '저장 공간을 연결해 주세요'),
    h('p', {}, '웹앱은 잘 올라왔고, 재료를 저장할 데이터베이스만 연결하면 돼요.'),
    h('ol', {},
      h('li', {}, '버셀에서 이 프로젝트를 열고 Storage로 가요.'),
      h('li', {}, 'Neon을 골라 무료(Free) 요금제로 만들고 이 프로젝트에 연결해요.'),
      h('li', {}, 'Deployments에서 맨 위 배포를 Redeploy 해요.')),
    h('button', { class: 'btn main', type: 'button', onclick: refresh }, '다시 확인하기')));
}

function render() {
  shownDay = localToday();
  const settings = location.hash === '#settings';
  $('add').hidden = settings;
  $('settings-link').textContent = settings ? '냉장고로' : '설정';
  $('settings-link').href = settings ? '#' : '#settings';
  if (settings) renderSettings();
  else renderHome();
  if (openSlot && !renaming) renderSlot();
}

window.addEventListener('hashchange', () => {
  if (!state) return;
  render();
  window.scrollTo(0, 0);
});
$('home-link').addEventListener('click', () => {
  query = '';
  showAll = false;
  if (state && location.hash !== '#settings') render();
  window.scrollTo(0, 0);
});
$('add').addEventListener('click', () => editItem(null));
// 바깥을 누르면 닫는다. 적던 내용이 사라지지 않게 재료 창은 닫기 버튼으로만 닫는다.
slotDialog.addEventListener('click', (e) => { if (e.target === slotDialog) slotDialog.close(); });
for (const dialog of [slotDialog, itemDialog]) {
  dialog.addEventListener('close', () => {
    if (!dialog.contains(toastBox)) return;
    const open = toastBox.matches(':popover-open');
    ([itemDialog, slotDialog].find((d) => d.open) ?? document.body).append(toastBox);
    if (open) toastBox.showPopover();
  });
}

// 배우자가 고친 내용을 받아 온다. 5분 동안 손대지 않으면 쉬어서 무료 데이터베이스 사용량을 아낀다.
let touched = Date.now();
for (const type of ['pointerdown', 'keydown', 'scroll']) {
  addEventListener(type, () => {
    if (Date.now() - touched > 300000) refresh();
    touched = Date.now();
  }, { passive: true });
}
setInterval(() => {
  if (state && !document.hidden && Date.now() - touched < 300000) refresh();
}, 20000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  touched = Date.now();
  refresh();
});

refresh();
