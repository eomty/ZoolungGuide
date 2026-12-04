// 잠깐 떴다 사라지는 안내 문구 (예: "준비 중이에요")

let timer = null;

export function toast(message, ms = 1800) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), ms);
}

/** 떠 있는 안내 바로 숨기기 (화면이 바뀔 때) */
export function hideToast() {
  clearTimeout(timer);
  document.getElementById('toast')?.classList.remove('show');
}
