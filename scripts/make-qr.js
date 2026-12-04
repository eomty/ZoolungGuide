// 테스트용 QR 인쇄 페이지 만들기
// 실행: npm run qr  →  docs/qr/index.html 생성 (브라우저로 열어 인쇄하거나 모니터에 띄워 찍기)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkpoints = JSON.parse(fs.readFileSync(path.join(root, 'src/data/checkpoints.json'), 'utf8'));

const TYPE_NAME = { zone: '구역', animal: '동물', churu: '숨은 츄르', feed: '먹이 판매대', meal: '식사 구역' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const cards = [];
for (const cp of checkpoints) {
  const svg = await QRCode.toString(cp.code, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
  cards.push(`
    <figure class="card">
      <div class="type">${esc(TYPE_NAME[cp.type] ?? cp.type)}</div>
      ${svg}
      <figcaption>
        <strong>${esc(cp.label)}</strong>
        <code>${esc(cp.code)}</code>
      </figcaption>
    </figure>`);
}

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>주렁 가이드 테스트 QR</title>
<style>
  body { margin: 0; padding: 24px; font-family: 'Noto Sans KR', sans-serif; background: #F3F6EF; color: #1D2A22; }
  h1 { margin: 0 0 4px; color: #2F6B4F; }
  p { margin: 0 0 20px; color: #4D5C52; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
  .card { margin: 0; padding: 16px; background: #fff; border-radius: 16px; text-align: center; break-inside: avoid; }
  .card svg { width: 100%; max-width: 200px; height: auto; display: block; margin: 8px auto; }
  .type { font-size: 13px; color: #2F6B4F; font-weight: 700; }
  figcaption strong { display: block; font-size: 17px; }
  figcaption code { font-size: 12px; color: #4D5C52; }
  @media print {
    body { background: #fff; padding: 0; }
    .grid { grid-template-columns: repeat(3, 1fr); }
    .card { border: 1px solid #ccc; }
  }
</style>
</head>
<body>
  <h1>주렁 가이드 테스트 QR</h1>
  <p>동행 화면의 [체크포인트]를 누르고 아래 QR을 비추세요. 이 파일은 <code>npm run qr</code>로 다시 만들 수 있어요 (checkpoints.json 기준).</p>
  <div class="grid">${cards.join('')}
  </div>
</body>
</html>
`;

const outDir = path.join(root, 'docs/qr');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), html);
console.log(`QR ${checkpoints.length}개 → docs/qr/index.html`);
