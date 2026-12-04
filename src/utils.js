// 작은 도우미 함수들

/** 주소에 ?debug=1 이 붙어 있으면 시연·테스트용 기능을 보여준다 */
export const DEBUG = new URLSearchParams(location.search).get('debug') === '1';

// 메신저·앱 안의 브라우저 표시 (네이버웍스, 카카오톡, 라인, 네이버 앱, 인스타그램 등)
// "; wv)"는 안드로이드 앱 속 웹뷰 표시. 크롬 맞춤 탭에는 붙지 않는다.
const IN_APP = /; wv\)|KAKAOTALK|NAVER\(inapp|NAVERWORKS|worksmobile|WORKS|Line\/|Instagram|FBAN|FBAV|DaumApps/i;

/** 메신저 안 브라우저처럼 음성이 안 될 수 있는 곳에서 열렸는지 */
export function isInAppBrowser() {
  return IN_APP.test(navigator.userAgent) || !('speechSynthesis' in window);
}

export function isAndroid() {
  return /Android/i.test(navigator.userAgent);
}

/** 지금 주소를 안드로이드 크롬으로 여는 링크 */
export function chromeIntentUrl() {
  const { host, pathname, search, hash } = location;
  return `intent://${host}${pathname}${search}${hash}#Intent;scheme=https;package=com.android.chrome;end`;
}

/** HTML에 넣을 글자 이스케이프 */
export function esc(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 숫자를 한국어로 읽었을 때 받침이 있는지 (0 영, 1 일, 3 삼, 6 육, 7 칠, 8 팔)
const DIGIT_HAS_BATCHIM = { 0: true, 1: true, 2: false, 3: true, 4: false, 5: false, 6: true, 7: true, 8: true, 9: false };

/** 단어 끝에 받침이 있는지. "[고양이 2]"처럼 괄호가 붙어도 마지막 글자 기준으로 판단 */
export function hasBatchim(word) {
  const chars = [...String(word)];
  for (let i = chars.length - 1; i >= 0; i--) {
    const ch = chars[i];
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
    if (ch >= '0' && ch <= '9') return DIGIT_HAS_BATCHIM[ch];
  }
  return false;
}

/** '로/으로': 받침이 없거나 ㄹ 받침이면 '로' (통로로, 나무문으로) */
export function roOrEuro(word) {
  const chars = [...String(word)];
  for (let i = chars.length - 1; i >= 0; i--) {
    const code = chars[i].charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const jong = (code - 0xac00) % 28;
      return jong === 0 || jong === 8 ? '로' : '으로';
    }
    // 숫자: 영·삼·육만 ㄹ 아닌 받침 (일·칠·팔은 ㄹ 받침이라 '로')
    if (chars[i] >= '0' && chars[i] <= '9') return '036'.includes(chars[i]) ? '으로' : '로';
  }
  return '로';
}

/** 말풍선 HTML → 소리로 읽을 글자 (태그 제거) */
export function htmlToText(html) {
  return String(html).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

/** 초 → "0:12" */
export function formatTime(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** 조사 붙이기: josa('쿠미', '와', '과') → '쿠미와' */
export function josa(word, noBatchim, withBatchim) {
  return word + (hasBatchim(word) ? withBatchim : noBatchim);
}
