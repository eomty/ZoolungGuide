// 화면 3: 동행 메인 (카메라 배경 + 고양이 + 말풍선 + 츄르 게이지)
// 체크포인트 버튼은 QR 읽기 화면을 연다. 나머지 버튼은 아직 자리만 있다 ("준비 중").
import animals from '../data/animals.json';
import cats from '../data/cats.json';
import config from '../data/config.json';
import { state } from '../state.js';
import { catSvg } from '../components/catArt.js';
import { bubble } from '../components/bubble.js';
import { topBar } from '../components/topBar.js';
import { toast } from '../components/toast.js';
import { openScanOverlay } from '../components/scanOverlay.js';
import { esc, josa } from '../utils.js';

const ICON_BATTERY = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7" width="17" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5" y="9.5" width="5" height="5" rx="1" fill="currentColor"/><rect x="20" y="10" width="2" height="4" rx="1" fill="currentColor"/></svg>`;
const ICON_SCAN = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/></g><rect x="8.5" y="8.5" width="7" height="7" rx="1.2" fill="currentColor"/></svg>`;
const ICON_EXIT = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4M18 12H9"/></g></svg>`;

export default {
  render(root) {
    const cat = cats.find((c) => c.id === state.catId) || cats[0];
    // 다음 목적지: 고른 순서 중 아직 안 만난 첫 동물
    const nextId = state.animalOrder.find((id) => !state.visited.includes(id));
    const nextAnimal = animals.find((a) => a.id === nextId);

    root.innerHTML = `
      <div class="home">
        <div class="home-top"></div>

        <div class="stage">
          <div class="stage-bubble"></div>
          <div class="stage-cat">
            ${catSvg(cat.art, { tail: true, className: 'floating' })}
            <div class="cat-shadow"></div>
          </div>
        </div>

        <div class="quick-row">
          <button class="chip-btn" data-todo>먹이 어디서 사?</button>
          <button class="chip-btn" data-todo>배고파</button>
          <button class="chip-btn" data-todo>다른 동물</button>
        </div>

        <nav class="bottom-bar">
          <button class="side-btn" data-todo>${ICON_BATTERY}<span>절전 모드</span></button>
          <button class="scan-btn" data-action="scan">${ICON_SCAN}<span>체크포인트</span></button>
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
    const text = nextAnimal
      ? `다음은 <b>${esc(nextAnimal.name)}</b>한테 가자!<br>내 가루를 따라와`
      : `고른 친구들 다 만났어!<br>더 둘러볼까?`;
    root.querySelector('.stage-bubble').appendChild(bubble(text));

    // 체크포인트: QR 읽기 화면 열기
    let closeScan = null;
    root.querySelector('[data-action="scan"]').addEventListener('click', () => {
      closeScan = openScanOverlay(root);
    });

    // 아직 만들지 않은 버튼: 자리만
    root.querySelectorAll('[data-todo]').forEach((btn) =>
      btn.addEventListener('click', () => toast('준비 중이에요'))
    );

    // 화면을 떠날 때 QR 읽기 멈춤
    return () => closeScan?.();
  },
};
