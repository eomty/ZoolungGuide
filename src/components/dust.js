// 마법 가루 효과: 고양이에서 화살표 쪽으로 반짝이가 흘러간다 (화면 위 2D 연출)

const COLORS = ['#FFE7A3', '#FFE7A3', '#FFD36B', '#FFFFFF'];
const MAX = 70; // 동시에 그리는 최대 개수
const PER_SEC = 28; // 초당 생성 개수

/**
 * @param {HTMLCanvasElement} canvas 효과를 그릴 캔버스 (무대 전체를 덮음)
 * @param {(canvasRect: DOMRect) => { from: {x,y}, to: {x,y} }} getPoints 시작·끝 위치 (캔버스 기준)
 * @returns {() => void} 멈춤 함수
 */
export function startDust(canvas, getPoints) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let pts = null;
  let parts = [];
  let raf = 0;
  let last = 0;
  let spawn = 0;

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    const { from, to } = getPoints(r);
    // 바닥을 따라 휘어 가도록 중간 조절점을 아래로 둔다
    const ctrl = { x: (from.x + to.x) / 2, y: Math.max(from.y, to.y) + 50 };
    pts = { from, to, ctrl };
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  function newPart() {
    return {
      age: 0,
      life: 1.2 + Math.random() * 0.9,
      r: 2 + Math.random() * 4,
      ox: (Math.random() - 0.5) * 60,
      oy: (Math.random() - 0.5) * 40,
      c: COLORS[(Math.random() * COLORS.length) | 0],
    };
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    if (!pts) return;

    spawn += dt * PER_SEC;
    while (spawn >= 1) {
      spawn--;
      if (parts.length < MAX) parts.push(newPart());
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.shadowColor = 'rgba(255, 220, 120, 0.9)';
    ctx.shadowBlur = 8;

    const { from, to, ctrl } = pts;
    parts = parts.filter((p) => (p.age += dt) < p.life);
    for (const p of parts) {
      const k = p.age / p.life; // 0 → 1
      const s = Math.sin(k * Math.PI); // 가운데서 가장 퍼지고 가장 밝게
      const x = (1 - k) ** 2 * from.x + 2 * (1 - k) * k * ctrl.x + k * k * to.x + p.ox * s;
      const y = (1 - k) ** 2 * from.y + 2 * (1 - k) * k * ctrl.y + k * k * to.y + p.oy * s;
      ctx.globalAlpha = 0.95 * s;
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(x, y, p.r * (1 - k * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  };
}
