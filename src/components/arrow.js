// 길 안내 화살표 (목업의 초록 곡선 화살표). 방향은 CSS 클래스로 돌린다.
// dir: 'forward' | 'left' | 'right' | 'back'

const LABEL = { forward: '앞으로', left: '왼쪽으로', right: '오른쪽으로', back: '뒤로' };

export function arrowSvg(dir = 'forward') {
  const d = LABEL[dir] ? dir : 'forward';
  return `
  <svg class="nav-arrow dir-${d}" viewBox="0 0 140 140" role="img" aria-label="${LABEL[d]} 가요">
    <path d="M30 122 Q34 62 92 40" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round"/>
    <path d="M30 122 Q34 62 92 40" fill="none" stroke="#2F6B4F" stroke-width="20" stroke-linecap="round"/>
    <path d="M122 30 L84 18 L98 66 Z" fill="#2F6B4F" stroke="#fff" stroke-width="6" stroke-linejoin="round" paint-order="stroke"/>
  </svg>`;
}
