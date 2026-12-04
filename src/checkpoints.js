// 체크포인트: QR 글자 해석과 종류별 동작
// QR 내용 형식: JG:종류:id  (예: JG:animal:turtle, JG:zone:z03)
import checkpoints from './data/checkpoints.json';
import zones from './data/zones.json';
import { state } from './state.js';
import { go } from './router.js';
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

/** 체크포인트 인식 후 동작 실행 */
export function handleCheckpoint(cp) {
  // 위치 갱신 (구역이 정해진 체크포인트만)
  if (cp.zone) state.currentZone = cp.zone;

  switch (cp.type) {
    case 'animal':
      go('explain', { animalId: cp.id });
      break;
    case 'zone':
      go('home'); // 위치가 바뀌었으니 길 안내(화살표·말풍선)를 다시 그린다
      toast(`${zoneName(cp.zone)} 도착!`);
      break;
    case 'churu':
    case 'feed':
    case 'meal':
      // 츄르 충전·게이지 정지 규칙은 단계 4에서 붙인다
      go('home');
      toast(`${cp.label} 확인! (기능은 준비 중이에요)`);
      break;
  }
}
