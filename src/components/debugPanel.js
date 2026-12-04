// 디버그 패널 (?debug=1일 때만): 시연 리허설용으로 상태를 바로 바꿔 본다.
import zones from '../data/zones.json';
import cats from '../data/cats.json';
import animals from '../data/animals.json';
import checkpoints from '../data/checkpoints.json';
import config from '../data/config.json';
import { state } from '../state.js';
import { go, currentScreen } from '../router.js';
import { addMinutes } from '../gauge.js';
import { setMuted, isMuted } from '../voice.js';
import { currentBeta } from '../tilt.js';
import { resetAll } from '../reset.js';
import { esc } from '../utils.js';

const SCREENS = [
  ['partner', '1 파트너'],
  ['pickAnimals', '2 동물 고르기'],
  ['home', '3 동행'],
  ['explain', '4 해설'],
  ['ar', '5 AR'],
  ['meal', '6 식사'],
  ['churu', '7 츄르'],
  ['bye', '8 작별'],
];

export function mountDebugPanel() {
  const toggle = document.createElement('button');
  toggle.className = 'debug-toggle';
  toggle.textContent = 'DEBUG';
  document.body.appendChild(toggle);

  const panel = document.createElement('div');
  panel.className = 'debug-panel';
  panel.hidden = true;
  panel.innerHTML = `
    <div class="debug-sheet">
      <div class="debug-head"><b>디버그 패널</b><button data-d="close">닫기</button></div>
      <pre class="debug-status"></pre>

      <div class="debug-group"><span>게이지</span>
        <button data-d="g+">+10분</button><button data-d="g-">−10분</button><button data-d="g0">0으로</button>
      </div>
      <div class="debug-group"><span>위치</span>
        <select data-d="zone">${zones.map((z) => `<option value="${z.id}">${esc(z.name)}</option>`).join('')}</select>
      </div>
      <div class="debug-group"><span>츄르</span>
        <button data-d="churuAll">모두 찾음</button><button data-d="churuReset">처음으로</button>
      </div>
      <div class="debug-group"><span>체험 알림</span>
        <button data-d="program">지금 띄우기</button>
      </div>
      <div class="debug-group"><span>화면</span>
        ${SCREENS.map(([id, label]) => `<button data-screen="${id}">${label}</button>`).join('')}
      </div>
      <div class="debug-group"><span>음성</span>
        <button data-d="mute"></button>
      </div>
      <div class="debug-group"><span>반납</span>
        <button data-d="reset" class="danger">반납 초기화</button>
      </div>
    </div>`;
  document.body.appendChild(panel);

  const statusEl = panel.querySelector('.debug-status');
  const zoneSel = panel.querySelector('[data-d="zone"]');
  const muteBtn = panel.querySelector('[data-d="mute"]');
  let timer = null;

  function refresh() {
    const beta = currentBeta();
    statusEl.textContent = [
      `화면: ${currentScreen()}   고양이: ${state.catId ?? '-'}`,
      `구역: ${state.currentZone ?? '-'}   목적지: ${state.target ? `${state.target.type} ${state.target.id ?? ''}` : '다음 동물'}`,
      `게이지: ${state.gaugeMinutes.toFixed(1)}분${state.gaugePaused ? ' (멈춤)' : ''}   배속: ${config.debugSpeed}배`,
      `츄르: ${state.foundChuru.join(',') || '-'} (${state.churuFound}/${config.churuTotal})   판매대 충전: ${state.feedCharged ? '사용' : '안 씀'}`,
      `순서: ${state.animalOrder.join('→') || '-'}`,
      `만난 동물: ${state.visited.join(',') || '-'}`,
      `절전: ${state.powerSave ? '켬' : '끔'}   기울기: ${beta == null ? '센서 없음' : `${beta.toFixed(0)}°`}`,
    ].join('\n');
    zoneSel.value = state.currentZone ?? '';
    muteBtn.textContent = isMuted() ? '음성 켜기 (지금 꺼짐)' : '음성 끄기';
  }

  // 화면을 다시 그려서 바뀐 상태를 반영 (동행 화면일 때)
  const redrawHome = () => {
    if (currentScreen() === 'home') go('home');
  };

  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    clearInterval(timer);
    if (!panel.hidden) {
      refresh();
      timer = setInterval(refresh, 500);
    }
  });

  panel.addEventListener('click', (e) => {
    if (e.target === panel) panel.querySelector('[data-d="close"]').click();
    const btn = e.target.closest('button');
    if (!btn) return;
    const d = btn.dataset.d;

    if (d === 'close') {
      panel.hidden = true;
      clearInterval(timer);
    } else if (d === 'g+') addMinutes(10);
    else if (d === 'g-') state.gaugeMinutes = Math.max(0.01, state.gaugeMinutes - 10);
    else if (d === 'g0') state.gaugeMinutes = 0.01; // 다음 1초에 0이 되며 화면 7 규칙이 동작
    else if (d === 'churuAll') {
      state.foundChuru = checkpoints.filter((c) => c.type === 'churu').map((c) => c.id);
      state.churuFound = state.foundChuru.length;
      redrawHome();
    } else if (d === 'churuReset') {
      state.foundChuru = [];
      state.churuFound = 0;
      state.feedCharged = false;
      redrawHome();
    } else if (d === 'program') {
      state.alerted = state.alerted.filter((id) => id !== 'demo');
      state.announced = state.announced.filter((id) => id !== 'demo');
      state.demoProgramStart = null;
      state.homeEnteredAt = Date.now() - (config.debugProgramDelaySec + 1) * 1000;
      if (currentScreen() !== 'home') go('home');
    } else if (d === 'mute') setMuted(!isMuted());
    else if (d === 'reset') {
      panel.hidden = true;
      clearInterval(timer);
      resetAll();
    } else if (btn.dataset.screen) {
      const id = btn.dataset.screen;
      // 바로 가도 화면이 비지 않도록 기본값 채우기
      state.catId ??= cats[0].id;
      if (!state.animalOrder.length && id !== 'partner' && id !== 'pickAnimals') {
        state.animalOrder = animals.map((a) => a.id);
      }
      state.startedAt ??= Date.now();
      const sleepy = animals.find((a) => a.oftenSleeping) || animals[0];
      go(id, { animalId: sleepy.id });
      panel.hidden = true;
      clearInterval(timer);
    }
    refresh();
  });

  zoneSel.addEventListener('change', () => {
    state.currentZone = zoneSel.value;
    redrawHome();
  });
}
