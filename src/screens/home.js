// 화면 3: 동행 메인 (카메라 배경 + 고양이 + 말풍선 + 츄르 게이지 + 길 안내)
// 체크포인트 버튼은 QR 읽기 화면을 연다. 나머지 버튼은 아직 자리만 있다 ("준비 중").
import animals from '../data/animals.json';
import cats from '../data/cats.json';
import config from '../data/config.json';
import { state } from '../state.js';
import { nextStep } from '../route.js';
import { zoneName } from '../checkpoints.js';
import { say } from '../voice.js';
import { catSvg } from '../components/catArt.js';
import { bubble } from '../components/bubble.js';
import { topBar } from '../components/topBar.js';
import { toast } from '../components/toast.js';
import { arrowSvg } from '../components/arrow.js';
import { startDust } from '../components/dust.js';
import { openScanOverlay } from '../components/scanOverlay.js';
import { esc, josa, hasBatchim, roOrEuro, htmlToText } from '../utils.js';

const ICON_BATTERY = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7" width="17" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5" y="9.5" width="5" height="5" rx="1" fill="currentColor"/><rect x="20" y="10" width="2" height="4" rx="1" fill="currentColor"/></svg>`;
const ICON_SCAN = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/></g><rect x="8.5" y="8.5" width="7" height="7" rx="1.2" fill="currentColor"/></svg>`;
const ICON_EXIT = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4M18 12H9"/></g></svg>`;

/** 다음 목적지와 안내 문구 정하기 */
function makeGuide() {
  // 고른 순서 중 아직 안 만난 첫 동물
  const nextId = state.animalOrder.find((id) => !state.visited.includes(id));
  const animal = animals.find((a) => a.id === nextId);
  if (!animal) {
    return { animal: null, step: null, html: `고른 친구들 다 만났어!<br>더 둘러볼까?` };
  }

  const name = `<b>${esc(animal.name)}</b>`;
  const step = nextStep(state.currentZone, animal.zone);
  let html;
  if (step.arrived) {
    html = `여기 근처에 ${name}${hasBatchim(animal.name) ? '이' : '가'} 있어!<br>표지판 QR을 찍어 봐`;
  } else if (step.via) {
    html = `다음은 ${name}한테 가자!<br><b>${esc(step.via)}</b>${roOrEuro(step.via)} 내 가루를 따라와`;
  } else {
    html = `다음은 ${name}한테 가자!<br>내 가루를 따라와`;
  }
  return { animal, step, html };
}

export default {
  render(root) {
    const cat = cats.find((c) => c.id === state.catId) || cats[0];
    const guide = makeGuide();
    const showArrow = guide.step && !guide.step.arrived;

    root.innerHTML = `
      <div class="home">
        <div class="home-top"></div>

        <div class="stage">
          <canvas class="dust" aria-hidden="true"></canvas>
          <div class="stage-bubble"></div>
          <div class="stage-cat">
            ${catSvg(cat.art, { tail: true, className: 'floating' })}
            <div class="cat-shadow"></div>
          </div>
          ${showArrow ? `<div class="stage-arrow">${arrowSvg(guide.step.arrow)}</div>` : ''}
          ${
            guide.animal
              ? `<div class="dest-chip">${esc(guide.animal.name)} · ${esc(zoneName(guide.animal.zone))}</div>`
              : ''
          }
        </div>

        <div class="safety-note">이동할 땐 앞을 보고 걸어요</div>

        <div class="quick-row">
          <button class="chip-btn" data-todo>먹이 어디서 사?</button>
          <button class="chip-btn" data-todo>배고파</button>
          <button class="chip-btn" data-todo>다른 동물</button>
        </div>

        <nav class="bottom-bar">
          <button class="side-btn" data-todo>${ICON_BATTERY}<span>절전 모드</span></button>
          <button class="scan-btn ${guide.step?.arrived ? 'pulse' : ''}" data-action="scan">${ICON_SCAN}<span>체크포인트</span></button>
          <button class="side-btn" data-todo>${ICON_EXIT}<span>집에 갈래</span></button>
        </nav>
      </div>`;

    // 상단 바
    root.querySelector('.home-top').appendChild(
      topBar({
        subtitle: `탐험 중 · ${config.branchName} · 대여 태블릿`,
        title: `${josa(cat.name, '와', '과')} 함께`,
        minutes: state.gaugeMinutes,
        maxMinutes: config.gaugeStartMinutes,
        found: state.churuFound,
        total: config.churuTotal,
      })
    );

    // 말풍선
    root.querySelector('.stage-bubble').appendChild(bubble(guide.html));

    // 가루 효과: 고양이 → 화살표
    let stopDust = null;
    if (showArrow) {
      const canvas = root.querySelector('.dust');
      const catEl = root.querySelector('.stage-cat .cat-svg');
      const arrowEl = root.querySelector('.stage-arrow');
      stopDust = startDust(canvas, (c) => {
        const a = catEl.getBoundingClientRect();
        const b = arrowEl.getBoundingClientRect();
        return {
          from: { x: a.left + a.width * 0.6 - c.left, y: a.bottom - c.top },
          to: { x: b.left + b.width * 0.5 - c.left, y: b.top + b.height * 0.5 - c.top },
        };
      });
    }

    // 안내가 바뀌었을 때만 한 번 소리 내어 읽기
    let voice = null;
    let voiceTimer = null;
    const spoken = htmlToText(guide.html);
    if (spoken !== state.lastGuide) {
      state.lastGuide = spoken;
      voiceTimer = setTimeout(() => (voice = say(spoken)), 400);
    }

    // 체크포인트: QR 읽기 화면 열기
    let closeScan = null;
    root.querySelector('[data-action="scan"]').addEventListener('click', () => {
      voice?.stop();
      closeScan = openScanOverlay(root);
    });

    // 아직 만들지 않은 버튼: 자리만
    root.querySelectorAll('[data-todo]').forEach((btn) =>
      btn.addEventListener('click', () => toast('준비 중이에요'))
    );

    // 화면을 떠날 때 정리
    return () => {
      closeScan?.();
      stopDust?.();
      clearTimeout(voiceTimer);
      voice?.stop();
    };
  },
};
