// 고양이 그림 (SVG). 목업 기준의 단순한 얼굴 그림이며, 실제 그림이 나오면 교체한다.
// art: 'black'(쿠미) | 'gray'([고양이 2]) | 'calico'([고양이 3])

const PALETTE = {
  black: { head: '#2E2D33', earL: '#2E2D33', earR: '#2E2D33', eyes: 'yellow', mouth: '#C9C3D6' },
  gray: { head: '#9EA3A8', earL: '#868B91', earR: '#868B91', eyes: 'closed', mouth: '#2E2D33' },
  calico: { head: '#FFFFFF', earL: '#2E2D33', earR: '#F08A3C', eyes: 'dot', mouth: '#2E2D33', patches: true },
};

let uid = 0;

/**
 * @param {string} art 고양이 그림 종류
 * @param {{ tail?: boolean, className?: string }} opts tail: 꼬리 표시 (동행 화면용)
 * @returns {string} SVG 문자열
 */
export function catSvg(art = 'black', { tail = false, className = '' } = {}) {
  const p = PALETTE[art] || PALETTE.black;
  const id = `cat-clip-${++uid}`;

  const eyes = {
    yellow: `
      <circle cx="45" cy="56" r="7.5" fill="#F2C230"/><circle cx="45" cy="56" r="3.4" fill="#2E2D33"/>
      <circle cx="75" cy="56" r="7.5" fill="#F2C230"/><circle cx="75" cy="56" r="3.4" fill="#2E2D33"/>`,
    closed: `
      <path d="M38 57 Q45 50 52 57" stroke="#2E2D33" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M68 57 Q75 50 82 57" stroke="#2E2D33" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    dot: `
      <circle cx="45" cy="57" r="4" fill="#2E2D33"/>
      <circle cx="75" cy="57" r="4" fill="#2E2D33"/>`,
  }[p.eyes];

  const patches = p.patches
    ? `<g clip-path="url(#${id})">
         <path d="M18 18 L60 18 L54 50 Q40 64 18 62 Z" fill="#2E2D33"/>
         <path d="M70 18 L104 18 L104 60 Q86 62 76 46 Z" fill="#F08A3C"/>
       </g>`
    : '';

  const tailPath = tail
    ? `<path d="M93 84 Q114 76 110 50" stroke="${p.head}" stroke-width="9" fill="none" stroke-linecap="round"/>`
    : '';

  return `
  <svg class="cat-svg ${className}" viewBox="0 0 120 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><clipPath id="${id}"><circle cx="60" cy="60" r="40"/></clipPath></defs>
    ${tailPath}
    <path d="M22 44 L25 8 L52 28 Z" fill="${p.earL}"/>
    <path d="M98 44 L95 8 L68 28 Z" fill="${p.earR}"/>
    <circle cx="60" cy="60" r="40" fill="${p.head}" ${art === 'calico' ? 'stroke="#E6DFD2" stroke-width="2"' : ''}/>
    ${patches}
    ${eyes}
    <path d="M56 69 L64 69 L60 74 Z" fill="#F29BAA"/>
    <path d="M50 76 Q55 81 60 76 Q65 81 70 76" stroke="${p.mouth}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  </svg>`;
}
