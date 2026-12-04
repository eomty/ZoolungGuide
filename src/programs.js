// 체험 프로그램 알림: programs.json의 시작 시각 기준으로 [N]분 전에 알린다.
// time이 "14:30" 같은 실제 시각일 때만 동작하고, "[시간]" 자리표시면 알리지 않는다.
// ?debug=1이면 동행 화면에 들어오고 잠시 뒤 시연용 알림을 띄운다.
import programs from './data/programs.json';
import config from './data/config.json';
import { state } from './state.js';
import { DEBUG } from './utils.js';

const DEMO_ID = 'demo';

function demoProgram() {
  const base = programs[0] || {};
  return {
    id: DEMO_ID,
    name: base.name ?? '[체험 이름]',
    place: base.place ?? '[체험 장소]',
    zone: base.zone ?? config.startZone,
    time: '[시간]',
  };
}

/** "14:30" → 오늘 그 시각(ms). 형식이 아니면 null */
function parseTime(text) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text || '');
  if (!m) return null;
  const d = new Date();
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d.getTime();
}

/** id로 체험 찾기 (시연용 포함) */
export function programById(id) {
  if (id === DEMO_ID) return demoProgram();
  return programs.find((p) => p.id === id) || null;
}

/** 지금 알릴 체험 (없으면 null). 시작 [N]분 전부터 시작 시각까지 */
export function dueProgram(now = Date.now()) {
  const lead = (config.programAlertMinutesBefore ?? 10) * 60000;

  for (const p of programs) {
    if (state.alerted.includes(p.id)) continue;
    const start = parseTime(p.time);
    if (start != null && now >= start - lead && now < start) return p;
  }

  // 디버그 시연용
  if (DEBUG && !state.alerted.includes(DEMO_ID) && state.homeEnteredAt) {
    if (now - state.homeEnteredAt >= (config.debugProgramDelaySec ?? 30) * 1000) {
      state.demoProgramStart ??= now + lead;
      if (now < state.demoProgramStart) return demoProgram();
    }
  }
  return null;
}
