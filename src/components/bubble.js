// 말풍선. html은 호출하는 쪽에서 esc()로 처리한 문자열을 넘긴다.

/**
 * @param {string} html 말풍선 안 내용
 * @param {{ className?: string }} opts
 * @returns {HTMLElement}
 */
export function bubble(html, { className = '' } = {}) {
  const el = document.createElement('div');
  el.className = `bubble ${className}`.trim();
  el.innerHTML = html;
  return el;
}
