// 사진·문구 교체와 카메라 안내 화면.

const STATES = {
  default: { image: 'images/hamster-default.png', alt: '기본 햄스터', text: '손을 보여주세요' },
  rock: { image: 'images/hamster-rock.png', alt: '주먹 쥔 햄스터', text: '솜뭉치 펀치 장전 완료 🥊' },
  v: { image: 'images/hamster-v.png', alt: '브이하는 햄스터', text: '찰칵! 볼주머니 빵빵할 때 찍어줘 📸' },
  paper: { image: 'images/hamster-highfive.png', alt: '하이파이브 햄스터', text: '잠깐! 간식 주고 가셔야죠.' },
};

const PROBLEMS = {
  denied: {
    text: '카메라가 꺼져 있어 손동작을 볼 수 없어요 🐹 카메라를 허용해 주세요.',
    note: '영상은 저장하거나 전송하지 않아요.',
    buttons: ['help', 'retry'],
  },
  notfound: { text: '연결된 카메라를 찾을 수 없어요.', buttons: ['retry'] },
  busy: { text: '다른 앱을 닫고 다시 시도해 주세요.', buttons: ['retry'] },
  ended: { text: '카메라 연결이 끊겼어요.', buttons: ['retry'] },
  unsupported: {
    text: '이 브라우저에서는 카메라를 쓸 수 없어요. 최신 Chrome, Edge, Safari에서 https 주소로 접속해 주세요.',
    buttons: ['reload'],
  },
  model: {
    text: '손동작 인식 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.',
    buttons: ['reload'],
  },
};

const $ = (id) => document.getElementById(id);
let shown = null;

// 전환할 때 끊기지 않도록 사진을 미리 받아 둔다.
const preloaded = Object.values(STATES).map(({ image }) => Object.assign(new Image(), { src: image }));

function setContent(state, text) {
  const { image, alt } = STATES[state];
  $('hamster').src = image;
  $('hamster').alt = alt;
  $('caption').textContent = text;
}

function setButtons(names) {
  for (const name of ['help', 'retry', 'reload']) $(`${name}-button`).hidden = !names.includes(name);
}

function clearProblem() {
  $('problem-note').hidden = true;
  $('help').hidden = true;
  $('help-button').setAttribute('aria-expanded', 'false');
  setButtons([]);
}

export function showLoading() {
  shown = null;
  clearProblem();
  setContent('default', '햄스터가 준비 중이에요');
}

export function showState(state) {
  if (state === shown) return;
  shown = state;
  clearProblem();
  setContent(state, STATES[state].text);
}

export function showProblem(kind) {
  const { text, note, buttons } = PROBLEMS[kind];
  shown = null;
  clearProblem();
  setContent('default', text);
  $('problem-note').textContent = note ?? '';
  $('problem-note').hidden = !note;
  setButtons(buttons);
}

export function showPreview(visible) {
  $('preview').hidden = !visible;
}

function detectBrowser(userAgent) {
  if (/Edg\//.test(userAgent)) return 'edge';
  if (/Chrome\//.test(userAgent)) return 'chrome';
  if (/Safari\//.test(userAgent)) return 'safari';
  return null;
}

export function initUi({ onRetry }) {
  // 지금 쓰는 브라우저의 안내를 맨 위에 올려 강조한다.
  const current = document.querySelector(`[data-browser="${detectBrowser(navigator.userAgent)}"]`);
  if (current) {
    current.classList.add('current');
    current.parentElement.prepend(current);
  }

  // iOS Safari는 viewport의 확대 금지를 무시해서 두 손가락 확대를 직접 막는다.
  if (matchMedia('(pointer: coarse)').matches) {
    document.addEventListener('gesturestart', (event) => event.preventDefault());
  }

  $('retry-button').addEventListener('click', onRetry);
  $('reload-button').addEventListener('click', () => location.reload());
  $('help-button').addEventListener('click', () => {
    $('help').hidden = !$('help').hidden;
    $('help-button').setAttribute('aria-expanded', String(!$('help').hidden));
  });
}
