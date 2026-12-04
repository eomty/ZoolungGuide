// 음성 재생 바 (재생/멈춤, 진행 막대, 시간, 안내 문구)
import { formatTime } from '../utils.js';

const ICON_PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5.5" width="4" height="13" rx="1" fill="currentColor"/><rect x="13.5" y="5.5" width="4" height="13" rx="1" fill="currentColor"/></svg>`;

const NOTE = {
  mp3: '녹음 음성과 자막이 함께 나와요',
  tts: '음성(TTS)과 자막이 함께 나와요',
  none: '이 기기에서는 음성이 안 나와요. 자막을 읽어 주세요',
};

/**
 * @param {ReturnType<import('../voice.js').createNarration>} narration
 * @returns {HTMLElement & { setState, setProgress }}
 */
export function audioBar(narration) {
  const el = document.createElement('div');
  el.className = 'audio';
  el.innerHTML = `
    <div class="audio-bar">
      <button class="audio-play" aria-label="재생">${ICON_PLAY}</button>
      <div class="audio-track"><div class="audio-fill"></div></div>
      <span class="audio-time">${formatTime(narration.estTotal)}</span>
    </div>
    <div class="audio-note"></div>`;

  const btn = el.querySelector('.audio-play');
  const fill = el.querySelector('.audio-fill');
  const time = el.querySelector('.audio-time');
  const note = el.querySelector('.audio-note');

  btn.addEventListener('click', () => narration.toggle());

  el.setState = ({ playing, mode }) => {
    btn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
    btn.setAttribute('aria-label', playing ? '멈춤' : '재생');
    btn.disabled = mode === 'none';
    note.textContent = NOTE[mode] ?? '';
  };
  el.setProgress = (ratio, sec) => {
    fill.style.width = `${Math.min(1, ratio) * 100}%`;
    time.textContent = formatTime(sec);
  };

  el.setState({ playing: false, mode: narration.mode });
  return el;
}
