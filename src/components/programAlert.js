// 체험 알림 카드 (동행 화면 위쪽, 목업 3)
import { esc } from '../utils.js';

const ICON_BELL = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></g></svg>`;

/**
 * @param {{ time: string, place: string }} program
 * @param {() => void} onGo "가볼래!"를 눌렀을 때
 */
export function programAlert(program, onGo) {
  const el = document.createElement('div');
  el.className = 'program-alert';
  el.innerHTML = `
    <span class="program-bell">${ICON_BELL}</span>
    <div class="program-text">
      <div>곧 특별 체험 시간이래, 가볼래?</div>
      <div class="program-sub">${esc(program.time)} · ${esc(program.place)}</div>
    </div>
    <button class="program-go">가볼래!</button>`;
  el.querySelector('.program-go').addEventListener('click', onGo);
  return el;
}
