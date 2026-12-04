// 체크포인트: QR 글자 해석과 종류별 동작
// QR 내용 형식: JG:종류:id  (예: JG:animal:turtle, JG:zone:z03)
import checkpoints from './data/checkpoints.json';
import zones from './data/zones.json';
import config from './data/config.json';
import { state } from './state.js';
import { go } from './router.js';
import { distance } from './route.js';
import { addMinutes } from './gauge.js';
import { programById } from './programs.js';
import { toast } from './components/toast.js';

const PATTERN = /^JG:(zone|animal|churu|feed|meal):([\w-]+)$/;

export { checkpoints };

/**
 * QR 글자를 체크포인트로 바꾼다.
 * @returns {{ ok: true, checkpoint: object } | { ok: false, message: string }}
 */
export function parseCode(text) {
  if (!PATTERN.test(text)) {
    return { ok: false, message: '이건 주렁 가이드 QR이 아니야' };
  }
  const checkpoint = checkpoints.find((c) => c.code === text);
  if (!checkpoint) {
    return { ok: false, message: '아직 등록되지 않은 체크포인트야' };
  }
  return { ok: true, checkpoint };
}

export function zoneName(zoneId) {
  return zones.find((z) => z.id === zoneId)?.name ?? '';
}

/** 아직 안 찾은 숨은 츄르 목록 */
export function remainingChuru() {
  return checkpoints.filter((c) => c.type === 'churu' && !state.foundChuru.includes(c.id));
}

/** 지금 위치에서 가장 가까운 안 찾은 츄르 (없으면 null) */
export function nearestChuru() {
  const list = remainingChuru();
  if (!list.length) return null;
  return list.reduce((best, c) =>
    distance(state.currentZone, c.zone) < distance(state.currentZone, best.zone) ? c : best
  );
}

/** 먹이 판매대 체크포인트 */
export function feedCheckpoint() {
  return checkpoints.find((c) => c.type === 'feed') || null;
}

/** 체크포인트 인식 후 동작 실행 */
export function handleCheckpoint(cp) {
  // 위치 갱신 (구역이 정해진 체크포인트만)
  if (cp.zone) state.currentZone = cp.zone;

  switch (cp.type) {
    case 'animal':
      go('explain', { animalId: cp.id });
      break;

    case 'zone': {
      // 체험 장소로 가는 중이었고 그 구역에 왔으면 목적지 해제
      const program = state.target?.type === 'program' ? programById(state.target.id) : null;
      if (program && program.zone === cp.zone) state.target = null;
      go('home'); // 위치가 바뀌었으니 길 안내(화살표·말풍선)를 다시 그린다
      toast(program && program.zone === cp.zone ? `${program.place} 도착!` : `${zoneName(cp.zone)} 도착!`);
      break;
    }

    case 'churu':
      // 같은 츄르는 한 번만 인정
      if (state.foundChuru.includes(cp.id)) {
        go('home');
        toast('이미 찾은 츄르야');
        break;
      }
      state.foundChuru.push(cp.id);
      state.churuFound = state.foundChuru.length;
      if (state.target?.type === 'churu') state.target = null;
      addMinutes(config.churuBonusMinutes);
      go('home');
      if (state.churuFound >= config.churuTotal) {
        toast(`츄르 ${config.churuTotal}개 모두 찾았어! 완주 보상은 집에 갈 때 알려줄게`, 3500);
      } else {
        toast(`츄르 찾았다! +${config.churuBonusMinutes}분 (${state.churuFound}/${config.churuTotal})`, 2500);
      }
      break;

    case 'feed':
      // 먹이 판매대 충전은 1회만 (구매 확인은 하지 않음)
      if (state.target?.type === 'feed') state.target = null;
      if (state.feedCharged) {
        go('home');
        toast('먹이 판매대 충전은 한 번만 돼요');
        break;
      }
      state.feedCharged = true;
      addMinutes(config.feedChargeMinutes);
      go('home');
      toast(`츄르 충전! +${config.feedChargeMinutes}분`, 2500);
      break;

    case 'meal':
      // 식사 구역: 화면 6에 있는 동안 게이지 멈춤
      go('meal');
      break;
  }
}
