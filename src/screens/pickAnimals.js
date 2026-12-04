// 화면 2: 보고 싶은 동물 고르기 (여러 마리, 고른 순서대로 안내)
import animals from '../data/animals.json';
import cats from '../data/cats.json';
import { state } from '../state.js';
import { go } from '../router.js';
import { catSvg } from '../components/catArt.js';
import { bubble } from '../components/bubble.js';
import { esc, hasBatchim } from '../utils.js';

export default {
  render(root) {
    const cat = cats.find((c) => c.id === state.catId) || cats[0];
    let order = [...state.animalOrder]; // "다른 동물"로 돌아왔을 때 이전 선택 유지

    root.innerHTML = `
      <div class="page">
        <div class="cat-talk">
          <div class="cat-talk-art">${catSvg(cat.art)}</div>
        </div>

        <div class="section-head">
          <h2 class="section-title">주렁주렁 친구들</h2>
          <span class="section-count"></span>
        </div>

        <div class="animal-grid"></div>

        <div class="order-box card">
          <div class="order-label">안내 순서</div>
          <div class="order-text"></div>
        </div>

        <div class="page-bottom">
          <button class="btn btn-primary btn-block" data-action="go">이 순서로 안내해 줘!</button>
          <button class="btn btn-text btn-block" data-action="all">그냥 다 둘러볼래</button>
        </div>
      </div>`;

    // 고양이 말풍선
    root.querySelector('.cat-talk').appendChild(
      // "쿠미야" / "[고양이 3]이야" 처럼 받침에 따라 '야'·'이야'
      bubble(`안녕! 나는 <b>${esc(cat.name)}</b>${hasBatchim(cat.name) ? '이야' : '야'}.<br>오늘 누구 보러 갈까? 여러 명 골라도 돼!`)
    );

    const grid = root.querySelector('.animal-grid');
    for (const animal of animals) {
      const btn = document.createElement('button');
      btn.className = 'animal-btn';
      btn.dataset.id = animal.id;
      btn.addEventListener('click', () => {
        const i = order.indexOf(animal.id);
        if (i >= 0) order.splice(i, 1); // 다시 누르면 빠지고 번호가 다시 매겨짐
        else order.push(animal.id);
        update();
      });
      grid.appendChild(btn);
    }

    const goBtn = root.querySelector('[data-action="go"]');

    function update() {
      grid.querySelectorAll('.animal-btn').forEach((btn) => {
        const animal = animals.find((a) => a.id === btn.dataset.id);
        const n = order.indexOf(animal.id);
        btn.classList.toggle('selected', n >= 0);
        btn.setAttribute('aria-pressed', String(n >= 0));
        btn.textContent = n >= 0 ? `${n + 1}. ${animal.name}` : animal.name;
      });

      root.querySelector('.section-count').textContent = `${order.length}마리 선택`;
      root.querySelector('.order-text').textContent = order.length
        ? order.map((id) => animals.find((a) => a.id === id).name).join(' → ')
        : '보고 싶은 친구를 눌러 주세요';
      goBtn.disabled = order.length === 0;
    }
    update();

    goBtn.addEventListener('click', () => {
      if (!order.length) return;
      state.animalOrder = order;
      go('home');
    });

    root.querySelector('[data-action="all"]').addEventListener('click', () => {
      state.animalOrder = animals.map((a) => a.id);
      go('home');
    });
  },
};
