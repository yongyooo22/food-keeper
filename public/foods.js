// 음식 캐릭터 그림. 몸은 재료마다 다르고, 얼굴은 남은 기한에 따라 바뀐다.
// 모든 그림은 64×64 칸에 그린다. face는 얼굴 가운데 좌표, 셋째 값은 얼굴 크기.

const FOODS = {
  box: { face: [32, 42], art: '<rect x="8" y="24" width="48" height="32" rx="9" fill="#bfe6f5"/><rect x="5" y="14" width="54" height="12" rx="6" fill="#6cc3e0"/><path d="M27 20h10" stroke="#fff"/>' },
  banchan: { face: [32, 43], art: '<path d="M14 26c2-9 8-13 12-9 3-8 13-7 14 0 6-3 10 3 10 9z" fill="#8ecb6a"/><path d="M22 20l5 5m9-8l-2 8" stroke-width="2"/><path d="M6 26h52c0 18-9 30-26 30S6 44 6 26z" fill="#fff"/><path d="M10 33h4m36 0h4" stroke="#7db9e8" stroke-width="3"/>' },
  kimchi: { face: [32, 41], art: '<path d="M32 57c-15 0-22-9-20-22 1-8 4-15 9-23 3-5 8-5 11-1 3-4 8-4 11 1 5 8 8 15 9 23 2 13-5 22-20 22z" fill="#ff8f70"/><path d="M21 12c-5-2-9 2-7 8 4 0 7-2 8-5zm22 0c5-2 9 2 7 8-4 0-7-2-8-5z" fill="#a9d66b"/><path d="M32 12v14m-9-9c-1 6-3 10-5 14m23-14c1 6 3 10 5 14" stroke="#d94b38" stroke-width="2"/>' },
  soup: { face: [32, 42], art: '<path d="M23 15c-3-4 3-5 0-10m9 10c-3-4 3-5 0-10m9 10c-3-4 3-5 0-10" stroke="#b9a6a0" stroke-width="2.5"/><rect x="2" y="29" width="60" height="9" rx="4.5" fill="#f2a24b"/><path d="M9 25h46v18c0 9-6 14-14 14H23C15 57 9 52 9 43z" fill="#ffc069"/><rect x="7" y="20" width="50" height="8" rx="4" fill="#ffdf9e"/>' },
  meat: { face: [30, 38], art: '<path d="M9 25c4-13 22-17 36-11 13 6 14 22 6 32-8 9-24 12-35 5C7 45 6 34 9 25z" fill="#fff0ea"/><path d="M14 27c4-9 18-12 28-8 10 4 11 16 4 23-7 8-18 9-26 4-7-4-8-12-6-19z" fill="#ff9d9d" stroke="none"/><circle cx="45" cy="24" r="4" fill="#fff0ea"/><path d="M19 25c3-3 7-4 11-4" stroke="#fff0ea"/>' },
  ground: { face: [33, 36, .9], art: '<path d="M12 45c-3-8 2-12 6-13-1-8 6-11 10-9 2-7 12-6 13 1 7-1 10 5 8 9 5 2 6 8 3 13z" fill="#f58b8b"/><path d="M20 33c3-2 5 1 8-1m8-6c3-1 4 2 7 1" stroke="#ffc9c4" stroke-width="2.5"/><path d="M5 45h54l-5 11H10z" fill="#fff"/>' },
  chicken: { face: [28, 28], art: '<path d="M41 41l9 9c-3 5 2 8 5 5 4-1 4-7-1-7l-8-10z" fill="#fff6e6"/><path d="M10 34C4 20 14 7 28 7s24 11 21 24c-2 9-7 14-15 15-10 2-20-2-24-12z" fill="#f3a955"/><path d="M15 22c1-5 5-8 9-9" stroke="#ffdca6" stroke-width="3"/>' },
  fish: { face: [23, 33], art: '<path d="M44 32l15-13c2 8 2 18 0 26z" fill="#5fa8d8"/><path d="M28 17l8-8 6 12z" fill="#5fa8d8"/><path d="M4 33c7-14 18-18 28-17 9 1 15 8 18 16-4 9-10 15-19 16-11 1-21-4-27-15z" fill="#8fd0ee"/><path d="M36 25c4 5 4 11 0 16m6-12c2 3 2 6 0 8" stroke="#5fa8d8"/>' },
  shrimp: { face: [27, 25], art: '<path d="M15 14C8 10 5 6 4 3m16 8C15 7 13 4 13 1" stroke-width="2"/><path d="M10 27c0-13 13-19 26-16 14 3 21 14 19 26-2 11-11 18-22 17l-8 6-3-9c5-2 10-2 14-5 4-4 3-10-3-10H19c-6 0-9-4-9-9z" fill="#ff9f7a"/><path d="M44 15l-6 13m16 1l-12 6m9 11l-10-6" stroke="#e8663f"/><path d="M20 37l-3 5m9-5l-2 5" stroke-width="2"/>' },
  squid: { face: [32, 32, .85], art: '<path d="M18 43c-6 6-3 13-9 14m17-13c-2 7 1 10-3 15m15-15c2 7-1 10 3 15m5-16c6 6 3 13 9 14" stroke-width="5"/><path d="M18 43c-6 6-3 13-9 14m17-13c-2 7 1 10-3 15m15-15c2 7-1 10 3 15m5-16c6 6 3 13 9 14" stroke="#ffc2d4" stroke-width="2"/><path d="M32 3L12 19l9 3c-3 8-5 15-4 20 1 6 29 6 30 0 1-5-1-12-4-20l9-3z" fill="#ffc2d4"/>' },
  clam: { face: [32, 37], art: '<path d="M32 55c-5 0-8-1-10-4C10 48 4 40 6 30 9 17 20 10 32 10s23 7 26 20c2 10-4 18-16 21-2 3-5 4-10 4z" fill="#f7d9b0"/><path d="M32 11v13M20 14l5 12m19-12l-5 12M10 23l9 8m35-8l-9 8" stroke="#d29c62"/>' },
  sausage: { face: [32, 33], art: '<path d="M10 22l-7-4m0 8l7-2m44 18l7 4m0-8l-7 2"/><path d="M9 22c4-7 12-6 19-3s13 7 21 9c9 2 10 12 5 17-6 5-16 3-25-1S9 37 8 32c-1-3-1-7 1-10z" fill="#f47c5c"/><path d="M16 20l-3 6m35 14l-3 6" stroke="#ffc4ab" stroke-width="3"/>' },
  bacon: { face: [32, 33], art: '<path d="M6 19c7-7 13 5 20-1s13 5 19-1 9-1 13-2v28c-7 6-13-5-20 1s-13-5-19 1-9 1-13 2z" fill="#f58a7c"/><path d="M7 27c7-7 13 5 20-1s13 5 19-1 9-1 11-2" stroke="#ffe2d2" stroke-width="4"/><path d="M7 42c7-6 13 4 20-1s13 4 19-1 8-1 11-2" stroke="#ffe2d2" stroke-width="4"/>' },
  egg: { face: [32, 38], art: '<path d="M32 5c11 0 21 17 21 31 0 13-9 21-21 21S11 49 11 36C11 22 21 5 32 5z" fill="#fff3dc"/><path d="M20 22c2-4 4-7 7-9" stroke="#fff" stroke-width="3.5"/>' },
  milk: { face: [32, 42], art: '<path d="M14 25l7-13h22l7 13v28c0 3-2 5-5 5H19c-3 0-5-2-5-5z" fill="#fff"/><path d="M14 25h36v7H14z" fill="#7cc4f0"/><rect x="20" y="5" width="24" height="8" rx="3" fill="#7cc4f0"/><path d="M14 25l7-13 6 13" stroke-width="2"/>' },
  yogurt: { face: [32, 40], art: '<path d="M12 20h40l-5 33c0 3-3 5-6 5H23c-3 0-6-2-6-5z" fill="#ffd6e4"/><rect x="8" y="12" width="48" height="10" rx="5" fill="#fff"/><path d="M42 12l6-9" stroke-width="4"/><path d="M22 17h7" stroke="#ff9dbd"/>' },
  cheese: { face: [30, 41], art: '<path d="M5 31L40 10c12 1 19 10 19 21v20c0 2-2 4-4 4H9c-2 0-4-2-4-4z" fill="#ffd34e"/><path d="M5 31h54" /><circle cx="50" cy="46" r="4.5" fill="#f3b32c"/><circle cx="40" cy="22" r="4" fill="#f3b32c"/><path d="M12 50h1" stroke="#f3b32c" stroke-width="5"/>' },
  butter: { face: [28, 38], art: '<path d="M8 27l10-11h38v24L46 51H8z" fill="#ffe27a"/><path d="M8 27h38v24m0-24l10-11"/><path d="M46 27l10-11v24L46 51z" fill="#f6c94c"/><path d="M3 52h58" stroke-width="4"/>' },
  tofu: { face: [28, 39], art: '<path d="M8 26l9-11h39v26L47 54H12c-2 0-4-2-4-4z" fill="#fffdf4"/><path d="M47 26l9-11v26l-9 13z" fill="#ece3cf"/><path d="M8 26h39v28"/><path d="M22 20h8m6 0h6" stroke="#ddd0b4" stroke-width="2"/>' },
  lettuce: { face: [32, 37], art: '<path d="M32 58c-5 0-6-4-6-8-9 1-15-4-14-11-7-3-7-11-2-14-2-8 5-12 10-10 2-8 9-10 12-7 3-3 10-1 12 7 5-2 12 2 10 10 5 3 5 11-2 14 1 7-5 12-14 11 0 4-1 8-6 8z" fill="#a4da6d"/><path d="M32 14v12m-10-4l6 7m14-7l-6 7" stroke="#e6f7c6" stroke-width="3"/>' },
  spinach: { face: [32, 31, .85], art: '<path d="M28 45h8v13h-8z" fill="#ff9d9d"/><path d="M15 27c-10 0-12 13-3 18 7 3 14 0 17-4zm34 0c10 0 12 13 3 18-7 3-14 0-17-4z" fill="#4fae64"/><path d="M32 4c12 6 17 18 14 30-2 8-7 13-14 13s-12-5-14-13C15 22 20 10 32 4z" fill="#6cc67a"/><path d="M32 10v11" stroke="#c9f0c5"/>' },
  cabbage: { face: [32, 38], art: '<circle cx="32" cy="33" r="25" fill="#c9ea9a"/><path d="M8 28c7-3 13 0 16 5M56 28c-7-3-13 0-16 5M32 8c-4 6-4 11 0 17M20 12c0 6 2 9 5 12m19-12c0 6-2 9-5 12" stroke="#8fc25c"/>' },
  greenonion: { face: [32, 43, .55], art: '<path d="M27 33L13 6c7 1 14 10 17 21L32 3c5 7 6 16 4 24l13-20c3 9-3 19-12 27z" fill="#63bd6a"/><path d="M24 32h16v18c0 4-3 6-8 6s-8-2-8-6z" fill="#fffef2"/><path d="M28 56l-2 5m6-5v6m4-6l2 5" stroke-width="2"/>' },
  onion: { face: [32, 40], art: '<path d="M32 14c-1-4-4-6-3-10m3 10c1-4 4-5 4-9" stroke-width="2.5"/><path d="M32 12c4 7 25 9 25 26 0 12-11 19-25 19S7 50 7 38c0-17 21-19 25-26z" fill="#f6c18a"/><path d="M27 21c-8 5-12 10-12 17m22-17c8 5 12 10 12 17" stroke="#d98f4a" stroke-width="2"/>' },
  carrot: { face: [32, 31, .85], art: '<path d="M32 17C24 14 22 8 23 3c5 1 8 5 9 10 0-5 2-10 6-12 3 5 1 12-6 16z" fill="#6cc36b"/><path d="M16 23c3-8 29-8 32 0 2 9-6 36-16 37-10-1-18-28-16-37z" fill="#ff9d47"/><path d="M19 42h7m12 6h5M17 33h2" stroke="#e0722a"/>' },
  cucumber: { face: [32, 33, .8], art: '<path d="M22 11c4-8 16-8 20 0 5 12 5 30 0 42-4 7-16 7-20 0-5-12-5-30 0-42z" fill="#6fc26a"/><path d="M28 13v8m8-9v6m-8 29v5m8-6v6" stroke="#b9eca0"/>' },
  squash: { face: [32, 40], art: '<path d="M28 14l-2-9h11l-1 9z" fill="#5a9e4b"/><path d="M23 18c3-6 15-6 18 0 2 6 9 12 9 23 0 10-7 17-18 17s-18-7-18-17c0-11 7-17 9-23z" fill="#a5d96a"/><path d="M28 19c-1 5-3 7-4 10m12-10c1 5 3 7 4 10" stroke="#dff5b5"/>' },
  pepper: { face: [30, 33, .8], art: '<path d="M31 14c0-5 3-9 8-11" stroke-width="4"/><path d="M17 20c2-9 24-9 27 0 2 13-1 29-17 38-5 2-8-1-5-5 3-6-7-20-5-33z" fill="#f8604f"/><path d="M17 20c3-8 24-8 27 0-4 4-7-1-9 1s-6 2-8 0-6 3-10-1z" fill="#67b961"/>' },
  broccoli: { face: [32, 30], art: '<path d="M24 38h16l-2 17c-1 4-11 4-12 0z" fill="#c4e48c"/><path d="M15 42C5 42 3 30 11 26 9 16 19 11 25 15c3-9 16-8 17 1 8-3 15 3 12 11 7 5 4 15-6 15-5 5-13 4-16 1-4 3-12 4-17-1z" fill="#57b35f"/><path d="M22 20h1m18 0h1M14 32h1m34 0h1" stroke="#a6e0a0" stroke-width="4"/>' },
  mushroom: { face: [32, 43, .75], art: '<path d="M21 33h22c1 9 3 14 1 20-2 6-22 6-24 0-2-6 0-11 1-20z" fill="#fff3df"/><path d="M5 31C6 15 18 6 32 6s26 9 27 25c0 7-54 7-54 0z" fill="#e39a6a"/><path d="M19 21h1m12-6h1m12 9h1" stroke="#fff3df" stroke-width="7"/>' },
  tomato: { face: [32, 38], art: '<path d="M32 14c14-5 26 4 26 20 0 15-11 24-26 24S6 49 6 34c0-16 12-25 26-20z" fill="#ff6f5e"/><path d="M32 17c-5 6-10 4-13 2 3-1 5-3 7-5-3-1-4-3-5-5 4-1 8 0 11 4 3-4 7-5 11-4-1 2-2 4-5 5 2 2 4 4 7 5-3 2-8 4-13-2z" fill="#67b961"/>' },
  apple: { face: [32, 37], art: '<path d="M32 17c0-5 1-9 4-12" stroke-width="3.5"/><path d="M37 11c4-6 11-6 15-3-3 6-9 7-15 3z" fill="#7bcb63"/><path d="M32 17c7-5 25-4 25 15 0 14-9 26-17 26-3 0-5-2-8-2s-5 2-8 2C16 58 7 46 7 32c0-19 18-20 25-15z" fill="#ff7a70"/><path d="M14 32c0-5 2-8 5-9" stroke="#ffc6bd" stroke-width="3.5"/>' },
  peach: { face: [32, 39], art: '<path d="M32 16c5-9 14-10 20-7-3 8-11 11-20 7zm0 0c-4-7-11-8-16-5 3 6 9 8 16 5z" fill="#83cc68"/><path d="M32 17c14-6 26 4 26 18 0 13-12 23-26 23S6 48 6 35c0-14 12-24 26-18z" fill="#ffb7a3"/><path d="M32 17c-4 4-6 8-6 12" stroke="#f08872"/>' },
  citrus: { face: [32, 37], art: '<path d="M33 13c4-8 13-9 18-6-3 7-11 10-18 6z" fill="#6cbf5b"/><ellipse cx="32" cy="35" rx="26" ry="22.5" fill="#ffa93f"/><path d="M29 17l3 2 4-2" stroke-width="2"/><path d="M13 32c1-5 4-8 7-10" stroke="#ffd796" stroke-width="3.5"/>' },
  strawberry: { face: [32, 36], art: '<path d="M32 60C18 56 6 38 9 24c2-8 13-11 23-8 10-3 21 0 23 8 3 14-9 32-23 36z" fill="#ff6b7d"/><path d="M32 21c-6 5-13 5-18 0 3-1 5-3 6-6 4-3 8-3 12-1V5v9c4-2 8-2 12 1 1 3 3 5 6 6-5 5-12 5-18 0z" fill="#6cc36b"/><path d="M17 31v1m30-1v1M24 48v1m16-1v1m-8 3v1" stroke="#ffe08a" stroke-width="3"/>' },
  blueberry: { face: [32, 39], art: '<circle cx="32" cy="35" r="24" fill="#7f93e6"/><path d="M21 19l5-3 1-6 5 4 5-4 1 6 5 3-5 4H26z" fill="#5165bd"/><path d="M14 35c0-5 2-9 5-11" stroke="#c4cffb" stroke-width="3.5"/>' },
  grape: { face: [32, 33], art: '<path d="M32 13V4" stroke-width="3.5"/><path d="M34 9c6-6 13-4 16 0-5 5-11 5-16 0z" fill="#7bcb63"/><g fill="#a985e0"><circle cx="32" cy="52" r="8"/><circle cx="23" cy="42" r="9"/><circle cx="41" cy="42" r="9"/><circle cx="15" cy="27" r="9.5"/><circle cx="49" cy="27" r="9.5"/><circle cx="32" cy="29" r="14"/></g><path d="M24 22c1-2 3-3 5-4" stroke="#dccbfa" stroke-width="3"/>' },
  melon: { face: [32, 31], art: '<path d="M4 20h56c0 20-12 35-28 35S4 40 4 20z" fill="#5fba63"/><path d="M10 20h44c0 15-9 27-22 27S10 35 10 20z" fill="#ff7f7f" stroke="#e8f7c8" stroke-width="3"/><path d="M4 20h56"/><path d="M18 27v2m28-2v2M24 40v1m16-1v1" stroke-width="3"/>' },
  jar: { face: [32, 41], art: '<rect x="10" y="19" width="44" height="39" rx="11" fill="#f4775f"/><rect x="13" y="7" width="38" height="13" rx="5" fill="#ffd34e"/><path d="M17 31c0-3 2-5 5-5" stroke="#ffc0b0" stroke-width="3.5"/>' },
  dumpling: { face: [32, 40], art: '<path d="M4 44c0-17 12-29 28-29s28 12 28 29c0 7-56 7-56 0z" fill="#fff4dd"/><path d="M14 27l5 6m4-13l3 8m6-12v9m9-5l-3 8m12-1l-5 6" stroke="#dcb98a"/>' },
  bottle: { face: [32, 42], art: '<rect x="25" y="3" width="14" height="8" rx="3" fill="#ff8d7e"/><path d="M27 11h10v8c0 4 10 5 10 14v20c0 4-2 6-6 6H23c-4 0-6-2-6-6V33c0-9 10-10 10-14z" fill="#a9e3d2"/>' },
  bread: { face: [32, 39], art: '<path d="M12 29C3 25 6 9 20 9h24c14 0 17 16 8 20v22c0 3-2 5-5 5H17c-3 0-5-2-5-5z" fill="#ffe2ac"/><path d="M12 29C3 25 6 9 20 9h24c14 0 17 16 8 20" stroke="#c9803f" stroke-width="4"/>' },
  rice: { face: [32, 43], art: '<path d="M10 30c0-14 9-22 22-22s22 8 22 22z" fill="#fff"/><path d="M24 17h2m8-2h2m3 8h2m-20 2h2" stroke="#d9d2c8" stroke-width="2.5"/><path d="M5 29h54c0 17-9 29-27 29S5 46 5 29z" fill="#8fc9f2"/>' },
};

// 이름에 이런 낱말이 있으면 종류보다 먼저 이 그림을 쓴다.
const WORDS = [
  ['dumpling', ['만두', '교자']], ['bread', ['빵', '식빵', '베이글', '토스트', '떡볶이떡']],
  ['jar', ['고추장', '된장', '쌈장', '잼', '소스', '케첩', '마요', '피클', '장아찌', '간장']],
  ['bottle', ['주스', '음료', '콜라', '사이다', '맥주', '소주', '와인', '생수', '두유', '드레싱', '식초', '참기름']],
  ['blueberry', ['블루베리']], ['rice', ['밥']], ['peach', ['복숭아']],
];
const KIND_FOOD = {
  banchan: 'banchan', kimchi: 'kimchi', leftover: 'soup', beefpork: 'meat', ground: 'ground', poultry: 'chicken',
  fish: 'fish', shrimp: 'shrimp', squid: 'squid', clam: 'clam', ham: 'sausage', bacon: 'bacon', egg: 'egg', milk: 'milk',
  yogurt: 'yogurt', cheese: 'cheese', butter: 'butter', tofu: 'tofu', lettuce: 'lettuce', spinach: 'spinach',
  cabbage: 'cabbage', greenonion: 'greenonion', onion: 'onion', carrot: 'carrot', cucumber: 'cucumber', squash: 'squash',
  pepper: 'pepper', broccoli: 'broccoli', mushroom: 'mushroom', tomato: 'tomato', apple: 'apple', pear: 'peach',
  citrus: 'citrus', berry: 'strawberry', grape: 'grape', melon: 'melon',
};

export function foodFor(name, kindId) {
  const hit = WORDS.find(([, words]) => words.some((w) => name.includes(w)));
  return hit?.[0] ?? KIND_FOOD[kindId] ?? 'box';
}

// 냉장고 위쪽에 붙는 얼굴. 기한이 지난 재료가 있으면 걱정하는 표정이 된다.
export function fridgeFace(mood) {
  const span = document.createElement('span');
  span.className = 'fridge-face';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="-24 -9 48 20" fill="none" stroke="#4b2e2b" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${FACES[mood]}</svg>`;
  return span;
}

const EYES = '<path d="M-8 0v.6M8 0v.6" stroke-width="5.4"/>';
const CHEEKS = '<path d="M-13.4 5.2h.8M12.6 5.2h.8" stroke="#ff8fa3" stroke-width="4.6" opacity=".8"/>';
const FACES = {
  ok: `${CHEEKS}${EYES}<path d="M-3.6 3.6c1.6 3.6 5.6 3.6 7.2 0" stroke-width="2.3"/>`,
  soon: `${CHEEKS}${EYES}<ellipse cy="6" rx="2.2" ry="2.7" fill="#4b2e2b" stroke="none"/><path d="M15.500-11c3 4 3.600 7 0 7s-3-3 0-7z" fill="#8fdcff" stroke-width="1.500"/>`,
  over: '<path d="M-10.500-2.500l5 5m0-5l-5 5m16-5l5 5m0-5l-5 5" stroke-width="2.500"/><path d="M-4 8.500c1.600-3.400 6.400-3.400 8 0" stroke-width="2.300"/>',
  none: `${CHEEKS}${EYES}<path d="M-2.600 5h5.200" stroke-width="2.300"/>`,
};

// 그림 문자열은 모두 이 파일 안의 고정된 값이라 innerHTML로 넣어도 안전하다.
export function foodArt(food, mood = 'ok') {
  const { art, face: [x, y, scale = 1] } = FOODS[food] ?? FOODS.box;
  const span = document.createElement('span');
  span.className = `food ${mood}`;
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="0 0 64 64" fill="none" stroke="#4b2e2b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${art}<g transform="translate(${x} ${y}) scale(${scale})">${FACES[mood] ?? FACES.ok}</g></svg>`;
  return span;
}
