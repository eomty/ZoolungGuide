// 기울기 감지: 태블릿을 눕히듯 내린 상태가 잠시 이어지면 "내림"으로 알린다.
// beta(앞뒤 기울기): 세워 들면 약 90°, 바닥과 평평하면 0° 또는 ±180°
import config from './data/config.json';

const BELOW = config.tiltPauseBelowDeg ?? 30;
const DELAY = (config.tiltPauseDelaySec ?? 2) * 1000;

let beta = null; // 최근 각도 (디버그 표시용)
let lowered = false;
let since = 0;
const listeners = new Set();

function onOrientation(e) {
  if (e.beta == null) return;
  beta = e.beta;
  const flat = Math.abs(beta) < BELOW || Math.abs(beta) > 180 - BELOW;
  const now = Date.now();
  if (flat) {
    if (!since) since = now;
    if (!lowered && now - since >= DELAY) set(true);
  } else {
    since = 0;
    if (lowered) set(false); // 들면 바로 다시
  }
}

function set(v) {
  lowered = v;
  listeners.forEach((fn) => fn(v));
}

if (config.tiltPause !== false && 'DeviceOrientationEvent' in window) {
  window.addEventListener('deviceorientation', onOrientation);
}

/** 내림/들기 바뀔 때 부를 함수 등록. 해제 함수를 돌려준다 */
export function onTilt(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function isLowered() {
  return lowered;
}

export function currentBeta() {
  return beta;
}
