// 화면 1: 파트너 고르기
import cats from '../data/cats.json';
import config from '../data/config.json';
import { state } from '../state.js';
import { go } from '../router.js';
import { startCamera } from '../camera.js';
import { keepScreenOn } from '../wakeLock.js';
import { catSvg } from '../components/catArt.js';
import { esc, isInAppBrowser, isAndroid, chromeIntentUrl } from '../utils.js';

const PAW = `
<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor">
  <ellipse cx="12" cy="16" rx="5" ry="4.2"/>
  <circle cx="5.5" cy="10" r="2.2"/><circle cx="9.5" cy="6.5" r="2.2"/>
  <circle cx="14.5" cy="6.5" r="2.2"/><circle cx="18.5" cy="10" r="2.2"/>
</g></svg>`;

const CHECK = `
<svg viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="12" fill="currentColor"/>
  <path d="M6.5 12.5 L10.5 16 L17.5 8.5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export default {
  render(root) {
    let selected = state.catId || cats[0].id; // 처음엔 쿠미가 골라져 있음 (목업 기준)

    // 메신저 안 브라우저로 열렸으면 크롬으로 열도록 안내 (크롬·대여 태블릿에서는 안 보임)
    const inApp = isInAppBrowser();
    const banner = inApp
      ? `<div class="inapp-banner" role="alert">
           <div class="inapp-text">
             <b>음성이 나오지 않을 수 있어요</b>
             <span>크롬으로 열어 주세요 · ${esc(location.host + location.pathname)}</span>
           </div>
           ${isAndroid() ? `<a class="inapp-btn" href="${esc(chromeIntentUrl())}">크롬으로 열기</a>` : ''}
         </div>`
      : '';

    root.innerHTML = `
      <div class="page">
        ${banner}
        <header class="brand-row">
          <div class="brand"><span class="brand-paw">${PAW}</span>주렁 가이드</div>
          <div class="pill">주렁주렁 ${esc(config.branchName)}</div>
        </header>

        <h1 class="title">함께 탐험할<br>첫 파트너를 골라 주세요</h1>
        <p class="lead">루프캣미에 사는 진짜 고양이들이에요. 고른 친구가 알에서 태어나 오늘 관람을 함께해요.</p>

        <div class="cat-list" role="radiogroup" aria-label="파트너 고양이"></div>

        <div class="page-bottom">
          <button class="btn btn-primary btn-block" data-action="start">이 친구와 출발하기</button>
          <p class="foot-note">고른 고양이는 루프캣미 홍대점·명동점에서 직접 만날 수 있어요</p>
        </div>
      </div>`;

    const list = root.querySelector('.cat-list');
    for (const cat of cats) {
      const card = document.createElement('button');
      card.className = 'cat-card card';
      card.dataset.id = cat.id;
      card.setAttribute('role', 'radio');
      card.innerHTML = `
        <div class="cat-avatar avatar-${esc(cat.art)}">${catSvg(cat.art)}</div>
        <div class="cat-info">
          <div class="cat-name">${esc(cat.name)}</div>
          <div class="cat-tagline">${esc(cat.tagline)}</div>
          <div class="cat-desc">${esc(cat.desc)}</div>
        </div>
        <div class="cat-check">${CHECK}</div>`;
      card.addEventListener('click', () => {
        selected = cat.id;
        updateSelection();
      });
      list.appendChild(card);
    }

    function updateSelection() {
      list.querySelectorAll('.cat-card').forEach((card) => {
        const on = card.dataset.id === selected;
        card.classList.toggle('selected', on);
        card.setAttribute('aria-checked', String(on));
      });
    }
    updateSelection();

    root.querySelector('[data-action="start"]').addEventListener('click', () => {
      state.catId = selected;
      state.startedAt = Date.now();
      // 버튼 클릭 안에서 바로 카메라 권한 요청 (기다리지 않고 다음 화면으로 넘어감)
      startCamera();
      keepScreenOn(); // 관람 중 화면 꺼짐 방지
      go('pickAnimals');
    });
  },
};
