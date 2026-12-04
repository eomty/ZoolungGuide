// 화면 4: 동물 해설 (들어오면 해설을 자동으로 읽고, 지금 읽는 문장을 자막처럼 강조)
// "AR로 깨우기"는 단계 5에서 붙인다.
import animals from '../data/animals.json';
import cats from '../data/cats.json';
import { state } from '../state.js';
import { go } from '../router.js';
import { zoneName } from '../checkpoints.js';
import { catSvg } from '../components/catArt.js';
import { bubble } from '../components/bubble.js';
import { toast } from '../components/toast.js';
import { audioBar } from '../components/audioBar.js';
import { createNarration } from '../voice.js';
import { esc } from '../utils.js';

const ICON_BACK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_CAMERA = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></g></svg>`;

export default {
  render(root, { animalId }) {
    const animal = animals.find((a) => a.id === animalId);
    if (!animal) {
      // 그리는 도중에 화면을 바꾸지 않도록 한 박자 뒤에 이동
      queueMicrotask(() => go('home'));
      return;
    }
    const cat = cats.find((c) => c.id === state.catId) || cats[0];

    // 해설을 봤으면 "만난 동물"로 기록
    if (!state.visited.includes(animal.id)) state.visited.push(animal.id);

    const zone = zoneName(animal.zone);
    const tags = (animal.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
    const photo = animal.photo
      ? `<img src="${esc(animal.photo)}" alt="${esc(animal.name)}">`
      : `<span>[동물 사진]</span>`;

    root.innerHTML = `
      <div class="page">
        <header class="explain-top">
          <button class="back-btn" data-action="back">${ICON_BACK}돌아가기</button>
          <span class="checkin-pill">${esc(zone)} 체크인 완료</span>
        </header>

        <section class="animal-card card">
          <div class="animal-photo">${photo}</div>
          <div class="animal-body">
            <div class="animal-title">
              <h1 class="animal-name">${esc(animal.name)}</h1>
              <span class="animal-zone">${esc(zone)}</span>
            </div>
            <div class="tag-row">
              ${tags}
              ${animal.oftenSleeping ? `<span class="tag tag-rest">지금 휴식 중</span>` : ''}
            </div>
          </div>
        </section>

        <div class="explain-talk">
          <div class="explain-cat">${catSvg(cat.art)}</div>
        </div>

        <div class="page-bottom">
          ${
            animal.oftenSleeping
              ? `<button class="btn btn-orange btn-block" data-action="ar">${ICON_CAMERA}표지판 비추고 AR로 깨우기</button>`
              : ''
          }
          <button class="btn btn-outline btn-block" data-action="next">다음 구역 안내 받기</button>
        </div>
      </div>`;

    // 해설 음성 (mp3 우선, 없으면 TTS)
    let bar = null;
    let subs = [];
    const narration = createNarration(animal.script, animal.audio || null, {
      onState: (s) => bar?.setState(s),
      onProgress: (r, sec) => bar?.setProgress(r, sec),
      onSentence: (i) => {
        // 지금 읽는 문장 강조, 끝나면(-1) 모두 원래대로
        talk.classList.toggle('reading', i >= 0);
        subs.forEach((el, k) => el.classList.toggle('active', k === i));
      },
    });

    // 고양이 해설 말풍선: 문장별 자막 + 재생 바
    const speech = bubble(
      `<p class="subtitle">${narration.sentences.map((s) => `<span class="sub">${esc(s)}</span>`).join(' ')}</p>`
    );
    const talk = speech.querySelector('.subtitle');
    subs = [...talk.querySelectorAll('.sub')];
    bar = audioBar(narration);
    speech.appendChild(bar);
    root.querySelector('.explain-talk').appendChild(speech);

    root.querySelector('[data-action="back"]').addEventListener('click', () => go('home'));
    root.querySelector('[data-action="next"]').addEventListener('click', () => go('home'));
    root
      .querySelector('[data-action="ar"]')
      ?.addEventListener('click', () => toast('준비 중이에요'));

    // 화면이 뜨고 잠시 뒤 자동으로 읽기 시작
    const autoTimer = setTimeout(() => narration.play(), 400);

    // 화면을 떠나면 소리 멈춤
    return () => {
      clearTimeout(autoTimer);
      narration.stop();
    };
  },
};
