// 식재료 지키미 토끼. 국자와 냄비 뚜껑 방패를 들고 냉장고를 지킨다.
// 그림 문자열은 모두 이 파일 안의 고정된 값이라 innerHTML로 넣어도 안전하다.

const INK = '#4b2e2b';

const EARS = `
  <path d="M54 58C40 46 32 24 37 12c4-8 13-7 17 1 5 10 7 26 7 42z" fill="#fff"/>
  <path d="M51 47c-6-9-9-20-7-29 1-3 4-3 5 0 3 8 5 18 5 28z" fill="#ffb9c6" stroke="none"/>
  <path d="M86 58c0-16 1-30 8-40 5-7 14-6 17 1 4 11-6 29-17 39z" fill="#fff"/>
  <path d="M93 46c1-10 3-18 7-24 2-3 5-2 5 1 0 8-5 17-11 24z" fill="#ffb9c6" stroke="none"/>`;

const HAT = `
  <path d="M55 52V38c-9-1-12-14-2-18 1-10 14-13 20-7 6-6 20-3 20 7 10 4 7 17-2 18v14z" fill="#fff"/>
  <path d="M64 42v-7m9 7v-8m9 8v-7" stroke="#e3cfc8"/>
  <path d="M55 45h36v9H55z" fill="#ff9fb2"/>`;

const HEAD = '<path d="M73 50c23 0 38 13 38 31 0 17-16 27-38 27s-38-10-38-27c0-18 15-31 38-31z" fill="#fff"/>';

const CHEEKS = '<path d="M47 89h3M96 89h3" stroke="#ffb0bf" stroke-width="9"/>';
const NOSE = '<path d="M70.500 84h5L73 86.500z" fill="#ff8fa3" stroke-width="2"/>';
const EYES = '<path d="M57 79v2M89 79v2" stroke-width="8"/><path d="M58.500 77.800v.1M90.500 77.800v.1" stroke="#fff" stroke-width="2.800"/>';
const FACES = {
  // 이상 무!
  happy: `${CHEEKS}<path d="M52 81c2-6 8-6 10 0M84 81c2-6 8-6 10 0"/>${NOSE}<path d="M73 87c-1 5-8 5-9 1m9-1c1 5 8 5 9 1"/><path d="M69.500 91.500c0 6 7 6 7 0" fill="#ff8fa3" stroke-width="2.200"/>`,
  // 곧 먹어야 해요
  hurry: `${CHEEKS}${EYES}${NOSE}<path d="M73 87c-1 5-8 5-9 1m9-1c1 5 8 5 9 1"/>`,
  // 기한이 지났어요
  alarm: `${CHEEKS}${EYES}<path d="M50 72l9-4m37 4l-9-4"/>${NOSE}<ellipse cx="73" cy="94" rx="4.500" ry="5" fill="#ff8fa3"/><path d="M103 59c4 6 5 10 0 10s-4-4 0-10z" fill="#8fdcff" stroke-width="2.200"/>`,
  // 냉장고가 비었어요
  idle: `${CHEEKS}<path d="M52 80h10M84 80h10"/>${NOSE}<path d="M73 87c-1 4-6 4-7 1m7-1c1 4 6 4 7 1"/>`,
};

const BODY = `
  <path d="M56 146c-8 0-9-9 0-10h12v10zm34 0c8 0 9-9 0-10H78v10z" fill="#fff"/>
  <path d="M51 104h44c6 10 10 22 7 36-10 5-48 5-58 0-3-14 1-26 7-36z" fill="#fff"/>
  <path d="M55 105h36c1 4 4 7 5 11 1 6 1 11 0 16-9 4-37 4-46 0-1-5-1-10 0-16 1-4 4-7 5-11z" fill="#8fdcc4"/>
  <path d="M62 121h22v4c0 5-4 7-11 7s-11-2-11-7z" fill="#c9f1e4"/>
  <path d="M66 120c0-7 14-7 14 0z" fill="#ff9d47"/><path d="M73 114l-3-3m3 3l3-3" stroke="#4fae64" stroke-width="3.500"/>`;

const LID = `
  <path d="M46 111c-6 1-12 4-16 8" stroke-width="13"/><path d="M46 111c-6 1-12 4-16 8" stroke="#fff" stroke-width="7.500"/>
  <circle cx="24" cy="121" r="19" fill="#ffd34e"/>
  <circle cx="24" cy="121" r="12.500" stroke="#f0ae2d" stroke-width="2.500"/>
  <circle cx="24" cy="121" r="4.500" fill="#ff8d7e"/>
  <path d="M11 113c1-3 3-5 6-6" stroke="#fff3c4"/>`;

const LADLE = `
  <g class="ladle">
    <path d="M125 128V72" stroke-width="8"/><path d="M125 127V72" stroke="#c9d6dc" stroke-width="3"/>
    <path d="M110 55h30c0 11-6 18-15 18s-15-7-15-18z" fill="#dce6ea"/>
    <path d="M116 60c1 4 3 6 5 7" stroke="#fff"/>
  </g>
  <path d="M99 111c8 3 16 3 23-4" stroke-width="13"/><path d="M99 111c8 3 16 3 23-4" stroke="#fff" stroke-width="7.500"/>
  <circle cx="124" cy="105" r="6.500" fill="#fff"/>`;

function wrap(className, viewBox, art) {
  const span = document.createElement('span');
  span.className = className;
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="${viewBox}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
  return span;
}

// 온몸이 나오는 토끼
export function rabbit(mood = 'happy') {
  return wrap('rabbit', '2 4 142 145', `${BODY}<g class="head">${EARS}${HAT}${HEAD}${FACES[mood]}</g>${LADLE}${LID}`);
}

// 냉장고 위로 고개를 내민 토끼
export function peekingRabbit(mood = 'happy') {
  return wrap('peek', '26 4 94 100', `${EARS}${HAT}${HEAD}${FACES[mood]}
    <path d="M42 106c-1-13 13-13 13 0zm49 0c0-13 14-13 13 0z" fill="#fff"/>`);
}
