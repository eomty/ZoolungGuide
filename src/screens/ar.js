// 화면 5: 잠든 동물 AR (목업 5·5-1)
// 표지판 QR을 비추면 3D 동물이 "깨어난다". 5초 동안 못 찾으면 힌트(5-1)를 보여준다.
// 깨우기는 화면 속에서만: 효과음·음성 볼륨을 작게 둔다.
import animals from '../data/animals.json';
import cats from '../data/cats.json';
import { state } from '../state.js';
import { go } from '../router.js';
import { startCamera, isCameraOn } from '../camera.js';
import { startScan, stopScan } from '../qr.js';
import { parseCode } from '../checkpoints.js';
import { say } from '../voice.js';
import { chime, shutter } from '../sfx.js';
import { catSvg } from '../components/catArt.js';
import { showModel } from '../components/modelView.js';
import { DEBUG, esc, hasBatchim } from '../utils.js';

const HINT_AFTER_MS = 5000; // 이 시간 동안 못 찾으면 힌트
const VOICE_VOLUME = 0.5; // 동물 근처라 음성도 작게

const ICON_CLOSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`;

export default {
  render(root, { animalId }) {
    const animal = animals.find((a) => a.id === animalId);
    if (!animal) {
      queueMicrotask(() => go('home'));
      return;
    }
    const cat = cats.find((c) => c.id === state.catId) || cats[0];
    const iga = hasBatchim(animal.name) ? '이' : '가';
    const sign = `${animal.name} 표지판 QR`;

    root.innerHTML = `
      <div class="ar">
        <header class="ar-top">
          <button class="ar-close" data-action="close" aria-label="닫기">${ICON_CLOSE}</button>
          <span class="ar-chip">카메라 화면 · 플래시 꺼짐</span>
        </header>

        <section class="ar-card">
          <div class="ar-title"></div>
          <div class="ar-model-wrap" hidden>
            <div class="ar-model"></div>
            <p class="ar-gesture">손가락으로 돌리면 360° 회전 · 두 손가락으로 확대</p>
          </div>
          <div class="ar-frame">
            <b class="ar-frame-label"></b>
            <span>${esc(sign)}</span>
            <small class="ar-status" role="status"></small>
          </div>
        </section>

        <div class="ar-talk">
          <div class="ar-cat">${catSvg(cat.art)}</div>
          <div class="bubble ar-bubble"></div>
        </div>

        <nav class="ar-bottom">
          <button class="ar-side ar-debug" data-action="debug" ${DEBUG ? '' : 'hidden'}></button>
          <button class="ar-shutter" data-action="photo" aria-label="사진 찍기"></button>
          <button class="ar-side ar-done" data-action="done">완료</button>
        </nav>
      </div>`;

    const $ = (s) => root.querySelector(s);
    const titleEl = $('.ar-title');
    const frameEl = $('.ar-frame');
    const frameLabel = $('.ar-frame-label');
    const statusEl = $('.ar-status');
    const bubbleEl = $('.ar-bubble');
    const modelWrap = $('.ar-model-wrap');
    const modelBox = $('.ar-model');
    const debugBtn = $('[data-action="debug"]');

    let mode = null; // 'search' | 'hint' | 'awake'
    let hintTimer = null;
    let voice = null;
    let modelViewer = null;
    let closed = false;
    let lastWrong = '';

    function talk(text, speak = true) {
      bubbleEl.textContent = text;
      if (speak) {
        voice?.stop();
        voice = say(text, { volume: VOICE_VOLUME });
      }
    }

    // ── 상태 바꾸기 ──
    function setMode(next) {
      mode = next;
      root.querySelector('.ar').dataset.mode = next;
      clearTimeout(hintTimer);

      if (next === 'search') {
        titleEl.hidden = true;
        modelWrap.hidden = true;
        frameEl.hidden = false;
        frameLabel.textContent = '표지판을 비춰 주세요';
        talk(`${animal.name} 표지판을 네모 안에 비춰 봐`, false);
        debugBtn.textContent = '찾았을 때';
        hintTimer = setTimeout(() => setMode('hint'), HINT_AFTER_MS);
        scan();
      } else if (next === 'hint') {
        titleEl.hidden = false;
        titleEl.textContent = '어? 아무도 안 보이네';
        modelWrap.hidden = true;
        frameEl.hidden = false;
        frameLabel.textContent = '표지판을 비춰 주세요';
        talk('안쪽에서 자고 있나 봐. 표지판 QR을 찾아볼까?');
        debugBtn.textContent = '찾았을 때';
        scan(); // 힌트를 보여주는 동안에도 계속 찾는다
      } else if (next === 'awake') {
        stopScan();
        titleEl.hidden = false;
        titleEl.textContent = `${animal.name}${iga} 깨어났어! 이름은 ${animal.nickname || `[${animal.name} 이름]`}`;
        modelWrap.hidden = false;
        modelWrap.classList.remove('pop');
        void modelWrap.offsetWidth; // 등장 애니메이션 다시 시작
        modelWrap.classList.add('pop');
        frameLabel.textContent = '인식된 표지판';
        statusEl.textContent = '';
        chime();
        talk('진짜 친구는 자는 중이니까 우리끼리 조용히 보자!');
        debugBtn.textContent = '안 보일 때';
        if (!modelViewer) showModel(modelBox, animal).then((mv) => (modelViewer = mv));
      }
    }

    // ── 표지판 QR 찾기 ──
    function onText(text) {
      const r = parseCode(text);
      if (r.ok && r.checkpoint.type === 'animal' && r.checkpoint.id === animal.id) {
        state.currentZone = animal.zone; // 표지판 앞이니 위치도 갱신
        setMode('awake');
        return true;
      }
      // 다른 표지판이나 다른 QR
      if (text !== lastWrong) {
        lastWrong = text;
        if (r.ok && r.checkpoint.type === 'animal') {
          const other = animals.find((a) => a.id === r.checkpoint.id)?.name ?? '다른 동물';
          statusEl.textContent = `이건 ${other} 표지판이야. ${animal.name} 표지판을 찾아 줘`;
        } else {
          statusEl.textContent = r.ok ? `${animal.name} 표지판을 찾아 줘` : r.message;
        }
      }
      return false;
    }

    async function scan() {
      if (!isCameraOn()) {
        statusEl.textContent = '카메라를 켜는 중...';
        const ok = await startCamera();
        if (closed) return;
        statusEl.textContent = ok ? '' : '카메라를 켤 수 없어요. 크롬 설정에서 카메라를 허용해 주세요';
        if (!ok) return;
      }
      if (!closed && mode !== 'awake') startScan(onText);
    }

    // ── 사진 찍기: 미리보기만, 저장하지 않음 ──
    async function takePhoto() {
      shutter();
      const flash = document.createElement('div');
      flash.className = 'ar-flash';
      root.appendChild(flash);
      setTimeout(() => flash.remove(), 350);

      const card = $('.ar-card').getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(card.width * dpr);
      canvas.height = Math.round(card.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      // 1) 카메라 화면 중 카드 부분 (화면에 보이는 그대로 잘라 온다)
      const video = document.getElementById('camera');
      if (isCameraOn() && video.videoWidth) {
        const W = window.innerWidth;
        const H = window.innerHeight;
        const s = Math.max(W / video.videoWidth, H / video.videoHeight);
        const ox = (W - video.videoWidth * s) / 2;
        const oy = (H - video.videoHeight * s) / 2;
        ctx.drawImage(video, (card.left - ox) / s, (card.top - oy) / s, card.width / s, card.height / s, 0, 0, card.width, card.height);
      } else {
        ctx.fillStyle = '#36423a';
        ctx.fillRect(0, 0, card.width, card.height);
      }

      // 2) 3D 동물
      if (mode === 'awake' && modelViewer?.toDataURL) {
        const m = modelViewer.getBoundingClientRect();
        const img = new Image();
        img.src = modelViewer.toDataURL('image/png');
        await img.decode().catch(() => {});
        ctx.drawImage(img, m.left - card.left, m.top - card.top, m.width, m.height);
      }

      showPreview(canvas.toDataURL('image/jpeg', 0.85));
    }

    function showPreview(src) {
      const el = document.createElement('div');
      el.className = 'ar-preview';
      el.innerHTML = `
        <div class="ar-preview-card">
          <img src="${src}" alt="찍은 사진">
          <p>찰칵! 사진은 저장되지 않아요</p>
          <button class="btn btn-primary btn-block">닫기</button>
        </div>`;
      el.querySelector('button').addEventListener('click', () => el.remove());
      root.appendChild(el);
    }

    // ── 버튼 ──
    $('[data-action="close"]').addEventListener('click', () => go('home'));
    $('[data-action="done"]').addEventListener('click', () => go('home'));
    $('[data-action="photo"]').addEventListener('click', takePhoto);
    debugBtn.addEventListener('click', () => {
      // 시연 리허설용: 상태를 바로 바꿔 본다
      if (mode === 'awake') setMode('hint');
      else setMode('awake');
    });

    setMode('search');

    return () => {
      closed = true;
      clearTimeout(hintTimer);
      stopScan();
      voice?.stop();
    };
  },
};
