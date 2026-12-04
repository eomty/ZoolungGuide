// 진행 상태 (메모리에만 보관, 손님 정보는 저장하지 않는다)
import config from './data/config.json';

function initialState() {
  return {
    catId: null, // 고른 고양이 id
    animalOrder: [], // 안내할 동물 id 순서
    visited: [], // 해설을 본(만난) 동물 id
    currentZone: config.startZone ?? null, // 마지막으로 인식한 체크포인트의 구역 id (처음엔 입구 구역)
    lastGuide: '', // 마지막으로 소리 내어 읽은 길 안내 문장 (같은 안내 반복 방지)
    gaugeMinutes: config.gaugeStartMinutes, // 츄르 게이지 남은 분 (단계 4에서 감소 규칙 추가)
    churuFound: 0, // 찾은 숨은 츄르 개수
    startedAt: null, // 출발 시각 (작별 화면의 "함께한 시간"용)
  };
}

export const state = initialState();

/** 반납 시 초기화 (화면 8의 직원용 버튼에서 사용 예정) */
export function resetState() {
  Object.assign(state, initialState());
}
