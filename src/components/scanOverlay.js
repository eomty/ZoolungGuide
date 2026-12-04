// QR 읽기 화면: 동행 화면 위에 덮는 판. 카메라는 아래층 것을 그대로 쓴다.
import { startScan, stopScan } from '../qr.js';
import { startCamera, stopCamera, isCameraOn } from '../camera.js';
import { state } from '../state.js';
import { parseCode, handleCheckpoint, checkpoints } from '../checkpoints.js';
import { DEBUG, esc } from '../utils.js';

const ICON_CLOSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`;

/**
 * 읽기 화면 열기
 * @param {HTMLElement} parent 덮을 화면
 * @returns {() => void} 닫기 함수
 */
export function openScanOverlay(parent) {
  const el = document.createElement('div');
  el.className = 'scan-overlay';
  el.innerHTML = `
    <button class="scan-close" aria-label="닫기">${ICON_CLOSE}</button>
    <div class="scan-guide">표지판 QR을 네모 안에 비춰 주세요</div>
    <div class="scan-frame"><span></span><span></span><span></span><span></span></div>
    <div class="scan-status" role="status"></div>
    ${
      DEBUG
        ? `<div class="scan-debug">
             <div class="scan-debug-title">디버그: 눌러서 QR 인식 흉내</div>
             <div class="scan-debug-list">
               ${checkpoints.map((c) => `<button data-code="${esc(c.code)}">${esc(c.label)}</button>`).join('')}
             </div>
           </div>`
        : ''
    }`;
  parent.appendChild(el);
  // 읽는 동안 동행 화면 내용(고양이·말풍선)을 숨겨 카메라만 보이게
  parent.classList.add('scanning');

  const status = el.querySelector('.scan-status');
  let closed = false;
  let lastBad = { text: '', at: 0 };

  function close() {
    if (closed) return;
    closed = true;
    stopScan();
    el.remove();
    parent.classList.remove('scanning');
    // 절전 모드에서 QR 읽으려고 잠깐 켠 카메라는 다시 끈다
    if (state.powerSave) stopCamera();
  }

  // 인식 결과 처리. true를 돌려주면 읽기를 멈춤
  function onText(text) {
    const result = parseCode(text);
    if (!result.ok) {
      // 같은 잘못된 QR은 2초에 한 번만 안내
      const now = Date.now();
      if (text !== lastBad.text || now - lastBad.at > 2000) {
        status.textContent = result.message;
        lastBad = { text, at: now };
      }
      return false;
    }
    navigator.vibrate?.(80);
    close();
    handleCheckpoint(result.checkpoint);
    return true;
  }

  el.querySelector('.scan-close').addEventListener('click', close);
  el.querySelectorAll('[data-code]').forEach((btn) =>
    btn.addEventListener('click', () => onText(btn.dataset.code))
  );

  // 카메라가 꺼져 있으면 다시 켜 본다 (체크포인트 버튼 클릭 안이라 권한 요청 가능)
  (async () => {
    if (!isCameraOn()) {
      status.textContent = '카메라를 켜는 중...';
      const ok = await startCamera();
      if (closed) return;
      if (!ok) {
        status.textContent = '카메라를 켤 수 없어요. 크롬 설정에서 카메라를 허용해 주세요';
        return;
      }
      status.textContent = '';
    }
    if (!closed) startScan(onText);
  })();

  return close;
}
