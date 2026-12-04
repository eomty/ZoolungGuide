// 화면 꺼짐 방지 (크롬 Wake Lock). 관람 중에는 화면이 꺼지지 않게 한다.
// 다른 앱에 갔다 오면 풀리므로 다시 요청하고, 반납 초기화 때 푼다.

let sentinel = null;
let wanted = false;

export async function keepScreenOn() {
  wanted = true;
  if (sentinel || !('wakeLock' in navigator)) return;
  try {
    sentinel = await navigator.wakeLock.request('screen');
    sentinel.addEventListener('release', () => (sentinel = null));
  } catch (err) {
    console.warn('[wakeLock] 화면 꺼짐 방지를 켜지 못했어요:', err);
  }
}

export function allowScreenOff() {
  wanted = false;
  sentinel?.release().catch(() => {});
  sentinel = null;
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wanted && !sentinel) keepScreenOn();
});
