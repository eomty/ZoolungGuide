// 작은 효과음 (파일 없이 브라우저에서 만든다)
// 동물 근처에서 쓰므로 볼륨을 작게 둔다. 실제 동물 쪽으로 큰 소리를 내지 않는다.

const VOLUME = 0.06;
let ctx = null;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** "띠링" 깨어나는 소리 */
export function chime() {
  const ac = audioCtx();
  if (!ac) return;
  const now = ac.currentTime;
  [
    [1318.5, 0], // E6
    [1760, 0.12], // A6
  ].forEach(([freq, delay]) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, now + delay);
    gain.gain.linearRampToValueAtTime(VOLUME, now + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.6);
    osc.connect(gain).connect(ac.destination);
    osc.start(now + delay);
    osc.stop(now + delay + 0.65);
  });
}

/** "찰칵" 셔터 소리 */
export function shutter() {
  const ac = audioCtx();
  if (!ac) return;
  const now = ac.currentTime;
  const len = Math.floor(ac.sampleRate * 0.06);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  const gain = ac.createGain();
  src.buffer = buf;
  gain.gain.value = VOLUME * 1.5;
  src.connect(gain).connect(ac.destination);
  src.start(now);
}
