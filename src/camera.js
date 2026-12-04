// 카메라 관리: 스트림은 하나만 만들고 화면이 바뀌어도 유지한다.
// 켜지면 body에 camera-on 클래스가 붙고, 못 켜면 2D 배경(#camera-fallback)이 보인다.

let stream = null;
let wanted = false; // 카메라를 켜 둔 상태여야 하는지 (앱 전환 후 복구용)

const video = () => document.getElementById('camera');

/**
 * 카메라 켜기. 반드시 버튼 클릭 안에서 처음 호출할 것 (크롬 권한 요청 조건).
 * @returns {Promise<boolean>} 켜졌는지 여부
 */
export async function startCamera() {
  wanted = true;
  if (stream) return true;

  if (!navigator.mediaDevices?.getUserMedia) {
    console.warn('[camera] 이 환경에서는 카메라를 쓸 수 없어요 (HTTPS인지 확인)');
    setOn(false);
    return false;
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' }, // 후면 카메라
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    // 다른 앱에 카메라를 뺏기는 등으로 끊기면 상태를 비워 둔다
    stream.getVideoTracks().forEach((track) => {
      track.addEventListener('ended', () => {
        stream = null;
        setOn(false);
      });
    });

    const v = video();
    v.srcObject = stream;
    await v.play().catch(() => {});
    setOn(true);
    return true;
  } catch (err) {
    console.warn('[camera] 카메라를 켜지 못했어요:', err);
    stream = null;
    setOn(false);
    return false;
  }
}

/** 카메라 끄기 (절전 모드 등) */
export function stopCamera() {
  wanted = false;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  video().srcObject = null;
  setOn(false);
}

export function isCameraOn() {
  return !!stream;
}

/** 카메라 잠깐 쉬기/다시 (태블릿을 내렸을 때). 스트림은 유지한 채 영상만 멈춘다 */
export function pauseCamera(paused) {
  if (!stream) return;
  stream.getVideoTracks().forEach((t) => (t.enabled = !paused));
  if (paused) video().pause();
  else video().play().catch(() => {});
  document.body.classList.toggle('camera-paused', paused);
}

function setOn(on) {
  document.body.classList.toggle('camera-on', on);
  if (!on) document.body.classList.remove('camera-paused');
}

// 다른 앱에 갔다가 돌아왔을 때 카메라가 끊겼으면 다시 켠다 (권한은 이미 받은 상태)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !wanted) return;
  if (!stream) {
    startCamera();
  } else {
    video().play().catch(() => {});
  }
});
