// 반납 초기화: 다음 손님을 위해 모든 상태를 지우고 첫 화면으로 돌아간다.
import { resetState } from './state.js';
import { stopGauge } from './gauge.js';
import { stopVoice } from './voice.js';
import { stopCamera } from './camera.js';
import { go } from './router.js';

export function resetAll() {
  stopVoice();
  stopGauge();
  stopCamera(); // 다음 손님이 "출발하기"를 누를 때 다시 켠다 (대기 중 배터리 절약)
  resetState();
  go('partner');
}
