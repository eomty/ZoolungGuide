// 3D 동물 보기: <model-viewer>를 필요할 때만 불러온다 (첫 화면 로딩을 가볍게).
// 모델이 없거나 불러오기에 실패하면 2D 그림으로 대체한다.
import { esc } from '../utils.js';

let loading = null;
function loadModelViewer() {
  loading ??= import('@google/model-viewer');
  return loading;
}

/**
 * @param {HTMLElement} box 3D를 넣을 자리
 * @param {{ model: string|null, photo: string|null, name: string }} animal
 * @returns {Promise<HTMLElement|null>} model-viewer 요소 (2D로 대체했으면 null)
 */
export async function showModel(box, { model, photo, name }) {
  if (!model) {
    fallback(box, photo, name);
    return null;
  }
  try {
    await loadModelViewer();
  } catch (err) {
    console.warn('[3D] model-viewer를 불러오지 못했어요:', err);
    fallback(box, photo, name);
    return null;
  }

  const mv = document.createElement('model-viewer');
  mv.setAttribute('src', model);
  mv.setAttribute('alt', `3D ${name}`);
  mv.setAttribute('camera-controls', ''); // 드래그로 360도 회전, 두 손가락으로 확대
  mv.setAttribute('touch-action', 'none');
  mv.setAttribute('disable-pan', '');
  mv.setAttribute('auto-rotate', '');
  mv.setAttribute('auto-rotate-delay', '0');
  mv.setAttribute('rotation-per-second', '20deg');
  mv.setAttribute('interaction-prompt', 'none');
  mv.setAttribute('camera-orbit', '30deg 70deg auto');
  mv.setAttribute('shadow-intensity', '1');
  mv.setAttribute('exposure', '1.1');
  mv.addEventListener('error', () => fallback(box, photo, name));
  box.innerHTML = '';
  box.appendChild(mv);
  return mv;
}

function fallback(box, photo, name) {
  box.innerHTML = photo
    ? `<img class="model-fallback-img" src="${esc(photo)}" alt="${esc(name)}">`
    : `<div class="model-fallback">[3D ${esc(name)}]</div>`;
}
