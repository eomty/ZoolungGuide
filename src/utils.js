// 작은 도우미 함수들

/** 주소에 ?debug=1 이 붙어 있으면 시연·테스트용 기능을 보여준다 */
export const DEBUG = new URLSearchParams(location.search).get('debug') === '1';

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

/** 조사 붙이기: josa('쿠미', '와', '과') → '쿠미와' */
export function josa(word, noBatchim, withBatchim) {
  return word + (hasBatchim(word) ? withBatchim : noBatchim);
}
