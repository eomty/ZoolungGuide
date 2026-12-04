// QR 읽기: 이미 켜져 있는 카메라(#camera)의 화면을 0.2초마다 잘라 jsQR로 읽는다.
// 카메라를 새로 켜지 않으므로 스트림이 끊기지 않는다.
import jsQR from 'jsqr';

const INTERVAL_MS = 200; // 읽는 간격 (짧을수록 빠르지만 발열이 늘어남)
const CROP_RATIO = 0.75; // 화면 가운데 몇 %만 읽을지
const MAX_SIDE = 480; // 잘라 낸 부분을 이 크기로 줄여서 읽음

let timer = null;
let canvas = null;
let ctx = null;

/**
 * 읽기 시작. QR 글자를 읽을 때마다 onText(text)를 부른다.
 * onText가 true를 돌려주면 읽기를 멈춘다.
 */
export function startScan(onText) {
  stopScan();
  const video = document.getElementById('camera');
  if (!canvas) {
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d', { willReadFrequently: true });
  }

  const tick = () => {
    timer = setTimeout(tick, INTERVAL_MS);
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh || video.readyState < 2) return;

    // 가운데 정사각형 부분만 잘라서 작게 줄인다
    const side = Math.min(vw, vh) * CROP_RATIO;
    const sx = (vw - side) / 2;
    const sy = (vh - side) / 2;
    const size = Math.min(MAX_SIDE, Math.round(side));
    canvas.width = size;
    canvas.height = size;
    ctx.drawImage(video, sx, sy, side, side, 0, 0, size, size);

    const image = ctx.getImageData(0, 0, size, size);
    const code = jsQR(image.data, size, size, { inversionAttempts: 'dontInvert' });
    if (code?.data) {
      const stop = onText(code.data.trim());
      if (stop) stopScan();
    }
  };
  tick();
}

export function stopScan() {
  clearTimeout(timer);
  timer = null;
}
