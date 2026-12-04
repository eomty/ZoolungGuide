// 음성: 녹음 mp3를 먼저 쓰고, 없거나 재생이 안 되면 크롬 TTS(ko-KR)로 읽는다.
// 문장 단위로 진행을 알려 주므로 화면에서 자막(지금 읽는 문장)을 강조할 수 있다.
// 한 번에 하나만 재생한다 (새로 재생하면 이전 것은 멈춤).
import config from './data/config.json';

const CHARS_PER_SEC = 6.5 * (config.ttsRate || 1); // TTS 길이 어림용 (초당 글자 수)

let current = null; // 지금 재생 중인 내레이션
let muted = false; // 리허설용 음성 끄기 (디버그 패널)

/** 음성 끄기/켜기 */
export function setMuted(m) {
  muted = m;
  if (m) stopVoice();
}

export function isMuted() {
  return muted;
}
let keepUtterance = null; // 크롬에서 읽는 도중 끝 알림이 사라지는 문제 방지용 참조

export function canSpeak() {
  return 'speechSynthesis' in window;
}

// 일부 기기는 음성 목록을 늦게 불러오므로 미리 한 번 불러 둔다
if (canSpeak()) {
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener?.('voiceschanged', () => speechSynthesis.getVoices());
}

function koreanVoice() {
  const voices = speechSynthesis.getVoices();
  const ko = voices.filter((v) => v.lang?.replace('_', '-').toLowerCase().startsWith('ko'));
  return ko.find((v) => v.localService) || ko[0] || null;
}

/** 대본을 문장으로 나눈다 */
export function splitSentences(text) {
  const parts = String(text).match(/[^.!?…~\n]+[.!?…~]*/g) || [];
  const list = parts.map((s) => s.trim()).filter(Boolean);
  return list.length ? list : [String(text)];
}

/** 지금 나오는 소리를 모두 멈춘다 */
export function stopVoice() {
  current?.stop();
  current = null;
  if (canSpeak()) speechSynthesis.cancel();
}

/** 짧은 안내 한 번 읽기 (TTS). volume: 0~1 (동물 근처에서는 작게) */
export function say(text, { volume = 1 } = {}) {
  const n = createNarration(text, null, {}, { volume });
  n.play();
  return n;
}

/**
 * 내레이션 만들기
 * @param {string} script 읽을 대본
 * @param {string|null} audioSrc 녹음 mp3 경로 (없으면 TTS)
 * @param {{ onState?, onSentence?, onProgress?, onEnd? }} h
 *   onState({ playing, mode })  mode: 'mp3' | 'tts' | 'none'
 *   onSentence(i)               지금 읽는 문장 번호 (-1이면 끝)
 *   onProgress(ratio, sec, totalSec)
 * @param {{ volume?: number }} opts volume: 0~1
 */
export function createNarration(script, audioSrc, h = {}, { volume = 1 } = {}) {
  const sentences = splitSentences(script);
  const lengths = sentences.map((s) => s.length);
  const totalChars = lengths.reduce((a, b) => a + b, 0) || 1;
  const estTotal = totalChars / CHARS_PER_SEC;

  let mode = audioSrc ? 'mp3' : canSpeak() ? 'tts' : 'none';
  let audio = null;
  let playing = false;
  let index = 0;
  let token = 0; // 멈춘 뒤 늦게 오는 TTS 알림 무시용
  let timer = null;
  let sentenceStart = 0;

  const fire = {
    state: () => h.onState?.({ playing, mode }),
    sentence: (i) => h.onSentence?.(i),
    progress: (r, sec, total) => h.onProgress?.(r, sec, total),
    end: () => h.onEnd?.(),
  };

  // 비율(0~1)에 해당하는 문장 번호 (글자 수 비례)
  function sentenceAt(ratio) {
    let acc = 0;
    for (let i = 0; i < lengths.length; i++) {
      acc += lengths[i];
      if (ratio * totalChars < acc) return i;
    }
    return lengths.length - 1;
  }

  function finish() {
    playing = false;
    clearInterval(timer);
    index = 0;
    if (current === api) current = null;
    fire.state();
    fire.progress(1, audio?.duration || estTotal, audio?.duration || estTotal);
    fire.sentence(-1);
    fire.end();
  }

  // ── mp3 ──
  function setupAudio() {
    audio = new Audio(audioSrc);
    audio.preload = 'auto';
    audio.volume = volume;
    audio.addEventListener('error', () => {
      // 파일이 없거나 재생 불가 → TTS로 바꾼다
      if (mode !== 'mp3') return;
      mode = canSpeak() ? 'tts' : 'none';
      audio = null;
      const wasPlaying = playing;
      playing = false;
      fire.state();
      if (wasPlaying) api.play();
    });
    audio.addEventListener('timeupdate', () => {
      if (!audio?.duration) return;
      const r = audio.currentTime / audio.duration;
      fire.progress(r, audio.currentTime, audio.duration);
      const i = sentenceAt(r);
      if (i !== index) {
        index = i;
        fire.sentence(i);
      }
    });
    audio.addEventListener('ended', finish);
  }
  if (mode === 'mp3') setupAudio();

  // ── TTS ──
  function speakFrom(start) {
    const my = ++token;
    speechSynthesis.cancel();

    const speakOne = (k) => {
      if (my !== token) return;
      if (k >= sentences.length) return finish();
      index = k;
      sentenceStart = performance.now();
      fire.sentence(k);

      const u = new SpeechSynthesisUtterance(sentences[k]);
      u.lang = 'ko-KR';
      const v = koreanVoice();
      if (v) u.voice = v;
      u.rate = config.ttsRate ?? 1;
      u.pitch = config.ttsPitch ?? 1;
      u.volume = volume;
      u.onend = () => speakOne(k + 1);
      u.onerror = (e) => {
        if (my !== token || e.error === 'interrupted' || e.error === 'canceled') return;
        console.warn('[voice] TTS 오류:', e.error);
        // 자동 재생이 막힌 경우 등: 멈춤 상태로 두고 재생 버튼을 누르게 한다
        playing = false;
        clearInterval(timer);
        fire.state();
      };
      keepUtterance = u;
      speechSynthesis.speak(u);
    };
    speakOne(start);
  }

  function tickTts() {
    const before = lengths.slice(0, index).reduce((a, b) => a + b, 0);
    const cur = Math.min(lengths[index], ((performance.now() - sentenceStart) / 1000) * CHARS_PER_SEC);
    const r = Math.min(0.99, (before + cur) / totalChars);
    fire.progress(r, r * estTotal, estTotal);
  }

  const api = {
    get mode() {
      return mode;
    },
    sentences,
    estTotal,
    isPlaying: () => playing,

    play() {
      if (playing || muted) return;
      if (current && current !== api) current.stop();
      current = api;
      playing = true;
      fire.state();

      if (mode === 'mp3') {
        audio.play().catch((err) => {
          // 자동 재생이 막힘 → 멈춤 상태로. (파일 오류는 error 이벤트에서 TTS로 바뀜)
          if (err.name === 'NotAllowedError') {
            playing = false;
            fire.state();
          }
        });
      } else if (mode === 'tts') {
        speakFrom(index);
        clearInterval(timer);
        timer = setInterval(tickTts, 200);
      } else {
        playing = false;
        fire.state();
      }
    },

    pause() {
      if (!playing) return;
      playing = false;
      if (mode === 'mp3') audio.pause();
      else if (mode === 'tts') {
        // 안드로이드 크롬은 TTS 일시정지가 불안정해서, 멈췄다가 지금 문장부터 다시 읽는다
        token++;
        speechSynthesis.cancel();
        clearInterval(timer);
      }
      fire.state();
    },

    toggle() {
      playing ? api.pause() : api.play();
    },

    stop() {
      const wasCurrent = current === api;
      playing = false;
      token++;
      clearInterval(timer);
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
      if (mode === 'tts' && wasCurrent) speechSynthesis.cancel();
      index = 0;
      if (wasCurrent) current = null;
    },
  };
  return api;
}
