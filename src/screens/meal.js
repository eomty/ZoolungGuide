// 화면 6: 식사 구역 (목업 6·6-1)
// 이 화면에 있는 동안 츄르 게이지가 멈춘다. 밥 먹기 → 낮잠 → 깨우기 → 동행 화면
import cats from '../data/cats.json';
import config from '../data/config.json';
import { state } from '../state.js';
import { go } from '../router.js';
import { setPaused, onGauge } from '../gauge.js';
import { say } from '../voice.js';
import { catSvg, bowlSvg, sleepingCatSvg } from '../components/catArt.js';
import { topBar } from '../components/topBar.js';
import { josa, hasBatchim } from '../utils.js';

export default {
  render(root) {
    const cat = cats.find((c) => c.id === state.catId) || cats[0];
    setPaused(true);

    root.innerHTML = `
      <div class="page meal-page">
        <div class="meal-top"></div>
        <div class="meal-info">식사 구역에서는 츄르 게이지가 줄지 않아요. 천천히 드세요!</div>

        <section class="meal-stage card">
          <div class="meal-bubble"></div>
          <div class="meal-art"></div>
          <div class="meal-caption"></div>
        </section>

        <div class="meal-buttons">
          <button class="btn btn-outline" data-ask="rest">쉴 곳 알려줘</button>
          <button class="btn btn-outline" data-ask="toilet">화장실 어디야?</button>
        </div>
        <button class="btn btn-primary btn-block" data-action="main"></button>
      </div>`;

    // 상단 바: "츄르 멈춤"
    const bar = topBar({
      subtitle: `식사 구역 · ${config.branchName}`,
      title: `${josa(cat.name, '와', '과')} 쉬는 중`,
      minutes: state.gaugeMinutes,
      maxMinutes: config.gaugeStartMinutes,
      found: state.churuFound,
      total: config.churuTotal,
      paused: true,
    });
    root.querySelector('.meal-top').appendChild(bar);
    const offGauge = onGauge((s) =>
      bar.update({ minutes: s.gaugeMinutes, found: s.churuFound, paused: s.gaugePaused })
    );

    const bubbleEl = root.querySelector('.meal-bubble');
    const artEl = root.querySelector('.meal-art');
    const captionEl = root.querySelector('.meal-caption');
    const mainBtn = root.querySelector('[data-action="main"]');
    let stage = 'eat';
    let voice = null;

    function speak(text) {
      bubbleEl.textContent = text;
      voice = say(text);
    }

    function show(next) {
      stage = next;
      if (stage === 'eat') {
        artEl.innerHTML = `<div class="eat-art">${catSvg(cat.art, { mood: 'happy' })}${bowlSvg()}</div>`;
        captionEl.textContent = '같이 밥 먹는 중';
        mainBtn.textContent = '다 먹었어';
        speak('나도 밥 먹을래! 냠냠');
      } else {
        artEl.innerHTML = sleepingCatSvg(cat.art);
        captionEl.textContent = `${cat.name}${hasBatchim(cat.name) ? '이' : '가'} 낮잠을 자고 있어요`;
        mainBtn.textContent = '깨우기';
        speak('배불러서 잠깐 잘게...');
      }
    }
    show('eat');

    mainBtn.addEventListener('click', () => {
      if (stage === 'eat') show('nap');
      else go('home'); // 깨우기 → 다시 안내 (게이지는 정리 함수에서 다시 줄기 시작)
    });

    // 쉴 곳·화장실: 위치가 미정이라 자리표시로 답한다
    root.querySelectorAll('[data-ask]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const place = btn.dataset.ask === 'rest' ? config.restPlace : config.toiletPlace;
        const what = btn.dataset.ask === 'rest' ? '쉴 곳은' : '화장실은';
        speak(`${what} ${place}에 있어!`);
      })
    );

    // 화면을 떠나면 게이지 다시 줄기 시작
    return () => {
      voice?.stop();
      offGauge();
      setPaused(false);
    };
  },
};
