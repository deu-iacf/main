/* =========================================================
   동의산단 AI 워크스페이스 — 기본 설정 파일
   ---------------------------------------------------------
   이 파일 하나로 워크스페이스의 이름, 로그인 정책, 메뉴별 초기 자료를
   바꿀 수 있습니다. (설치가이드.md 참고)

   ★ 자주 고치는 곳
     1) title / subtitle   : 화면 위에 보이는 이름
     2) GOOGLE_CLIENT_ID   : 구글 계정 로그인 (없으면 체험용 전환만 동작)
     3) ALLOWED_DOMAINS    : 이용을 허용할 학교 도메인
     4) ADMIN_EMAILS       : 관리자(원진희 팀장님) 계정
     5) API_URL            : 구글 드라이브(스프레드시트) 저장 주소
     6) ROOMS / APPS       : 호실 기본값과 앱 카드
     7) SEED               : 메뉴별 처음 보여 줄 자료
        (관리자 화면에서 고친 내용은 이 파일이 아니라
         브라우저/구글 시트에 따로 저장됩니다)
   ========================================================= */
window.WEB_HUB_CONFIG = {

  /* ---------- 1) 워크스페이스 이름 ---------- */
  org: '동의대학교 산학협력단',
  title: '동의산단 AI 워크스페이스',
  nameEn: 'DEU IACF AI WORKSPACE',
  subtitle: '업무 자동화와 공간 예약을 한곳에서',
  tel: '051-890-2401',
  address: '부산광역시 부산진구 엄광로 176 · 산학협력단 산학기획팀',

  /* ---------- 2) 구글 로그인 ----------
     Google Cloud에서 만든 OAuth 클라이언트 ID(웹 애플리케이션)를 넣습니다.
     비워 두면 구글 로그인 버튼은 안내 문구로 바뀌고,
     '체험용 전환'(관리자 / 일반 교직원)으로 화면을 확인할 수 있습니다. */
  GOOGLE_CLIENT_ID: '',

  /* ---------- 3) 이용 가능한 학교 도메인 ---------- */
  ALLOWED_DOMAINS: ['g.deu.ac.kr', 'deu.ac.kr'],

  /* ---------- 4) 관리자 계정 ----------
     여기에 적힌 계정은 도메인 제한과 관계없이 관리자로 인정됩니다. */
  ADMIN_EMAILS: ['jhwon@g.deu.ac.kr', 'jhwon@deu.ac.kr'],

  /* ---------- 5) 관리자 PIN ----------
     보안: 공개 저장소(GitHub Pages)에 관리자 PIN을 평문으로 두지 않습니다.
     비워 두면 PIN 입력으로는 로그인되지 않고, 관리자 권한은
     ADMIN_EMAILS 의 구글 계정 또는 체험용 전환으로만 얻습니다. */
  DEMO_ADMIN_PIN: '',

  /* ---------- 6) 구글 드라이브(스프레드시트) 저장 주소 ----------
     Apps Script 웹 앱 주소(https://script.google.com/macros/s/..../exec).
     비워 두면 이 브라우저(localStorage)에만 저장됩니다.
     화면의 [드라이브 연결]에서 넣은 주소가 이 값보다 우선합니다. */
  API_URL: 'https://script.google.com/macros/s/AKfycbzVrShHqTYh9LnP1Me0hN2owNSlLfychkpiub1O6uDNBBtvg6D3Q_96hiZGEmadSlB2SA/exec',

  /* ---------- 7) 호실 기본값 ----------
     운영 시간·안내 문구는 관리자 콘솔에서 바꾸면 그 값이 우선합니다.
     capacity 를 넘는 인원은 신청 단계에서 막습니다. */
  ROOMS: [
    {
      id: 'r8',
      floor: '8F',
      name: '8층 회의실',
      use: '산학협력단 일반 회의·간담회',
      capacity: 14,
      equipment: ['프로젝터', '화이트보드', '회의용 마이크'],
      open: '09:00',
      close: '18:00',
      slotMin: 30,
      notice: '30분 단위로 신청할 수 있습니다. 회의가 끝나면 의자와 장비를 정리해 주세요.'
    },
    {
      id: 'r7',
      floor: '7F',
      name: '7층 화상회의실',
      use: '온라인 회의·원격 화상 장비 구비',
      capacity: 8,
      equipment: ['화상회의 시스템', '대형 모니터', '천장 마이크'],
      open: '09:00',
      close: '18:00',
      slotMin: 30,
      notice: '화상 장비는 사용 10분 전에 켜 두고, 연결이 안 되면 산학기획팀에 알려 주세요.'
    }
  ],

  /* ---------- 8) AI 앱스 기본 카드 ----------
     view 가 있으면 워크스페이스 안에서 화면을 바꾸고, url 이 있으면 그 주소로 엽니다.
     관리자 화면에서 카드를 더하거나 지울 수 있습니다. */
  APPS: [
    {
      id: 'rooms',
      icon: '🏢',
      name: '8층·7층 회의실 예약·관리',
      desc: '8층 회의실과 7층 화상회의실의 빈 시간을 확인하고 사용을 신청합니다. 관리자는 승인과 차단, 운영 시간을 관리합니다.',
      view: 'rooms',
      badge: '사용 가능',
      badgeKind: 'ready',
      tags: ['회의실 예약', '승인 관리', '운영 시간']
    },
    {
      id: 'roulette',
      icon: '🎡',
      name: '산단 송년회 경품 룰렛',
      desc: '참석자 명단과 경품을 넣고 룰렛을 돌려 당첨자를 뽑습니다. 경품 설정과 당첨 기록이 구글 드라이브에 저장됩니다.',
      url: './apps/roulette/index.html',
      badge: '사용 가능',
      badgeKind: 'ready',
      tags: ['경품 추첨', '당첨 기록', '무대 화면']
    },
    {
      id: 'hubguide',
      icon: '🧭',
      name: '워크스페이스 사용 안내',
      desc: '메뉴별 사용법과 관리자 기능, 구글 드라이브 연결 방법을 한 화면에 정리했습니다.',
      view: 'forms',
      badge: '안내',
      badgeKind: 'ready',
      tags: ['사용법', '관리자', '드라이브 연결']
    }
  ],

  /* =========================================================
     9) 메뉴별 처음 자료(SEED)
     ---------------------------------------------------------
     · 관리자가 화면에서 추가·수정·삭제한 내용이 있으면 그 내용이 우선합니다.
     · 표시된 공고·업체·맛집은 '확인된 원문' 또는 '예시'로 구분해 두었습니다.
     · 날짜(deadline·date)는 YYYY-MM-DD 형식입니다.
     ========================================================= */
  SEED: {

    /* ---------- 연구과제 도우미 : 공모 목록 ---------- */
    projects: [
      {
        id: 'p-changup2027',
        title: '2027년 창업중심대학 사업 신청 (동남권 1개교)',
        agency: '중소벤처기업부',
        cat: '사업',
        type: '정부',
        deadline: '2026-12-23',
        amount: '연 64억 원 내외',
        link: 'https://www.mss.go.kr',
        note: '중기부 공고 제2026-646호(2026-12-02). 12-23 16:00 마감. 재원 확약·협력 공문이 관건.'
      },
      {
        id: 'p-bid47',
        title: '산학협력단 제2026-47호 — BioHealth-X 실습기자재(노트북) 구입 입찰',
        agency: '동의대학교 산학협력단',
        cat: '입찰',
        type: '교내',
        deadline: '2026-12-17',
        amount: '제한경쟁입찰',
        link: 'https://www.deu.ac.kr/www/deu-bids.do?mode=view&articleNo=514228',
        note: '입찰마감 2026-12-17 10:00. 상세는 나라장터(g2b.go.kr).'
      },
      {
        id: 'p-job-info',
        title: '2027학년도 산학협력중점교원 신규채용 (정보보호특성화대학사업단)',
        agency: '정보보호특성화대학사업단',
        cat: '채용',
        type: '교내',
        deadline: '2026-12-09',
        amount: '비전임교원',
        link: 'https://www.deu.ac.kr/www/deu-job.do?mode=view&articleNo=514292',
        note: '이메일 접수(15565@deu.ac.kr). 문의 051-890-2141.'
      },
      {
        id: 'p-bid44',
        title: '산학협력단 입찰공고 제2026-44~46호 (진행 중 공고 묶음)',
        agency: '동의대학교 산학협력단',
        cat: '입찰',
        type: '교내',
        deadline: '',
        amount: '제한경쟁입찰',
        link: 'https://www.deu.ac.kr/www/deu-bids.do',
        note: '품목·예정가격·마감은 산학협력단 입찰공고 게시판과 나라장터에서 확인하세요.'
      },
      {
        id: 'p-iris',
        title: '국가 R&D 사업공고 상시 확인 (IRIS)',
        agency: '한국연구재단 IRIS',
        cat: '과제',
        type: '정부',
        deadline: '',
        amount: '',
        link: 'https://www.iris.go.kr',
        note: '부처별 신규 공고가 매일 올라옵니다. 과제 목록은 범부처통합연구지원시스템에서 검색.'
      },
      {
        id: 'p-bizinfo',
        title: '정부 지원사업 공고 상시 확인 (기업마당)',
        agency: '중소벤처기업부 기업마당',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '',
        link: 'https://www.bizinfo.go.kr',
        note: '산학협력·기업지원 공고를 지역·분야로 걸러 볼 수 있습니다.'
      },
      {
        id: 'p-busan',
        title: '부산광역시 고시·공고 (지자체 지원사업)',
        agency: '부산광역시',
        cat: '사업',
        type: '지자체',
        deadline: '',
        amount: '',
        link: 'https://www.busan.go.kr',
        note: '시·구청 공모는 고시공고 게시판에서 확인합니다.'
      },
      {
        id: 'p-btp',
        title: '부산테크노파크 사업공고 (지역산업 기술개발)',
        agency: '부산테크노파크',
        cat: '사업',
        type: '지자체',
        deadline: '',
        amount: '',
        link: 'https://www.btp.or.kr',
        note: '부산 지역 기업·대학 컨소시엄 공고가 자주 올라옵니다.'
      },
      {
        id: 'p-rise',
        title: 'RISE·기업지원포탈 공고 (동의대)',
        agency: '동의대학교 기업지원포탈',
        cat: '과제',
        type: '지자체',
        deadline: '',
        amount: '',
        link: 'https://rise.deu.ac.kr/portal/Page/Default.aspx',
        note: '공동연구 신청, 가족회사 조회, 공용장비 신청 창구가 한곳에 있습니다.'
      },
      {
        id: 'p-company',
        title: '기업 위탁·공동연구 접수 (가족회사·기업 애로기술)',
        agency: '동의대학교 기업지원포털',
        cat: '과제',
        type: '민간',
        deadline: '',
        amount: '기업 협의',
        link: 'https://rise.deu.ac.kr/portal/Page/Default.aspx',
        note: '기업 위탁과제·공동기술개발·애로기술 지도를 상시 접수합니다.'
      },
      {
        id: 'p-rnd-board',
        title: '산학협력단 교외과제공모 게시판',
        agency: '동의대학교 산학협력단',
        cat: '과제',
        type: '교내',
        deadline: '',
        amount: '',
        link: 'https://www.deu.ac.kr/rnd/sub04_02.do',
        note: '산학기획팀이 접수·공유하는 교외과제 공모 원문.'
      }
    ],

    /* ---------- 가족회사 : 협약 기업 목록(예시) ---------- */
    companies: [
      { id: 'c1', name: '(주)부산정밀', sector: '기계·부품', grade: 'Gold', since: '2023', contact: '기술연구소', phone: '', email: '', tags: ['공동연구', '현장실습'], sample: true, note: '예시 자료입니다. 관리자 화면에서 실제 협약 기업으로 바꿔 주세요.' },
      { id: 'c2', name: '(주)가야테크', sector: '전기·전자', grade: 'Silver', since: '2024', contact: '대표이사', phone: '', email: '', tags: ['공용장비', '기술지도'], sample: true, note: '예시 자료입니다.' },
      { id: 'c3', name: '동의소프트(주)', sector: 'IT·SW', grade: 'Platinum', since: '2022', contact: '전략기획팀', phone: '', email: '', tags: ['공동연구', '재직자교육', '채용연계'], sample: true, note: '예시 자료입니다.' },
      { id: 'c4', name: '(주)엄광전자', sector: '전기·전자', grade: '기본', since: '2025', contact: '연구개발팀', phone: '', email: '', tags: ['기술지도'], sample: true, note: '예시 자료입니다.' },
      { id: 'c5', name: '부산바이오랩(주)', sector: '바이오·의료', grade: 'Gold', since: '2023', contact: '연구소', phone: '', email: '', tags: ['공동연구', '장비활용'], sample: true, note: '예시 자료입니다.' },
      { id: 'c6', name: '(주)서면푸드', sector: '식품·가공', grade: 'Silver', since: '2024', contact: '품질관리팀', phone: '', email: '', tags: ['현장실습', '상품화지원'], sample: true, note: '예시 자료입니다.' }
    ],

    /* ---------- 오늘 점심 : 동의대역·가야동·서면 맛집 ---------- */
    restaurants: [
      { id: 'l1', name: '가야정', category: '한식', area: '가야동', menu: '한정식·제육·갈비', price: '2만 이상', address: '부산진구 엄광로 134번길 35', phone: '051-892-3311', hours: '10:30~21:00', note: '동의대 후원의 집 · 단체 식사 가능', sponsor: true },
      { id: 'l2', name: '금천곰탕', category: '한식', area: '가야동', menu: '곰탕·수육', price: '1만~2만', address: '부산진구 가야대로 572번길 24', phone: '051-895-0245', hours: '09:00~20:00', note: '동의대 후원의 집', sponsor: true },
      { id: 'l3', name: '가야포차선지국밥', category: '한식', area: '가야동', menu: '선지국밥 8,000원·수구레국밥', price: '~1만', address: '부산진구 가야공원로 58', phone: '051-894-6921', hours: '24시간', note: '착한가격업소 · 동의대역 680m', sponsor: false },
      { id: 'l4', name: '장터돼지국밥', category: '한식', area: '동의대역', menu: '돼지국밥·수육', price: '~1만', address: '동의대역 도보 5분(352m)', phone: '', hours: '06:00~21:00', note: '1980년부터 · 동의대역 5분', sponsor: false },
      { id: 'l5', name: '냉수탕가든', category: '한식', area: '가야동', menu: '오리불고기·오리백숙', price: '2만 이상', address: '부산진구 가야공원로 107', phone: '051-897-5252', hours: '11:00~21:30', note: '동의대 후원의 집 · 단체·주차 가능', sponsor: true },
      { id: 'l6', name: '유영곤드레식당', category: '한식', area: '가야동', menu: '곤드레밥·청국장', price: '1만~2만', address: '부산진구 엄광로 134번길 6', phone: '051-891-2346', hours: '11:00~20:00', note: '동의대 후원의 집', sponsor: true },
      { id: 'l7', name: '손영숙아구찜복집', category: '한식', area: '가야동', menu: '아구찜·복지리', price: '2만 이상', address: '부산진구 가야공원로 53-1', phone: '051-891-2929', hours: '11:00~21:00', note: '동의대 후원의 집', sponsor: true },
      { id: 'l8', name: '원조가야밀면', category: '한식', area: '가야동', menu: '물밀면·비빔밀면·만두', price: '~1만', address: '부산진구 가야대로 572번길 105', phone: '0507-1344-9288', hours: '11:00~19:50', note: '동의대 대표 밀면집', sponsor: false },
      { id: 'l9', name: '가야골 추어탕', category: '한식', area: '가야동', menu: '추어탕 13,000원(고등어구이 포함)', price: '1만~2만', address: '부산진구 가야공원로 55-1', phone: '051-892-1333', hours: '11:00~15:00', note: '점심에만 영업 · 라스트오더 14:30', sponsor: false },
      { id: 'l10', name: '만리장성', category: '중식', area: '개금동', menu: '짜장·짬뽕·탕수육', price: '1만~2만', address: '부산진구 가야대로 482번길 106', phone: '051-897-4411', hours: '11:00~20:00', note: '동의대 후원의 집', sponsor: true },
      { id: 'l11', name: '수라반점 가야점', category: '중식', area: '가야동', menu: '짜장면 7,000원·수라짬뽕', price: '1만~2만', address: '부산진구 엄광로 143', phone: '0507-1370-5854', hours: '11:00~21:00 (월 휴무)', note: '짬뽕 전문 · 가야공원 인근', sponsor: false },
      { id: 'l12', name: '가야반점', category: '중식', area: '동의대역', menu: '짜장·짬뽕', price: '~1만', address: '동의대역 도보 5분(345m)', phone: '', hours: '11:00~20:00', note: '1988년부터', sponsor: false },
      { id: 'l13', name: '부산초밥', category: '일식', area: '서면', menu: '초밥·사시미', price: '2만 이상', address: '부산진구 부전로 66번길 16', phone: '051-819-1688', hours: '11:30~22:00', note: '동의대 후원의 집 · 서면', sponsor: true },
      { id: 'l14', name: '남보현국수 가야', category: '일식', area: '가야동', menu: '우동·국수', price: '~1만', address: '가야대로 613 유림아파트 상가 201호', phone: '', hours: '11:00~20:00', note: '평점 4.8 · 깔끔한 국수', sponsor: false },
      { id: 'l15', name: '서면수제왕돈까스', category: '양식', area: '가야동', menu: '수제왕돈까스', price: '~1만', address: '가야동 460-25', phone: '051-894-1133', hours: '11:30~21:00', note: '가성비 돈까스', sponsor: false },
      { id: 'l16', name: '가야수제돈까스', category: '양식', area: '동의대역', menu: '수제왕돈까스 9,500원', price: '~1만', address: '동의대역 도보 5분(334m)', phone: '', hours: '11:00~20:00', note: '착한가격업소', sponsor: false },
      { id: 'l17', name: '이가월남쌀국수', category: '양식', area: '동의대역', menu: '쌀국수·반미', price: '~1만', address: '가야대로 556번길 5', phone: '051-231-7970', hours: '11:00~21:00 (일 15:00까지)', note: '12시간 우린 육수 · 평점 4.5', sponsor: false },
      { id: 'l18', name: '고미맛집', category: '분식', area: '동의대역', menu: '김밥·라면·떡볶이', price: '~1만', address: '동의대역 도보 7분(497m)', phone: '', hours: '09:00~19:00', note: '1997년부터 · 동의대 앞 분식', sponsor: false },
      { id: 'l19', name: '울타리없는만두집', category: '분식', area: '동의대역', menu: '만두·칼국수', price: '~1만', address: '동의대역 도보 6분(417m)', phone: '', hours: '10:00~19:00', note: '2001년부터', sponsor: false },
      { id: 'l20', name: '봉구스밥버거 동의대점', category: '분식', area: '동의대역', menu: '밥버거', price: '~1만', address: '부산진구 엄광로 176-5', phone: '051-898-5094', hours: '09:30~20:00', note: '빠른 한 끼', sponsor: false }
    ],

    /* ---------- 서식·규정 : 산단 자료실 ---------- */
    forms: [
      { id: 'f1', title: '동의대학교 연구비관리규정 및 연구비관리세부지침', kind: '규정', team: '연구지원', version: '2024.03.01 시행', updated: '2024-03-27', link: 'https://sanhak.deu.ac.kr/rnd/sub04_04.do?articleNo=38543&mode=view', note: '기존 연구비중앙관리규정 → 연구비관리규정으로 변경' },
      { id: 'f2', title: '교외연구비관리지침 개정 (2025.08.01 시행)', kind: '지침', team: '연구지원', version: '2025.08.01', updated: '2025-09-01', link: 'https://www.deu.ac.kr/rnd/sub04_04.do?mode=view&articleNo=74378', note: '개정본 첨부(hwp)' },
      { id: 'f3', title: '국가연구개발혁신법 매뉴얼(2026.07. 개정)', kind: '매뉴얼', team: '연구지원', version: '2026.07', updated: '2026-07-15', link: 'https://www.deu.ac.kr/rnd/sub04_04.do?mode=view&articleNo=87802', note: '연구비 집행·정산 공통 기준' },
      { id: 'f4', title: '올바른 연구비 사용을 위한 자료집 (한국연구재단)', kind: '매뉴얼', team: '연구지원', version: '2025.06', updated: '2025-06-27', link: 'https://www.deu.ac.kr/rnd/sub04_04.do?mode=view&articleNo=72173', note: '' },
      { id: 'f5', title: '입찰 참가 서류 안내', kind: '서식', team: '구매·계약', version: '2025.06', updated: '2025-06-16', link: 'https://www.deu.ac.kr/rnd/sub04_04.do?mode=view&articleNo=71810', note: '입찰 참가 시 제출 서류 일체' },
      { id: 'f6', title: '동의대학교 학생연구자지원규정', kind: '규정', team: '연구지원', version: '2024.12', updated: '2024-12-26', link: 'https://www.deu.ac.kr/rnd/sub04_04.do?mode=view&articleNo=49440', note: '' },
      { id: 'f7', title: '산학협력단 정관·운영규정 (학칙/규정 제6편)', kind: '규정', team: '산학기획', version: '현행', updated: '', link: 'https://www.deu.ac.kr/www/rules.do', note: '제6편 산학협력단 규정 전체 목록' },
      { id: 'f8', title: '랩렌탈(연구실 대관) 운영규정 — 제정 검토본', kind: '규정', team: '산학기획', version: '2026-12-05 수정본', updated: '2026-12-05', link: '', note: '규정번호 6-0-43 예정 · 시행 목표 2027-06-01 · 부서·법인 협의 중' },
      { id: 'f9', title: '가족회사 신청서·현황표', kind: '서식', team: '산학기획', version: '현행', updated: '', link: 'https://sanhak.deu.ac.kr/rnd/sub02_02.do', note: '협약 절차·등급별 혜택 안내 포함' },
      { id: 'f10', title: '연구시설·장비 공동활용(공용장비) 신청', kind: '서식', team: '연구지원', version: '현행', updated: '', link: 'https://rise.deu.ac.kr/portal/Page/Default.aspx', note: '기업지원포탈 > 공용장비' },
      { id: 'f11', title: '회의비·여비 정산 서식 (연구비 집행)', kind: '서식', team: '연구지원', version: '현행', updated: '', link: 'https://www.deu.ac.kr/rnd/sub04_04.do', note: '자료실에서 최신 양식을 내려받아 사용' },
      { id: 'f12', title: '공문 의뢰서 (교내·외 발송)', kind: '서식', team: '산학기획', version: '현행', updated: '', link: '', note: '산학기획팀(051-890-2401)에 요청' }
    ],

    /* ---------- 공지·일정 ---------- */
    notices: [
      { id: 'n1', kind: '일정', title: '2027학년도 산학협력중점교원 채용 접수 마감', date: '2026-12-09', time: '', team: '정보보호특성화대학사업단', cat: '채용', type: '교내', pinned: true, body: '이메일 접수(15565@deu.ac.kr). 1차 합격자 발표 12-10, 면접 12-11, 최종 발표 12-14.', link: 'https://www.deu.ac.kr/www/deu-job.do?mode=view&articleNo=514292' },
      { id: 'n2', kind: '일정', title: 'BioHealth-X 실습기자재(노트북) 입찰 마감', date: '2026-12-17', time: '10:00', team: '산학협력단', cat: '입찰', type: '교내', pinned: true, body: '산학협력단 제2026-47호 제한경쟁입찰. 나라장터(g2b.go.kr)에서 참가 신청.', link: 'https://www.deu.ac.kr/www/deu-bids.do?mode=view&articleNo=514228' },
      { id: 'n3', kind: '일정', title: '2027년 창업중심대학 사업 신청 마감', date: '2026-12-23', time: '16:00', team: '산학기획팀', cat: '사업', type: '정부', pinned: true, body: '중기부 공고 제2026-646호. 동남권 1개교, 연 64억 원 내외. 재원 확약·외부 협력 공문 준비.', link: 'https://www.mss.go.kr' },
      { id: 'n4', kind: '공지', title: '국가연구개발혁신법 매뉴얼(2026.07. 개정) 공유', date: '2026-07-15', time: '', team: '연구지원', pinned: false, body: '개정 매뉴얼을 자료실에 올렸습니다. 연구비 집행·정산 시 최신본을 확인해 주세요.', link: 'https://www.deu.ac.kr/rnd/sub04_04.do?mode=view&articleNo=87802' },
      { id: 'n5', kind: '공지', title: '교외연구비관리지침 개정 알림(2025.08.01)', date: '2025-09-01', time: '', team: '연구지원', pinned: false, body: '교외연구비관리지침이 개정되었습니다. 첨부 개정본을 확인해 주세요.', link: 'https://www.deu.ac.kr/rnd/sub04_04.do?mode=view&articleNo=74378' },
      { id: 'n6', kind: '공지', title: '2026년 산업·연구보안 공모전 공고', date: '2026-09-11', time: '', team: '산학기획팀', pinned: false, body: '산업·연구보안 우수사례 공모. 산학협력단 공지사항 원문을 확인해 주세요.', link: 'https://www.deu.ac.kr/rnd/sub04_01.do' }
    ],

    /* ---------- 자주 묻는 질문 ---------- */
    faqs: [
      { id: 'q1', tag: '회의실', q: '회의실은 어떻게 예약하나요?', a: '로그인 후 [회의실 예약]에서 날짜를 고르고, 8층 회의실 또는 7층 화상회의실의 빈 칸(30분 단위)을 눌러 신청합니다. 관리자 승인 후 예약이 확정됩니다.' },
      { id: 'q2', tag: '회의실', q: '예약 승인은 누가 하나요?', a: '관리자(산학기획팀장)가 [관리자 콘솔]에서 승인·반려합니다. 승인 전에는 승인 대기 상태로 표시되고, 같은 시간에 다른 신청이 겹치면 등록되지 않습니다.' },
      { id: 'q3', tag: '로그인', q: '@g.deu.ac.kr 계정이 없으면 쓸 수 없나요?', a: '네. 구글 로그인은 동의대 학교 계정(@g.deu.ac.kr, @deu.ac.kr)만 허용하고 외부 계정은 차단합니다. 화면만 먼저 보려면 로그인 창의 체험용 전환을 쓰세요.' },
      { id: 'q4', tag: '서식', q: '연구비 정산 서식은 어디서 받나요?', a: '[서식·규정] 메뉴에서 규정·지침·서식을 검색할 수 있습니다. 원문은 산학협력단 자료실(규정/양식)에서 최신본을 내려받아 사용하세요.' },
      { id: 'q5', tag: '가족회사', q: '가족회사 가입은 어떻게 하나요?', a: '[가족회사] 메뉴의 안내와 등급별 혜택을 확인한 뒤, 신청서·현황표를 작성해 산학협력단(051-890-2405, 40284@deu.ac.kr)으로 제출합니다. 기업지원포탈에서도 조회·신청할 수 있습니다.' },
      { id: 'q6', tag: '공고', q: '공고는 얼마나 자주 갱신되나요?', a: '관리자가 [연구과제 도우미]에서 등록한 공고는 즉시 반영됩니다. 상시 공고는 IRIS·기업마당·부산시·산학협력단 게시판 원문 링크로 바로 이동할 수 있습니다.' },
      { id: 'q7', tag: '저장', q: '입력한 자료는 어디에 저장되나요?', a: '관리자 콘솔에서 구글 드라이브(Apps Script 주소)를 연결하면 구글 스프레드시트에 저장되어 여러 사람이 같은 자료를 봅니다. 연결하지 않으면 이 브라우저에만 저장됩니다.' }
    ]
  },

  /* =========================================================
     10) 경영·기획 대시보드 처음 자료 (DOCS)
     ---------------------------------------------------------
     · 실태조사 · 재무회계 · 발전지표 화면의 처음 값입니다.
     · 관리자가 화면에서 저장하면 이 파일이 아니라
       구글 시트의 '앱_설정'(survey_data · finance_data · kpi_data)에 기록되고
       그 값이 이 파일보다 우선합니다.
     · 아래 수치는 모두 화면 확인용 '예시'입니다. 실제 산단 자료로 바꿔 쓰세요.
     ========================================================= */
  DOCS: {

    /* ---------- 1) 산학협력실태조사 ---------- */
    survey: {
      source: '교육부·한국연구재단 「대학 산학협력실태조사」 표준 항목 기준',
      years: [2023, 2024, 2025, 2026],
      items: [
        { id: 'research', name: '연구비 수주 총액', unit: '억원', group: '연구비', kpi: true, values: [420, 465, 512, 568], note: '교내·교외 연구비 합계' },
        { id: 'indirect', name: '간접비 수익', unit: '억원', group: '연구비', values: [38.5, 42.1, 47.6, 52.4], note: '연구비 간접비 수입' },
        { id: 'patent', name: '지식재산 출원 건수', unit: '건', group: '기술사업화', values: [55, 63, 70, 78], note: '특허·실용신안 출원' },
        { id: 'techCount', name: '기술이전 건수', unit: '건', group: '기술사업화', kpi: true, values: [18, 21, 24, 27], note: '계약 체결 기준' },
        { id: 'techFee', name: '기술이전 수입료', unit: '백만원', group: '기술사업화', values: [320, 385, 450, 520], note: '정액·경상기술료 합계' },
        { id: 'family', name: '가족회사 수', unit: '개사', group: '산학협력', kpi: true, values: [410, 438, 465, 492], note: '협약 유지 기업 기준' },
        { id: 'joint', name: '산학공동연구 과제', unit: '건', group: '산학협력', values: [62, 71, 78, 85], note: '기업 위탁·공동기술개발' },
        { id: 'startup', name: '창업기업 수', unit: '개사', group: '창업보육', values: [12, 14, 17, 19], note: '교원·학생·연구자 창업' },
        { id: 'incub', name: '창업보육 입주기업', unit: '개사', group: '창업보육', values: [9, 10, 12, 13], note: '보육센터 입주 기준' },
        { id: 'staff', name: '전담인력 수', unit: '명', group: '인력·조직', kpi: true, values: [18, 19, 21, 22], note: '산학협력단 전담 직원' },
        { id: 'field', name: '현장실습 참여 학생', unit: '명', group: '인력·조직', values: [310, 342, 368, 395], note: '국내·외 현장실습 합계' }
      ]
    },

    /* ---------- 2) 재무회계표 (단위: 백만원) ---------- */
    finance: {
      year: 2026,
      unit: '백만원',
      basis: '산학협력단 회계처리규칙(사립대학 산학협력단 회계처리 기준) 요약',
      accounts: [
        { id: 'rv1', code: '4110', name: '국고 연구수익', type: '수익', group: '국고', budget: 25800, amount: 24600, note: '정부 R&D·부처 사업' },
        { id: 'rv2', code: '4120', name: '지자체 연구수익', type: '수익', group: '지자체', budget: 4100, amount: 3850, note: '부산시·구청 사업' },
        { id: 'rv3', code: '4130', name: '산업체 연구수익', type: '수익', group: '산업체', budget: 8900, amount: 8420, note: '기업 위탁·공동연구' },
        { id: 'rv4', code: '4140', name: '간접비 수익', type: '수익', group: '간접비', budget: 5600, amount: 5240, note: '연구비 간접비' },
        { id: 'rv5', code: '4150', name: '기술이전 수입', type: '수익', group: '기술이전', budget: 700, amount: 640, note: '기술료·특허 수입' },
        { id: 'rv6', code: '4160', name: '기타 수익', type: '수익', group: '기타', budget: 380, amount: 410, note: '이자·임대·교육 수입' },
        { id: 'ex1', code: '5110', name: '인건비', type: '비용', group: '인건비', budget: 26400, amount: 25800, note: '연구원·보조원·전담인력' },
        { id: 'ex2', code: '5120', name: '직접비(연구활동비·기자재)', type: '비용', group: '직접비', budget: 12600, amount: 11980, note: '연구활동비·기자재·장비' },
        { id: 'ex3', code: '5130', name: '일반관리비', type: '비용', group: '일반관리비', budget: 4100, amount: 3940, note: '운영·사무·공과금' },
        { id: 'ex4', code: '5140', name: '기타 운영비', type: '비용', group: '기타', budget: 1250, amount: 1180, note: '행사·홍보·교육' },
        { id: 'as1', code: '1110', name: '현금 및 예금', type: '자산', group: '유동자산', budget: null, amount: 12300, note: '보통예금·정기예금' },
        { id: 'as2', code: '1130', name: '미수금', type: '자산', group: '유동자산', budget: null, amount: 3180, note: '연구비·기술료 미수' },
        { id: 'as3', code: '1140', name: '선급비용', type: '자산', group: '유동자산', budget: null, amount: 620, note: '보험·구독 선급분' },
        { id: 'li1', code: '2110', name: '미지급금', type: '부채', group: '유동부채', budget: null, amount: 2420, note: '용역·구매 대금' },
        { id: 'li2', code: '2120', name: '선수금', type: '부채', group: '유동부채', budget: null, amount: 6850, note: '차년도 연구비 선수령' },
        { id: 'li3', code: '2210', name: '퇴직급여충당부채', type: '부채', group: '비유동부채', budget: null, amount: 3120, note: '전담인력 퇴직급여' }
      ]
    },

    /* ---------- 3) 중장기 발전계획 지표 ---------- */
    kpi: {
      period: '2026년 4분기 실적 기준',
      plan: '산학협력단 중장기 발전계획(2024~2028)',
      strategies: [
        { id: 's1', name: 'R&D 수주 고도화', short: 'R&D', desc: '국가·지역 R&D 수주 확대와 간접비 비율 개선' },
        { id: 's2', name: '지산학·가족회사', short: '지산학', desc: '가족회사 확충과 현장밀착 산학협력' },
        { id: 's3', name: '기술사업화·창업', short: '사업화', desc: '기술이전·창업보육 성과 창출' },
        { id: 's4', name: '경영·AI 혁신', short: '혁신', desc: '업무 자동화와 데이터 기반 경영' }
      ],
      items: [
        { id: 'k1', strategy: 's1', name: '연구비 수주 총액', unit: '억원', target: 600, current: 568, owner: '산학기획팀', due: '2026-12', note: '전년 512억 원 대비 10.9% 증가' },
        { id: 'k2', strategy: 's1', name: '간접비 수익', unit: '억원', target: 56, current: 52.4, owner: '연구지원팀', due: '2026-12', note: '간접비율 9.2% 유지' },
        { id: 'k3', strategy: 's1', name: '국가 R&D 과제 수', unit: '건', target: 95, current: 96, owner: '산학기획팀', due: '2026-12', note: '신규 수주 22건 포함 · 목표 1건 초과 달성' },
        { id: 'k4', strategy: 's2', name: '가족회사 수', unit: '개사', target: 500, current: 492, owner: '산학기획팀', due: '2026-12', note: '연간 신규 45개사 협약' },
        { id: 'k5', strategy: 's2', name: '산학공동연구 과제', unit: '건', target: 90, current: 85, owner: '산학기획팀', due: '2026-12', note: '기업 위탁·공동기술개발' },
        { id: 'k6', strategy: 's2', name: '현장실습 참여기업', unit: '개사', target: 120, current: 96, owner: '현장실습지원센터', due: '2026-12', note: '하계·동계 실습 기업' },
        { id: 'k7', strategy: 's3', name: '기술이전 건수', unit: '건', target: 30, current: 27, owner: '기술사업화팀', due: '2026-12', note: '계약 체결 기준' },
        { id: 'k8', strategy: 's3', name: '기술이전 수입료', unit: '억원', target: 6.0, current: 5.2, owner: '기술사업화팀', due: '2026-12', note: '경상기술료 포함' },
        { id: 'k9', strategy: 's3', name: '창업보육 입주기업', unit: '개사', target: 16, current: 13, owner: '창업보육센터', due: '2026-12', note: '입주율 81%' },
        { id: 'k10', strategy: 's4', name: 'AI 업무 자동화 과제', unit: '건', target: 12, current: 9, owner: '산학기획팀', due: '2026-12', note: '워크스페이스·자동화 9건 가동' },
        { id: 'k11', strategy: 's4', name: '전담인력 수', unit: '명', target: 24, current: 22, owner: '운영지원팀', due: '2026-12', note: '정원 24명 중 22명 재직' },
        { id: 'k12', strategy: 's4', name: '워크스페이스 월 이용', unit: '건', target: 400, current: 310, owner: '산학기획팀', due: '2026-12', note: '월평균 접속·신청 건수' }
      ]
    }
  }
};
