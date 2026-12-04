// 진행 상태 (메모리에만 보관, 손님 정보는 저장하지 않는다)
import config from './data/config.json';

function initialState() {
  return {
    catId: null, // 고른 고양이 id
    animalOrder: [], // 안내할 동물 id 순서
    visited: [], // 해설을 본(만난) 동물 id
    currentZone: config.startZone ?? null, // 마지막으로 인식한 체크포인트의 구역 id (처음엔 입구 구역)
    lastGuide: '', // 마지막으로 소리 내어 읽은 길 안내 문장 (같은 안내 반복 방지)
    gaugeMinutes: config.gaugeStartMinutes, // 츄르 게이지 남은 분 (gauge.js가 줄인다)
    gaugePaused: false, // 식사 구역에서 게이지 멈춤
    hungryShown: false, // 게이지 0 안내(화면 7)를 이번에 이미 보여줬는지
    churuFound: 0, // 찾은 숨은 츄르 개수
    foundChuru: [], // 찾은 숨은 츄르 id (같은 츄르는 한 번만)
    feedCharged: false, // 먹이 판매대 충전 사용 여부 (1회)
    target: null, // 임시 목적지 { type: 'churu' | 'feed' | 'program' | 'exit', id } (없으면 다음 동물)
    alerted: [], // "가볼래!"를 누른 체험 id (같은 체험은 한 번만 알림)
    announced: [], // 소리 내어 알린 체험 id
    homeEnteredAt: null, // 동행 화면에 처음 들어온 시각 (디버그 시연 알림용)
    demoProgramStart: null, // 디버그 시연용 체험 시작 시각
    powerSave: false, // 절전 모드 (카메라 끄고 2D 배경)
    startedAt: null, // 출발 시각 (작별 화면의 "함께한 시간"용)
  };
}

export const state = initialState();

/** 반납 시 초기화 (화면 8의 직원용 버튼에서 사용 예정) */
export function resetState() {
  Object.assign(state, initialState());
}
