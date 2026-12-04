// 길 안내 계산: zones.json의 구역 연결(next)로 가장 짧은 길을 찾고,
// 첫 번째로 지나갈 통로 이름(next)과 화살표 방향(arrow)을 돌려준다.
import zones from './data/zones.json';

const byId = Object.fromEntries(zones.map((z) => [z.id, z]));

/** from → to 구역 경로 (구역 id 배열, 못 찾으면 null) */
export function findPath(from, to) {
  if (!byId[from] || !byId[to]) return null;
  const prev = { [from]: null };
  const queue = [from];
  while (queue.length) {
    const id = queue.shift();
    if (id === to) break;
    for (const nextId of Object.keys(byId[id].next || {})) {
      if (!(nextId in prev) && byId[nextId]) {
        prev[nextId] = id;
        queue.push(nextId);
      }
    }
  }
  if (!(to in prev)) return null;
  const path = [];
  for (let id = to; id; id = prev[id]) path.unshift(id);
  return path;
}

/** 구역 사이 거리 (지나가는 통로 수, 못 가면 Infinity) */
export function distance(from, to) {
  const path = findPath(from, to);
  return path ? path.length - 1 : Infinity;
}

/**
 * 다음 한 걸음
 * @returns {{ arrived: boolean, via: string|null, arrow: 'forward'|'left'|'right'|'back' }}
 */
export function nextStep(from, to) {
  if (from && from === to) return { arrived: true, via: null, arrow: null };
  const path = findPath(from, to);
  if (!path || path.length < 2) return { arrived: false, via: null, arrow: 'forward' };
  const hop = path[1];
  const zone = byId[from];
  return {
    arrived: false,
    via: zone.next?.[hop] ?? null,
    arrow: zone.arrow?.[hop] ?? 'forward',
  };
}
