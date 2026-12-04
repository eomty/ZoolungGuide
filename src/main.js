// 시작점: 글꼴·스타일을 불러오고 화면을 등록한 뒤 첫 화면(파트너 고르기)을 띄운다.

// 글꼴 (둘 다 SIL OFL — 상업적 사용 무료). 앱 안에 포함되어 오프라인에서도 깨지지 않는다.
import '@fontsource/jua/400.css';
import '@fontsource/noto-sans-kr/400.css';
import '@fontsource/noto-sans-kr/700.css';

import './styles/base.css';
import './styles/screens.css';

import { register, go, currentScreen } from './router.js';
import { state } from './state.js';
import { onEmpty, addMinutes } from './gauge.js';
import { DEBUG } from './utils.js';
import { mountDebugPanel } from './components/debugPanel.js';
import partner from './screens/partner.js';
import pickAnimals from './screens/pickAnimals.js';
import home from './screens/home.js';
import explain from './screens/explain.js';
import meal from './screens/meal.js';
import churu from './screens/churu.js';
import ar from './screens/ar.js';
import bye from './screens/bye.js';

register('partner', partner); // 화면 1
register('pickAnimals', pickAnimals); // 화면 2
register('home', home); // 화면 3
register('explain', explain); // 화면 4
register('ar', ar); // 화면 5 (5-1 포함)
register('meal', meal); // 화면 6
register('churu', churu); // 화면 7
register('bye', bye); // 화면 8

// 츄르 게이지가 0이 되면: 동행 화면이면 바로 화면 7로.
// 다른 화면(해설 등)이면 동행 화면으로 돌아올 때 보여준다 (home.js)
onEmpty(() => {
  if (currentScreen() === 'home' && !state.hungryShown) {
    state.hungryShown = true;
    go('churu');
  }
});

// 디버그 (?debug=1일 때만): 시연 리허설용 패널 + 브라우저 콘솔용 jg
if (DEBUG) {
  mountDebugPanel();
  window.jg = { state, go, addMinutes };
}

go('partner');
