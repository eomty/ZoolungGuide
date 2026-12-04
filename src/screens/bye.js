// 화면 8: 작별·반납 안내 (목업 8)
// 만족도는 반응만 보여주고 어디에도 저장하지 않는다 (손님 정보 저장 안 함).
// 직원용 버튼은 2초 동안 꾹 눌러야 초기화된다 (아이가 실수로 누르지 않게).
import cats from '../data/cats.json';
import config from '../data/config.json';
import { state } from '../state.js';
import { go } from '../router.js';
import { say } from '../voice.js';
import { resetAll } from '../reset.js';
import { catSvg } from '../components/catArt.js';
import { esc } from '../utils.js';

const HOLD_MS = 2000;

export default {
  render(root) {
    const cat = cats.find((c) => c.id === state.catId) || cats[0];
    const total = config.churuTotal;
    const found = state.churuFound;
    const minutes = state.startedAt ? Math.max(1, Math.round((Date.now() - state.startedAt) / 60000)) : 0;
    const complete = found >= total;

    root.innerHTML = `
      <div class="page bye-page">
        <div class="bye-cat">${catSvg(cat.art, { tail: true, mood: 'happy', className: 'waving' })}</div>
        <h1 class="bye-title">방문해 줘서 고마워!</h1>
        <p class="bye-lead">나는 루프캣미에 살고 있어.<br>놀러 오면 진짜 나를 만날 수 있어!</p>

        <div class="bye-stats">
          <div class="stat card"><b>${state.visited.length}</b><span>만난 동물</span></div>
          <div class="stat card"><b>${found} / ${total}</b><span>찾은 츄르</span></div>
          <div class="stat card"><b>${minutes}분</b><span>함께한 시간</span></div>
        </div>

        ${
          complete
            ? `<div class="reward">
                 <div class="reward-title">츄르 ${total}개 완주 보상 (임시안)</div>
                 <div>${esc(config.rewardText)}</div>
               </div>`
            : `<div class="reward muted">
                 <div class="reward-title">츄르 ${total}개 완주 보상 (임시안)</div>
                 <div>츄르 ${total - found}개 더 찾으면 받을 수 있었어요</div>
               </div>`
        }

        <div class="rating card">
          <div class="rating-q">오늘 여행 재밌었어?</div>
          <div class="rating-row">
            ${[1, 2, 3, 4, 5].map((n) => `<button class="rating-btn" data-score="${n}">${n}</button>`).join('')}
          </div>
          <div class="rating-thanks" role="status"></div>
        </div>

        <div class="page-bottom">
          <div class="return-note">나가는 길에 굿즈샵을 지나 카운터에 태블릿을 돌려주세요.</div>
          <button class="btn btn-primary btn-block" data-action="exit">굿즈샵·카운터로 안내받기</button>
          <button class="btn btn-text btn-block staff-btn" data-action="reset">
            <span class="staff-fill"></span>
            <span class="staff-label">반납 완료 · 처음 화면으로 (직원용)</span>
          </button>
        </div>
      </div>`;

    let voice = say('방문해 줘서 고마워! 나는 루프캣미에 살고 있어. 놀러 오면 진짜 나를 만날 수 있어!');

    // 만족도: 선택 표시와 반응만 (저장하지 않음)
    const thanks = root.querySelector('.rating-thanks');
    root.querySelectorAll('.rating-btn').forEach((btn) =>
      btn.addEventListener('click', () => {
        root.querySelectorAll('.rating-btn').forEach((b) => b.classList.toggle('selected', b === btn));
        const text = Number(btn.dataset.score) >= 4 ? '고마워! 다음에 또 놀러 와' : '알려 줘서 고마워! 다음엔 더 재밌게 해 줄게';
        thanks.textContent = text;
        voice?.stop();
        voice = say(text);
      })
    );

    // 굿즈샵·카운터로 길 안내
    root.querySelector('[data-action="exit"]').addEventListener('click', () => {
      state.target = { type: 'exit' };
      go('home');
    });

    // 직원용: 2초 동안 꾹 누르면 초기화
    const staff = root.querySelector('[data-action="reset"]');
    const label = staff.querySelector('.staff-label');
    let holdTimer = null;
    const startHold = (e) => {
      e.preventDefault();
      staff.classList.add('holding');
      label.textContent = '계속 누르고 있어 주세요...';
      holdTimer = setTimeout(() => {
        voice?.stop();
        resetAll();
      }, HOLD_MS);
    };
    const cancelHold = () => {
      clearTimeout(holdTimer);
      staff.classList.remove('holding');
      label.textContent = '반납 완료 · 처음 화면으로 (직원용)';
    };
    staff.addEventListener('pointerdown', startHold);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => staff.addEventListener(ev, cancelHold));
    staff.addEventListener('contextmenu', (e) => e.preventDefault()); // 길게 누를 때 메뉴 뜨지 않게

    return () => {
      clearTimeout(holdTimer);
      voice?.stop();
    };
  },
};
