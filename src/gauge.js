// 츄르 게이지 시계: 실제 흐른 시간만큼 게이지(분)를 줄인다.
// - 식사 구역에서는 멈춘다 (setPaused)
// - ?debug=1 이면 config.debugSpeed 배속 (60이면 1분이 1초)
// - 0이 되면 onEmpty로 등록한 함수를 한 번 부른다
import config from './data/config.json';
import { state } from './state.js';
import { DEBUG } from './utils.js';

const SPEED = DEBUG ? config.debugSpeed || 60 : 1;

let timer = null;
let last = 0;
const listeners = new Set();
let emptyHandler = null;

function notify() {
  listeners.forEach((fn) => fn(state));
}

function tick() {
  const now = Date.now();
  const minutes = ((now - last) / 60000) * SPEED;
  last = now;
  if (!state.gaugePaused && state.gaugeMinutes > 0) {
    state.gaugeMinutes = Math.max(0, state.gaugeMinutes - minutes);
    if (state.gaugeMinutes === 0) emptyHandler?.();
  }
  notify();
}

/** 게이지 줄이기 시작 (여러 번 불러도 한 번만 시작) */
export function startGauge() {
  if (timer) return;
  last = Date.now();
  timer = setInterval(tick, 1000);
}

/** 게이지 멈춤 (반납 초기화 때 사용) */
export function stopGauge() {
  clearInterval(timer);
  timer = null;
}

/** 츄르 충전 */
export function addMinutes(minutes) {
  state.gaugeMinutes += minutes;
  if (state.gaugeMinutes > 0) state.hungryShown = false;
  notify();
}

/** 식사 구역 멈춤/재개 */
export function setPaused(paused) {
  last = Date.now(); // 멈춰 있던 시간은 빼지 않도록
  state.gaugePaused = paused;
  notify();
}

export function isEmpty() {
  return state.gaugeMinutes <= 0;
}

/** 게이지가 바뀔 때마다 부를 함수 등록. 해제 함수를 돌려준다 */
export function onGauge(fn) {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

/** 게이지가 0이 됐을 때 부를 함수 */
export function onEmpty(fn) {
  emptyHandler = fn;
}
