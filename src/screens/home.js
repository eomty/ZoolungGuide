// 화면 3: 동행 메인 (카메라 배경 + 고양이 + 말풍선 + 츄르 게이지 + 길 안내)
// 체크포인트 버튼은 QR 읽기 화면, 빠른 버튼은 화면 7(먹이)·6(배고파)·2(다른 동물), 집에 갈래는 화면 8.
// 체험 시간이 다가오면 위쪽에 알림 카드. 절전 모드는 카메라를 끄고 2D 배경으로.
// 태블릿을 내리면(기울기) 카메라를 잠시 멈춘다.
import animals from '../data/animals.json';
import cats from '../data/cats.json';
import config from '../data/config.json';
import { state } from '../state.js';
import { go } from '../router.js';
import { nextStep } from '../route.js';
import { zoneName, checkpoints } from '../checkpoints.js';
import { startGauge, onGauge, isEmpty } from '../gauge.js';
import { dueProgram, programById } from '../programs.js';
import { say } from '../voice.js';
import { programAlert } from '../components/programAlert.js';
import { startCamera, stopCamera, isCameraOn, pauseCamera } from '../camera.js';
import { onTilt, isLowered } from '../tilt.js';
import { prefetchModels } from '../components/modelView.js';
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

/**
 * 임시 목적지 정보 (숨은 츄르 / 먹이 판매대 / 체험 장소 / 카운터)
 * @returns {{ label, zone, lead, arrived } | null}  lead·arrived는 말풍선 HTML
 */
function resolveTarget() {
  const t = state.target;
  if (!t) return null;
  const b = (s) => `<b>${esc(s)}</b>`;
  const iga = (s) => (hasBatchim(s) ? '이' : '가');

  if (t.type === 'churu' || t.type === 'feed') {
    const cp = checkpoints.find((c) => c.type === t.type && c.id === t.id);
    if (!cp) return null;
    const label = t.type === 'churu' ? '숨은 츄르' : '먹이 판매대';
    return {
      label,
      zone: cp.zone,
      lead: t.type === 'churu' ? `${b(label)} 찾으러 가자!` : `${b(label)}${roOrEuro(label)} 가자!`,
      arrived:
        t.type === 'churu'
          ? `여기 근처에 ${b(label)}${iga(label)} 있어!<br>QR을 찾아서 찍어 봐`
          : `여기 근처에 ${b(label)}${iga(label)} 있어!<br>판매대 QR을 찍으면 충전돼`,
    };
  }
  if (t.type === 'program') {
    const p = programById(t.id);
    if (!p) return null;
    return {
      label: p.place,
      zone: p.zone,
      lead: `${b(p.place)}${roOrEuro(p.place)} 가자!`,
      arrived: `여기서 곧 체험이 시작돼!<br>직원 안내를 따라 줘`,
    };
  }
  if (t.type === 'exit') {
    return {
      label: '카운터',
      zone: config.counterZone ?? config.startZone,
      lead: `굿즈샵(${esc(config.goodsShopPlace)}) 들렀다<br>${b('카운터')}로 가자!`,
      arrived: `여기가 카운터 근처야!<br>태블릿을 직원에게 돌려줘`,
    };
  }
  return null;
}

/** 다음 목적지와 안내 문구 정하기 */
function makeGuide() {
  // 1) 임시 목적지 (화면 7·체험 알림·작별 화면에서 고른 곳)
  const target = resolveTarget();
  if (target) {
    const step = nextStep(state.currentZone, target.zone);
    let html;
    if (step.arrived) html = target.arrived;
    else if (step.via) html = `${target.lead}<br><b>${esc(step.via)}</b>${roOrEuro(step.via)} 내 가루를 따라와`;
    else html = `${target.lead}<br>내 가루를 따라와`;
    return { chip: `${target.label} · ${zoneName(target.zone)}`, step, html };
  }

  // 2) 고른 순서 중 아직 안 만난 첫 동물
  const nextId = state.animalOrder.find((id) => !state.visited.includes(id));
  const animal = animals.find((a) => a.id === nextId);
  if (!animal) {
    return { chip: null, step: null, html: `고른 친구들 다 만났어!<br>더 둘러볼까?` };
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
  return { chip: `${animal.name} · ${zoneName(animal.zone)}`, step, html };
}

export default {
  render(root) {
    const cat = cats.find((c) => c.id === state.catId) || cats[0];
    const guide = makeGuide();
    const showArrow = guide.step && !guide.step.arrived;

    // 츄르 게이지: 동행 화면에 처음 들어올 때부터 줄기 시작
    startGauge();
    if (!state.homeEnteredAt) {
      state.homeEnteredAt = Date.now();
      // 와이파이가 끊겨도 AR이 뜨도록 3D 프로그램과 모델을 미리 받아 둔다
      setTimeout(() => prefetchModels(animals.map((a) => a.model).filter(Boolean)), 3000);
    }

    // 카메라: 절전 모드면 끄고, 아니면 켜 둔다 (QR·AR에서 잠깐 켰다가 돌아온 경우 포함)
    if (state.powerSave) stopCamera();
    else if (!isCameraOn()) startCamera();
    const hungry = isEmpty();
    // 게이지 0인데 아직 화면 7을 안 보여줬으면 보여준다 (해설 보는 중에 0이 된 경우)
    if (hungry && !state.hungryShown) {
      state.hungryShown = true;
      queueMicrotask(() => go('churu'));
    }

    root.innerHTML = `
      <div class="home">
        <div class="home-top"></div>
        <div class="home-alert"></div>

        <div class="stage">
          <canvas class="dust" aria-hidden="true"></canvas>
          <div class="stage-bubble"></div>
          <div class="stage-cat">
            ${catSvg(cat.art, { tail: true, className: 'floating', mood: hungry ? 'sad' : 'normal' })}
            <div class="cat-shadow"></div>
          </div>
          ${showArrow ? `<div class="stage-arrow">${arrowSvg(guide.step.arrow)}</div>` : ''}
          ${guide.chip ? `<div class="dest-chip">${esc(guide.chip)}</div>` : ''}
        </div>

        <div class="safety-note">이동할 땐 앞을 보고 걸어요</div>

        <div class="quick-row">
          <button class="chip-btn" data-go="churu">먹이 어디서 사?</button>
          <button class="chip-btn" data-go="meal">배고파</button>
          <button class="chip-btn" data-go="pickAnimals">다른 동물</button>
        </div>

        <nav class="bottom-bar">
          <button class="side-btn power-btn ${state.powerSave ? 'on' : ''}" data-action="power">${ICON_BATTERY}<span>${state.powerSave ? '절전 중' : '절전 모드'}</span></button>
          <button class="scan-btn ${guide.step?.arrived ? 'pulse' : ''}" data-action="scan">${ICON_SCAN}<span>체크포인트</span></button>
          <button class="side-btn" data-go="bye">${ICON_EXIT}<span>집에 갈래</span></button>
        </nav>
      </div>`;

    // 상단 바 (게이지는 1초마다 갱신)
    const bar = topBar({
      subtitle: `탐험 중 · ${config.branchName} · 대여 태블릿`,
      title: `${josa(cat.name, '와', '과')} 함께`,
      minutes: state.gaugeMinutes,
      maxMinutes: config.gaugeStartMinutes,
      found: state.churuFound,
      total: config.churuTotal,
    });
    root.querySelector('.home-top').appendChild(bar);

    let voice = null; // 길 안내 음성
    let voiceTimer = null;

    // 체험 알림 카드: 게이지가 갱신될 때(1초마다) 함께 확인한다
    const alertBox = root.querySelector('.home-alert');
    let alertId = null;
    let alertVoice = null;
    function refreshAlert() {
      const p = dueProgram();
      if (p?.id === alertId) return;
      alertId = p?.id ?? null;
      alertBox.innerHTML = '';
      if (!p) return;
      alertBox.appendChild(
        programAlert(p, () => {
          state.alerted.push(p.id);
          state.target = { type: 'program', id: p.id };
          go('home'); // 체험 장소로 길 안내
        })
      );
      if (!state.announced.includes(p.id)) {
        state.announced.push(p.id);
        voice?.stop();
        alertVoice = say('곧 특별 체험 시간이래, 가볼래?');
      }
    }

    const offGauge = onGauge((s) => {
      bar.update({ minutes: s.gaugeMinutes, found: s.churuFound, paused: s.gaugePaused });
      refreshAlert();
    });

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

    // 안내가 바뀌었을 때만 한 번 소리 내어 읽기 (체험 알림을 읽는 중이면 건너뜀)
    const spoken = htmlToText(guide.html);
    if (spoken !== state.lastGuide) {
      state.lastGuide = spoken;
      voiceTimer = setTimeout(() => {
        if (!alertVoice?.isPlaying()) voice = say(spoken);
      }, 400);
    }

    // 체크포인트: QR 읽기 화면 열기
    let closeScan = null;
    root.querySelector('[data-action="scan"]').addEventListener('click', () => {
      voice?.stop();
      pauseCamera(false); // QR을 읽어야 하니 멈춰 있었으면 다시
      closeScan = openScanOverlay(root);
    });

    // 빠른 버튼: 먹이 어디서 사? → 화면 7, 배고파 → 화면 6, 다른 동물 → 화면 2, 집에 갈래 → 화면 8
    root.querySelectorAll('[data-go]').forEach((btn) =>
      btn.addEventListener('click', () => go(btn.dataset.go))
    );

    // 절전 모드: 카메라 끄고 2D 배경 ↔ 다시 켜기
    const powerBtn = root.querySelector('[data-action="power"]');
    powerBtn.addEventListener('click', () => {
      state.powerSave = !state.powerSave;
      powerBtn.classList.toggle('on', state.powerSave);
      powerBtn.querySelector('span').textContent = state.powerSave ? '절전 중' : '절전 모드';
      if (state.powerSave) {
        stopCamera();
        toast('절전 모드: 카메라를 껐어요');
      } else {
        startCamera();
        toast('카메라를 다시 켰어요');
      }
    });

    // 태블릿을 내리면 카메라 잠시 멈춤 (QR 읽는 중에는 멈추지 않음)
    const applyTilt = (lowered) => {
      const scanning = root.classList.contains('scanning');
      pauseCamera(lowered && !scanning);
    };
    const offTilt = onTilt(applyTilt);
    if (isLowered()) applyTilt(true);

    // 화면을 떠날 때 정리
    return () => {
      offTilt();
      pauseCamera(false);
      offGauge();
      closeScan?.();
      stopDust?.();
      clearTimeout(voiceTimer);
      voice?.stop();
      alertVoice?.stop();
    };
  },
};
