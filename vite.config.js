import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  // GitHub Pages 하위 경로에서도 동작하도록 상대 경로로 빌드
  base: './',
  // 카메라는 HTTPS에서만 동작하므로 자체 서명 인증서로 HTTPS 개발 서버를 띄운다
  plugins: [basicSsl()],
  server: {
    host: true, // 같은 와이파이의 태블릿에서 접속 가능하게
    port: 5173,
  },
  build: {
    // model-viewer(3D)는 화면 5에서만 따로 불러오는 큰 파일이라 경고 기준을 올린다
    chunkSizeWarningLimit: 1200,
  },
  preview: {
    host: true,
    port: 4173,
  },
});
