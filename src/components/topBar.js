// 동행 화면 상단 바: 고양이 이름 + 츄르 게이지(남은 분, 찾은 개수)
import { esc } from '../utils.js';

/**
 * @param {{ subtitle: string, title: string, minutes: number, maxMinutes: number, found: number, total: number }} o
 * @returns {HTMLElement}
 */
export function topBar({ subtitle, title, minutes, maxMinutes, found, total }) {
  const el = document.createElement('header');
  el.className = 'top-bar card';
  el.innerHTML = `
    <div class="top-bar-text">
      <div class="top-bar-sub">${esc(subtitle)}</div>
      <div class="top-bar-title">${esc(title)}</div>
    </div>
    <div class="gauge">
      <div class="gauge-label">츄르 <b class="gauge-min"></b> · <span class="gauge-found"></span></div>
      <div class="gauge-track"><div class="gauge-fill"></div></div>
    </div>`;

  // 단계 4에서 게이지가 줄어들 때 다시 부를 수 있게 갱신 함수를 붙여 둔다
  el.update = ({ minutes: m, found: f }) => {
    el.querySelector('.gauge-min').textContent = `${Math.max(0, Math.ceil(m))}분`;
    el.querySelector('.gauge-found').textContent = `${f}/${total}`;
    const ratio = Math.max(0, Math.min(1, m / maxMinutes));
    el.querySelector('.gauge-fill').style.width = `${ratio * 100}%`;
  };
  el.update({ minutes, found });
  return el;
}
