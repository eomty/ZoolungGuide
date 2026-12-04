// 상단 바: 고양이 이름 + 츄르 게이지(남은 분 또는 "멈춤", 찾은 개수)
import { esc } from '../utils.js';

/**
 * @param {{ subtitle: string, title: string, minutes: number, maxMinutes: number, found: number, total: number, paused?: boolean }} o
 * @returns {HTMLElement & { update }}
 */
export function topBar({ subtitle, title, minutes, maxMinutes, found, total, paused = false }) {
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

  // 게이지가 바뀔 때마다 부른다 (gauge.js의 onGauge)
  el.update = ({ minutes: m, found: f, paused: p }) => {
    const minEl = el.querySelector('.gauge-min');
    minEl.textContent = p ? '멈춤' : `${Math.max(0, Math.ceil(m))}분`;
    el.classList.toggle('paused', !!p);
    el.classList.toggle('empty', !p && m <= 0);
    el.querySelector('.gauge-found').textContent = `${f}/${total}`;
    const ratio = Math.max(0, Math.min(1, m / maxMinutes));
    el.querySelector('.gauge-fill').style.width = `${ratio * 100}%`;
  };
  el.update({ minutes, found, paused });
  return el;
}
