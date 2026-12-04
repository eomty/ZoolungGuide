// 반납 초기화: 다음 손님을 위해 모든 상태를 지우고 첫 화면으로 돌아간다.
import { resetState } from './state.js';
import { stopGauge } from './gauge.js';
import { stopVoice } from './voice.js';
import { stopCamera } from './camera.js';
import { allowScreenOff } from './wakeLock.js';
import { go } from './router.js';

export function resetAll() {
  stopVoice();
  stopGauge();
  stopCamera(); // 다음 손님이 "출발하기"를 누를 때 다시 켠다 (대기 중 배터리 절약)
  allowScreenOff(); // 카운터 대기 중에는 화면이 꺼져도 된다
  resetState(); // 절전 모드도 함께 풀린다
  go('partner');
}
