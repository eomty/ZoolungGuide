// 한 페이지 앱 화면 전환
// - #screen 안의 내용만 바꾼다. 카메라(<video>)는 건드리지 않으므로 스트림이 끊기지 않는다.
// - 주소(URL)는 바꾸지 않는다. (대여 태블릿에서 뒤로가기로 흐름이 깨지지 않게)
import { hideToast } from './components/toast.js';

const screens = {};
let current = null;
let cleanup = null;

/** 화면 등록. screen = { render(root, params) → (선택) 정리 함수 } */
export function register(name, screen) {
  screens[name] = screen;
}

/** 화면 이동 */
export function go(name, params = {}) {
  const screen = screens[name];
  if (!screen) {
    console.error(`[router] 없는 화면: ${name}`);
    return;
  }

  // 이전 화면 정리 (타이머, 이벤트 등). 이전 화면의 안내 문구도 지운다
  if (typeof cleanup === 'function') cleanup();
  cleanup = null;
  hideToast();

  const root = document.getElementById('screen');
  root.innerHTML = '';
  root.className = `screen screen-${name}`;
  root.scrollTop = 0;
  document.body.dataset.screen = name;

  current = name;
  cleanup = screen.render(root, params) || null;
}

export function currentScreen() {
  return current;
}
