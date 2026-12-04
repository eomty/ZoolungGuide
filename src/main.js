// 시작점: 글꼴·스타일을 불러오고 화면을 등록한 뒤 첫 화면(파트너 고르기)을 띄운다.

// 글꼴 (둘 다 SIL OFL — 상업적 사용 무료). 앱 안에 포함되어 오프라인에서도 깨지지 않는다.
import '@fontsource/jua/400.css';
import '@fontsource/noto-sans-kr/400.css';
import '@fontsource/noto-sans-kr/700.css';

import './styles/base.css';
import './styles/screens.css';

import { register, go } from './router.js';
import partner from './screens/partner.js';
import pickAnimals from './screens/pickAnimals.js';
import home from './screens/home.js';
import explain from './screens/explain.js';

register('partner', partner); // 화면 1
register('pickAnimals', pickAnimals); // 화면 2
register('home', home); // 화면 3
register('explain', explain); // 화면 4

go('partner');
