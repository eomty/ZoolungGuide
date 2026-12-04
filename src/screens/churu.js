// 화면 7: 츄르·먹이 판매대 안내 (목업 7)
// 게이지 0일 때 자동으로 뜨고, "먹이 어디서 사?" 버튼으로도 온다.
import zones from '../data/zones.json';
import cats from '../data/cats.json';
import config from '../data/config.json';
import { state } from '../state.js';
import { go } from '../router.js';
import { findPath } from '../route.js';
import { nearestChuru, feedCheckpoint, remainingChuru } from '../checkpoints.js';
import { isEmpty, onGauge } from '../gauge.js';
import { say } from '../voice.js';
import { catSvg } from '../components/catArt.js';
import { bubble } from '../components/bubble.js';
import { esc } from '../utils.js';

export default {
  render(root) {
    const cat = cats.find((c) => c.id === state.catId) || cats[0];
    const empty = isEmpty();
    const churu = nearestChuru();
    const feed = feedCheckpoint();
    const feedOk = feed && !state.feedCharged;

    // 안내도에 보여줄 목적지: 배고프면 가까운 츄르, 아니면 먹이 판매대
    let target;
    let text;
    if (empty) {
      target = churu || (feedOk ? feed : null);
      text = churu
        ? '배고파… 가장 가까운 츄르는 저쪽에 숨어 있어. 같이 찾으러 가자!'
        : feedOk
          ? '배고파… 먹이 판매대에 가면 츄르를 충전할 수 있어!'
          : '배고프지만 괜찮아! 같이 계속 둘러보자';
    } else {
      target = feedOk ? feed : churu;
      text = feedOk
        ? '먹이 판매대는 저쪽이야. 도착해서 QR을 찍으면 츄르가 충전돼!'
        : '먹이 판매대 충전은 이미 썼어. 숨은 츄르를 찾아보자!';
    }
    const targetLabel = target?.type === 'feed' ? '먹이 판매대' : '숨은 츄르';
    const path = target ? findPath(state.currentZone, target.zone) || [] : [];

    const cells = zones
      .map((z) => {
        const here = z.id === state.currentZone;
        const isTarget = target && z.id === target.zone;
        const onPath = path.includes(z.id) && !here && !isTarget;
        const cls = ['zone-cell', here && 'here', isTarget && 'target', onPath && 'path'].filter(Boolean).join(' ');
        const labels = [here && '지금 여기', isTarget && targetLabel].filter(Boolean);
        return `
          <div class="${cls}">
            ${labels.map((l) => `<b>${esc(l)}</b>`).join('')}
            <span>${esc(z.name)}</span>
          </div>`;
      })
      .join('');

    root.innerHTML = `
      <div class="page churu-page">
        <header class="churu-head">
          <h1 class="churu-title">츄르 게이지</h1>
          <div class="churu-gauge">
            <div class="gauge-track"><div class="gauge-fill"></div></div>
            <b class="churu-min"></b>
          </div>
        </header>

        <div class="cat-talk churu-talk">
          <div class="cat-talk-art">${catSvg(cat.art, { mood: empty ? 'sad' : 'normal' })}</div>
        </div>

        <section class="zone-map card">
          <div class="zone-map-head">
            <h2>${target ? esc(target.type === 'feed' ? '먹이 판매대까지' : '가까운 츄르까지') : '구역 안내도'}</h2>
            <span>구역 안내도 (예시)</span>
          </div>
          <div class="zone-grid">${cells}</div>
          <p class="zone-note">위치는 체크포인트 기준으로 안내해요 (GPS 미사용)</p>
        </section>

        <div class="page-bottom">
          <button class="btn btn-orange btn-block" data-action="churu" ${churu ? '' : 'disabled'}>
            ${churu ? '츄르 찾으러 가기' : '숨은 츄르를 다 찾았어요'}
          </button>
          <button class="btn btn-outline btn-block" data-action="feed" ${feedOk ? '' : 'disabled'}>
            ${feedOk ? '먹이 판매대로 가기 (도착하면 충전)' : '먹이 판매대 충전 완료'}
          </button>
          <p class="foot-note">숨은 츄르 1개 +${config.churuBonusMinutes}분 · 먹이 판매대 도착 시 충전(1회) · 남은 츄르 ${remainingChuru().length}개</p>
        </div>
      </div>`;

    root.querySelector('.churu-talk').appendChild(bubble(esc(text)));

    // 게이지 표시 (실시간)
    const fill = root.querySelector('.gauge-fill');
    const minEl = root.querySelector('.churu-min');
    const offGauge = onGauge((s) => {
      fill.style.width = `${Math.max(0, Math.min(1, s.gaugeMinutes / config.gaugeStartMinutes)) * 100}%`;
      minEl.textContent = `${Math.max(0, Math.ceil(s.gaugeMinutes))}분`;
      minEl.classList.toggle('zero', s.gaugeMinutes <= 0);
    });

    root.querySelector('[data-action="churu"]').addEventListener('click', () => {
      if (!churu) return;
      state.target = { type: 'churu', id: churu.id };
      go('home');
    });
    root.querySelector('[data-action="feed"]').addEventListener('click', () => {
      if (!feedOk) return;
      state.target = { type: 'feed', id: feed.id };
      go('home');
    });

    const voice = say(text);
    return () => {
      voice.stop();
      offGauge();
    };
  },
};
