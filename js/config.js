/* =========================================================
   산학협력단 WORKSPACE — 기본 설정 파일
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
  title: '산학협력단 WORKSPACE',
  nameEn: 'DEU IACF WORKSPACE',
  subtitle: '업무 자동화와 공간 예약을 한곳에서',
  tel: '051-890-2401',
  address: '부산광역시 부산진구 엄광로 176 · 산학협력단 산학기획팀',

  /* ---------- 2) 구글 로그인 ----------
     Google Cloud에서 만든 OAuth 클라이언트 ID(웹 애플리케이션)를 넣습니다.
     비워 두면 구글 로그인 버튼은 안내 문구로 바뀌고,
     '체험용 전환'(관리자 / 일반 교직원)으로 화면을 확인할 수 있습니다. */
  GOOGLE_CLIENT_ID: '34673724642-t36ol8levctua54f1eb9e0vlfc3e5sco.apps.googleusercontent.com',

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

    /* ---------- 오늘의 식사 : 맛집 목록은 DOCS.mealsPlaces 로 옮겼습니다 ----------
       (2026-12-07 개편 — 예전 '오늘 점심' 목록은 아래 DOCS.mealsPlaces 가 대신합니다.
        목록을 고치거나 추가하려면 화면의 [앱스 → 오늘의 식사 → ➕ 추가·관리]를 쓰세요.) */
    restaurants: [],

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
       구글 시트의 '앱_설정'(survey_data_v3 · finance_data_v2 · kpi_data)에 기록되고
       그 값이 이 파일보다 우선합니다.
     · 실태조사·재무회계 수치는 동의대 예결산공고와 대학알리미 공시에서
       확인된 실제 값입니다(2026-12-07 기준). 지어낸 값이 없습니다.
     · 구조를 크게 바꿀 때는 각 자료의 schema 값을 올리고
       js/hub-docs.js 의 SCHEMA·CLOUD_APP 도 함께 올려야 옛 자료와 섞이지 않습니다.
     ========================================================= */
  DOCS: {

    /* ---------- 1) 산학협력실태조사 (실제 공시 수치) ---------- */
    survey: {
      schema: 3,
      source: '동의대 예결산공고(2023~2026) · 대학알리미 공시(2023~2025) · UIONE 산학협력통계 · 사업자·4대보험 공개데이터',
      years: [2023, 2024, 2025, 2026],
      yearLabels: ['2023', '2024', '2025', '2026'],
      note: '2026회계연도는 2027.2.28에 끝나므로 실적이 확정되지 않았습니다. 2026 열의 연구수익·간접비수익은 본예산, 전담인력은 2026.9 기준값입니다. 가족회사 2025년 67개사는 전년(962) 대비 급감해 내부 가족회사 관리대장 확인이 필요합니다.',
      items: [
        { id: 'research', name: '연구수익 (연구비 수주)', unit: '억원', group: '연구비', kpi: true, budget: [2026], values: [165.6, 147.5, 143.7, 173.6], note: '산학협력 연구수익 + 지원금 연구수익 (2026은 본예산)' },
        { id: 'indirect', name: '간접비 수익', unit: '억원', group: '연구비', kpi: true, budget: [2026], values: [28.4, 27.0, 27.7, 29.3], note: '연구비 간접비수익 (2026은 본예산)' },
        { id: 'edu', name: '교육운영수익 (지원금·RISE)', unit: '억원', group: '지원금', values: [null, null, 110.4, null], note: '2025 결산 지원금 교육운영 11,015 + 산학협력 교육운영 28 = 11,043백만원 · RISE 1차년도 70.7 + 부산시 RISE 5.3 + 부트캠프 14.1' },
        { id: 'patent', name: '지식재산 출원', unit: '건', group: '기술사업화', kpi: true, values: [179, 168, 162, null], note: '대학알리미 12-파 · 국내출원+해외출원 (2023 173+6, 2024 161+7, 2025 160+2)' },
        { id: 'patentReg', name: '지식재산 등록', unit: '건', group: '기술사업화', values: [166, 119, 166, null], note: '대학알리미 12-파 · 국내등록+해외등록 (2023 164+2, 2024 119+0, 2025 165+1)' },
        { id: 'techCount', name: '기술이전 건수', unit: '건', group: '기술사업화', kpi: true, values: [61, 44, 57, null], note: '대학알리미 12-타 · 계약 체결 기준' },
        { id: 'techFee', name: '기술이전 수입료', unit: '백만원', group: '기술사업화', kpi: true, values: [666, 729, 709, null], note: '대학알리미 12-타(역년) · 2023 6억 6,580만원 · 결산 기술이전수익은 2025회계연도 763백만원, 2026 본예산 850백만원' },
        { id: 'incub', name: '창업보육 입주기업', unit: '개사', group: '창업보육', kpi: true, values: [null, null, 19, null], note: '보육실 28실 · 입주율 84.8% (기준일 미기재)' },
        { id: 'staff', name: '전담인력', unit: '명', group: '인력·조직', kpi: true, values: [null, null, null, 48], note: '2026.9 고용·산재 상시근로자 기준 · 국민연금 가입 기준은 38명' },
        { id: 'family', name: '가족회사 수', unit: '개사', group: '산학협력', values: [1009, 962, 67, null], note: 'UIONE 산학협력통계(main=03&sub=5) 기준 · 2025년 67개사는 전년 대비 급감 사유 내부 확인 권장' },
        { id: 'joint', name: '산업체(민간) 재원 과제수', unit: '건', group: '산학협력', values: [60, 52, 34, null], note: '대학알리미 12-가 · 산학공동연구 단독 항목이 없어 민간(산업체) 재원 연구 과제 수로 대체 (민간 연구비 29.6→19.9→15.3억원)' },
        { id: 'startup', name: '창업기업 수', unit: '개사', group: '창업보육', values: [13, 11, 11, null], note: '대학알리미 12-하 · 교원 창업기업 + 학생 창업기업 (2023 4+9, 2024 3+8, 2025 1+10)' },
        { id: 'field', name: '현장실습 참여 학생', unit: '명', group: '인력·조직', values: [230, 159, 119, null], note: '대학알리미 12-카-1 · 4·8·12주 이수학생 단순합 (12주 이상 125→77→54명)' }
      ]
    },

    /* ---------- 2) 재무회계표 (백만원 · 실제 결산공고) ---------- */
    finance: {
      schema: 2,
      fy: 2025,
      fyLabel: '2025회계연도 결산',
      period: '2025.3.1~2026.2.28',
      budgetYear: 2026,
      budgetLabel: '2026회계연도 본예산',
      unit: '백만원',
      basis: '산학협력단 회계처리규칙 · 동의대학교 산학협력단 결산공고',
      source: '공식 결산 공고 기준 (2025회계연도 결산 2025.3.1~2026.2.28 · 2026회계연도 본예산, 동의대 예결산공고)',
      notes: [
        '금액 단위는 백만원이며, 반올림 때문에 계정 합과 공시 합계가 1백만원 안쪽으로 다를 수 있습니다.',
        '2026회계연도는 2027.2.28에 끝나므로 2026 열은 실적이 아니라 본예산(현금예산서)입니다. 현금유출 총계(투자활동 포함)는 36,555백만원, 수입−유출 현금증감은 +307백만원으로 결산의 당기운영차익과는 다른 지표입니다.',
        '2025회계연도에 고유목적사업준비금 900백만원을 적립했고 전기 623백만원은 환입했습니다.'
      ],
      totals: {
        revenue: 34339,
        revenueBudget: 36862,
        expense: 31154,
        expenseBudget: 33638,
        expenseCashOut: 36555,
        operating: 3184,
        researchRevenue: 14374,
        indirectRevenue: 2773,
        assets: 23743,
        liabilities: 3933,
        equity: 19809
      },
      trend: [
        { year: 2023, label: '2023', revenue: 28468, expense: 27579, operating: 889 },
        { year: 2024, label: '2024', revenue: 30114, expense: 27463, operating: 2651 },
        { year: 2025, label: '2025 결산', revenue: 34339, expense: 31154, operating: 3184 },
        { year: 2026, label: '2026 예산', revenue: 36862, expense: 33638, operating: null }
      ],
      memo: [
        { label: '인건비 + 학생인건비', amount: 10958, note: '산학협력·지원금·교육운영·간접비 인력 포함' },
        { label: '연구 직접비', amount: 6716, note: '연구활동비·재료비·수당·위탁·시설장비' },
        { label: '기타 산학협력비', amount: 1870, note: '산학협력비 6,116 중' }
      ],
      balance: [
        { group: '자산', label: '유동자산', values: [11841, 14796, 15636], note: '현금및현금성자산 7,576 · 단기금융상품 6,952 · 미수금 242 · 미수수익 134 · 선급금 712 등' },
        { group: '자산', label: '비유동자산', values: [7883, 7565, 8107], note: '' },
        { group: '자산', label: '자산총계', values: [19724, 22361, 23743], total: true, note: '' },
        { group: '부채', label: '유동부채', values: [4025, 5113, 3933], note: '선수수익 3,718 · 미지급금 110 등' },
        { group: '부채', label: '비유동부채', values: [1725, 623, 0], note: '2026.2.28 현재 없음' },
        { group: '부채', label: '부채총계', values: [5750, 5736, 3933], total: true, note: '' },
        { group: '기본금', label: '기본금총계', values: [13974, 16625, 19809], total: true, note: '출연 0 + 적립 900 + 운영차익 18,909' }
      ],
      accounts: [
        /* ------- 수익 ------- */
        { id: 'rv1', code: 'Ⅰ-1', name: '산학협력 연구수익', type: '수익', group: '산학협력수익', kind: 'item', amount: 3835, budget: 5390, p2023: 4030, p2024: 4209, note: '교내·기업 위탁연구' },
        { id: 'rv2', code: 'Ⅰ-2', name: '산학협력 교육운영수익', type: '수익', group: '산학협력수익', kind: 'item', amount: 27.9, budget: 54.3, p2023: 49.3, p2024: 11.2, note: '' },
        { id: 'rv3', code: 'Ⅰ-3', name: '기술이전수익', type: '수익', group: '산학협력수익', kind: 'item', amount: 763, budget: 850, p2023: 734, p2024: 884, note: '지식재산권 719 + 노하우 44' },
        { id: 'rv4', code: 'Ⅰ-4', name: '설비자산사용료수익', type: '수익', group: '산학협력수익', kind: 'item', amount: 5.8, budget: 10, p2023: 1.2, p2024: 6.5, note: '' },
        { id: 'rv5', code: 'Ⅰ-5', name: '기타 산학협력수익', type: '수익', group: '산학협력수익', kind: 'item', amount: 3107, budget: 2883, p2023: 1141, p2024: 2435, note: '' },
        { id: 'rv6', code: 'Ⅰ', name: '산학협력수익 소계', type: '수익', group: '산학협력수익', kind: 'subtotal', amount: 7738, budget: 9187, p2023: 5955, p2024: 7545, note: '' },
        { id: 'rv7', code: 'Ⅱ-1', name: '지원금 연구수익', type: '수익', group: '지원금수익', kind: 'item', amount: 10540, budget: 11968, p2023: 12530, p2024: 10541, note: '정부 10,528 + 산업체 12' },
        { id: 'rv8', code: 'Ⅱ-2', name: '지원금 교육운영수익', type: '수익', group: '지원금수익', kind: 'item', amount: 11015, budget: 10983, p2023: 4985, p2024: 6605, note: 'RISE 1차년도 70.7억 포함' },
        { id: 'rv9', code: 'Ⅱ-3', name: '기타 지원금수익', type: '수익', group: '지원금수익', kind: 'item', amount: 1421, budget: 1473, p2023: 1482, p2024: 1399, note: '' },
        { id: 'rv10', code: 'Ⅱ', name: '지원금수익 소계', type: '수익', group: '지원금수익', kind: 'subtotal', amount: 22976, budget: 24425, p2023: 18997, p2024: 18545, note: '' },
        { id: 'rv11', code: 'Ⅲ', name: '간접비수익', type: '수익', group: '간접비수익', kind: 'item', amount: 2773, budget: 2930, p2023: 2836, p2024: 2701, note: '연구비 간접비' },
        { id: 'rv12', code: 'Ⅳ', name: '전입 및 기부금수익', type: '수익', group: '전입·기부금', kind: 'item', amount: 0, budget: 0, p2023: 0, p2024: 0, note: '2026 본예산 6천원' },
        { id: 'rv13', code: 'Ⅴ', name: '운영외수익', type: '수익', group: '운영외', kind: 'item', amount: 851, budget: 320, p2023: 679, p2024: 1322, note: '이자수익 등' },
        { id: 'rv14', code: '합계', name: '운영수익 총계', type: '수익', group: '총계', kind: 'total', amount: 34339, budget: 36862, p2023: 28468, p2024: 30114, note: '' },
        /* ------- 비용 ------- */
        { id: 'ex1', code: 'Ⅰ', name: '산학협력비', type: '비용', group: '산학협력비', kind: 'item', amount: 6116, budget: 7299, p2023: null, p2024: null, note: '기타 산학협력비 1,870 포함' },
        { id: 'ex2', code: 'Ⅱ-1', name: '지원금 연구비', type: '비용', group: '지원금사업비', kind: 'item', amount: 9806, budget: null, p2023: null, p2024: null, note: '지원금사업비 중 연구비' },
        { id: 'ex3', code: 'Ⅱ-2', name: '지원금 교육운영비', type: '비용', group: '지원금사업비', kind: 'item', amount: 9168, budget: null, p2023: null, p2024: null, note: 'RISE·부트캠프 사업비' },
        { id: 'ex4', code: 'Ⅱ-3', name: '지원금 기타사업비', type: '비용', group: '지원금사업비', kind: 'item', amount: 1423, budget: null, p2023: null, p2024: null, note: '' },
        { id: 'ex5', code: 'Ⅱ', name: '지원금사업비 소계', type: '비용', group: '지원금사업비', kind: 'subtotal', amount: 20397, budget: 23333, p2023: null, p2024: null, note: '' },
        { id: 'ex6', code: 'Ⅲ', name: '간접비사업비', type: '비용', group: '간접비사업비', kind: 'item', amount: 1578, budget: 1886, p2023: null, p2024: null, note: '' },
        { id: 'ex7', code: 'Ⅳ', name: '일반관리비', type: '비용', group: '일반관리비', kind: 'item', amount: 2857, budget: 805, p2023: null, p2024: null, note: '2026 본예산은 805백만원' },
        { id: 'ex8', code: 'Ⅴ', name: '운영외비용', type: '비용', group: '운영외', kind: 'item', amount: 6.9, budget: 45, p2023: null, p2024: null, note: '' },
        { id: 'ex9', code: 'Ⅵ', name: '학교회계전출금', type: '비용', group: '전출금', kind: 'item', amount: 200, budget: 270, p2023: null, p2024: null, note: '국가R&D 간접비 전출' },
        { id: 'ex10', code: '합계', name: '운영비용 합계', type: '비용', group: '총계', kind: 'total', amount: 31154, budget: 33638, p2023: null, p2024: null, note: '' },
        /* ------- 자산·부채·기본금 ------- */
        { id: 'as1', code: '1', name: '유동자산', type: '자산', group: '자산', kind: 'item', amount: 15636, budget: null, p2023: 11841, p2024: 14796, note: '현금 7,576 · 단기금융상품 6,952 · 선급금 712 등' },
        { id: 'as2', code: '2', name: '비유동자산', type: '자산', group: '자산', kind: 'item', amount: 8107, budget: null, p2023: 7883, p2024: 7565, note: '' },
        { id: 'as3', code: '계', name: '자산총계', type: '자산', group: '자산', kind: 'total', amount: 23743, budget: null, p2023: 19724, p2024: 22361, note: '' },
        { id: 'li1', code: '1', name: '유동부채', type: '부채', group: '부채', kind: 'item', amount: 3933, budget: null, p2023: 4025, p2024: 5113, note: '선수수익 3,718 · 미지급금 110 등' },
        { id: 'li2', code: '2', name: '비유동부채', type: '부채', group: '부채', kind: 'item', amount: 0, budget: null, p2023: 1725, p2024: 623, note: '2026.2.28 현재 없음' },
        { id: 'li3', code: '계', name: '부채총계', type: '부채', group: '부채', kind: 'total', amount: 3933, budget: null, p2023: 5750, p2024: 5736, note: '' },
        { id: 'eq1', code: '계', name: '기본금총계', type: '기본금', group: '기본금', kind: 'total', amount: 19809, budget: null, p2023: 13974, p2024: 16625, note: '출연 0 + 적립 900 + 운영차익 18,909' }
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
    },

    /* =========================================================
       4) 오늘의 식사 — 동의대 주변 맛집 · 식사 기록
       ---------------------------------------------------------
       · 구글맵·카카오맵 표시, 동의대 '후원의 집' 명단(2025.3.1),
         업체 공개 메뉴판에서 확인된 값만 적었습니다.
       · 확인하지 못한 항목은 지어내지 않고 '미확인'으로 두었습니다.
       · 배달/예약/룸 표시는 2026-12-07 조사 시점의 지도·업체 표시이며
         바뀔 수 있으니 방문 전 전화 확인을 권합니다.
       · 저장 위치: 구글 시트 '앱_설정' 의 meals_places_v1 / meals_logs_v1
       ========================================================= */
    mealsPlaces: {
      schema: 2,
      surveyedAt: '2026-12-07',
      places: [
        /* ---------------- 한식 ---------------- */
        { id: 'mp01', name: '가야정', category: '한식', area: '가야공원 입구', walk: '도보 12분', menu: '한정식·제육·갈비', price: '2만원 이상', delivery: '미확인', reservation: '가능', room: '단체석', phone: '051-892-3311', address: '부산진구 엄광로 134번길 35 (가야동)', hours: '10:30~21:00', memo: '동의대 후원의 집(2025.3.1 명단) · 단체 식사', sponsor: true },
        { id: 'mp02', name: '금천곰탕', category: '한식', area: '가야동', walk: '도보 10분', menu: '곰탕·수육', price: '1만~2만원', delivery: '미확인', reservation: '가능', room: '미확인', phone: '051-895-0245', address: '부산진구 가야대로 572번길 24 (가야동)', hours: '09:00~21:00', memo: '동의대 후원의 집', sponsor: true },
        { id: 'mp03', name: '냉수탕가든', category: '한식', area: '가야공원로', walk: '차 3분', menu: '오리불고기 45,000원·오리백숙 50,000원', price: '2만원 이상', delivery: '미확인', reservation: '가능', room: '단체석', phone: '051-897-5252', address: '부산진구 가야공원로 107 (가야동)', hours: '11:00~21:30 (일 21:00)', memo: '후원의 집 · 주차·포장 가능 · 단체 회식용', sponsor: true },
        { id: 'mp04', name: '가야포차선지국밥', category: '한식', area: '가야공원로', walk: '도보 9분', menu: '선지국밥 8,000원·수구레국밥 9,000원', price: '1만원 이하', delivery: '미확인', reservation: '가능', room: '미확인', phone: '051-894-6921', address: '부산진구 가야공원로 58 (가야동)', hours: '24시간', memo: '착한가격업소 · 포장 가능 · 동의대역 680m', sponsor: false },
        { id: 'mp05', name: '가야원조국밥', category: '한식', area: '가야동', walk: '도보 8분', menu: '돼지국밥·순대국밥', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-892-2772', address: '부산진구 엄광로 136-1', hours: '10:00~22:00 (일 08:00~)', memo: '', sponsor: false },
        { id: 'mp06', name: '영진돼지국밥', category: '한식', area: '가야공원로', walk: '도보 10분', menu: '돼지국밥·수육', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-897-2487', address: '부산진구 가야공원로 67', hours: '09:00~21:00', memo: '구글 평점 4.4', sponsor: false },
        { id: 'mp07', name: '장터돼지국밥', category: '한식', area: '동의대역', walk: '도보 5분', menu: '돼지국밥·수육', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '', address: '상세 주소 미확인 (동의대역 352m)', hours: '06:00~21:00', memo: '오래된 동네 국밥집', sponsor: false },
        { id: 'mp08', name: '유영곤드레식당', category: '한식', area: '가야공원 입구', walk: '도보 12분', menu: '곤드레나물밥 10,000원·닭도리탕 18,000원', price: '1만~2만원', delivery: '미확인', reservation: '가능', room: '미확인', phone: '051-891-2346', address: '부산진구 엄광로 134번길 6 (가야동)', hours: '10:00~21:00 (금 15:00까지)', memo: '후원의 집 · 무료 주차 · 전화 예약 가능', sponsor: true },
        { id: 'mp09', name: '손영숙아구찜복집', category: '한식', area: '가야공원로', walk: '도보 9분', menu: '아구찜·복지리·아구탕', price: '2만원 이상', delivery: '미확인', reservation: '가능', room: '미확인', phone: '051-891-2929', address: '부산진구 가야공원로 53-1 (가야동)', hours: '11:00~22:00', memo: '동의대 후원의 집', sponsor: true },
        { id: 'mp10', name: '만우고깃집', category: '한식', area: '가야공원로', walk: '도보 12분', menu: '소·돼지고기 구이', price: '2만원 이상', delivery: '미확인', reservation: '가능', room: '미확인', phone: '051-896-4497', address: '부산진구 가야공원로 48-3 (가야동)', hours: '미확인', memo: '동의대 후원의 집 · 회식용 고깃집', sponsor: true },
        { id: 'mp11', name: '원조가야밀면', category: '한식', area: '가야동', walk: '도보 10분', menu: '물밀면·비빔밀면·만두', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '0507-1344-9288', address: '부산진구 가야대로 572번길 105', hours: '11:00~19:50', memo: '동의대 앞 대표 밀면집', sponsor: false },
        { id: 'mp12', name: '가야골추어탕', category: '한식', area: '가야공원로', walk: '도보 9분', menu: '추어탕 13,000원 (고등어구이 포함)', price: '1만~2만원', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-892-1333', address: '부산진구 가야공원로 55-1', hours: '11:00~15:00 (라스트오더 14:30)', memo: '점심에만 영업', sponsor: false },
        /* ---------------- 중식 ---------------- */
        { id: 'mp13', name: '수라반점 가야점', category: '중식', area: '개금백병원 인근', walk: '도보 9분', menu: '짜장면 7,000원·수라짬뽕 9,000원·찹쌀탕수육 14,000원', price: '1만~2만원', delivery: '가능', reservation: '가능', room: '단체석', phone: '051-892-5854', address: '부산진구 엄광로 143 (가야동)', hours: '11:00~21:00 (월 휴무)', memo: '쿠팡이츠 배달 · 포장·예약·단체주문 표시 · 15,000원 이상 주차 1시간', sponsor: false },
        { id: 'mp14', name: '만리장성', category: '중식', area: '개금동', walk: '차 3분', menu: '탕수육·쟁반짜장·세트', price: '1만~2만원', delivery: '미확인', reservation: '가능', room: '미확인', phone: '051-897-4411', address: '부산진구 가야대로 482번길 106 (개금동)', hours: '미확인', memo: '동의대 후원의 집 · 세트 메뉴로 단체 주문 편함', sponsor: true },
        { id: 'mp15', name: '가야반점', category: '중식', area: '동의대역', walk: '도보 5분', menu: '짜장·짬뽕', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-891-3121', address: '상세 주소 미확인 (동의대역 345m)', hours: '11:00~20:00', memo: '1988년부터', sponsor: false },
        { id: 'mp16', name: '중화요리 가미', category: '중식', area: '가야동', walk: '도보 6분', menu: '짜장·짬뽕·탕수육', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-892-0092', address: '부산진구 가야대로 482번길 9-3', hours: '11:00~21:00', memo: '구글 평점 4.2', sponsor: false },
        { id: 'mp17', name: '마라홀릭 마라탕 가야점', category: '중식', area: '동의대역', walk: '도보 5분', menu: '마라탕 8,000원부터·꿔바로우 10,000원', price: '1만~2만원', delivery: '가능', reservation: '미확인', room: '단체석', phone: '051-893-7942', address: '부산진구 가야대로 572번길 36', hours: '11:00~22:00', memo: '배달·포장 · 단체 이용 가능 · 셀프바', sponsor: false },
        { id: 'mp18', name: '가야성', category: '중식', area: '가야동', walk: '도보 10분', menu: '짜장면 7,000원·짬뽕', price: '1만원 이하', delivery: '가능', reservation: '미확인', room: '미확인', phone: '051-892-4545', address: '부산진구 가야대로 668번가길 4', hours: '10:00~20:00', memo: '배달 주문 가능', sponsor: false },
        /* ---------------- 일식 ---------------- */
        { id: 'mp19', name: '부산초밥', category: '일식', area: '서면', walk: '차 10분', menu: '초밥·사시미', price: '2만원 이상', delivery: '미확인', reservation: '가능', room: '미확인', phone: '051-819-1688', address: '부산진구 부전로 66번길 16 (서면)', hours: '11:30~22:00', memo: '동의대 후원의 집 · 서면', sponsor: true },
        { id: 'mp20', name: '남보현국수 가야', category: '일식', area: '가야대로', walk: '도보 8분', menu: '우동·국수', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '', address: '부산진구 가야대로 613 유림아파트 상가 201호', hours: '11:00~20:00', memo: '구글 평점 4.8', sponsor: false },
        { id: 'mp21', name: '바로바로도매횟집', category: '일식', area: '가야공원로', walk: '도보 10분', menu: '모듬회 25,000~35,000원·생우럭매운탕 18,000원', price: '2만원 이상', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-892-5788', address: '부산진구 가야공원로38번길 5', hours: '15:00~24:00 (일 휴무)', memo: '1층 테이블·2층 좌식 · 저녁 웨이팅', sponsor: false },
        /* ---------------- 양식 ---------------- */
        { id: 'mp22', name: '서면수제왕돈까스', category: '양식', area: '가야동', walk: '도보 8분', menu: '수제왕돈까스', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-894-1133', address: '부산진구 가야동 460-25', hours: '11:30~21:00', memo: '가성비 돈까스', sponsor: false },
        { id: 'mp23', name: '가야수제돈까스', category: '양식', area: '동의대역', walk: '도보 4분', menu: '수제왕돈까스 9,500원', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-895-5783', address: '부산진구 대학로36번길 7 (가야동)', hours: '11:00~20:00', memo: '착한가격업소 · 1990년 개업', sponsor: false },
        { id: 'mp24', name: '이가월남쌀국수', category: '양식', area: '동의대역', walk: '도보 5분', menu: '쌀국수 5,000원~·짜조', price: '1만원 이하', delivery: '가능', reservation: '가능', room: '없음', phone: '051-231-7970', address: '부산진구 가야대로 556번길 5', hours: '11:00~21:00 (일 11:30~15:00)', memo: '배달 주문 가능 · 예약 가능(AutoReserve)', sponsor: false },
        { id: 'mp25', name: '돈갓 가야점', category: '양식', area: '가야동', walk: '도보 8분', menu: '돈까스·덮밥', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-898-2679', address: '부산진구 가야동 167-6', hours: '미확인', memo: '', sponsor: false },
        /* ---------------- 분식 ---------------- */
        { id: 'mp26', name: '고미맛집', category: '분식', area: '가야동', walk: '도보 7분', menu: '김밥·라면·떡볶이', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-891-4998', address: '부산진구 냉정로253번길 15 (가야동)', hours: '09:00~19:00', memo: '1997년 개업 · 동의대 앞 분식', sponsor: false },
        { id: 'mp27', name: '울타리없는만두', category: '분식', area: '가야동', walk: '도보 9분', menu: '만두·칼국수', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-897-9576', address: '부산진구 가야3동 271-55', hours: '10:00~19:00', memo: '', sponsor: false },
        { id: 'mp28', name: '봉구스밥버거 동의대점', category: '분식', area: '동의대 정문', walk: '도보 3분', menu: '밥버거 3,000~5,000원', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '없음', phone: '051-898-5094', address: '부산진구 엄광로 176-5', hours: '09:30~20:00 (토·일 10:30~)', memo: '빠른 한 끼', sponsor: false },
        /* ---------------- 기타 · 카페 ---------------- */
        { id: 'mp29', name: '지지고 부산동의대점', category: '기타', area: '동의대 캠퍼스', walk: '도보 3분', menu: '나이스라이스·덮밥 5,000원', price: '1만원 이하', delivery: '미확인', reservation: '가능', room: '단체석', phone: '051-892-1017', address: '엄광로 176 동의대 8번건물 수덕전 2층', hours: '11:00~18:30', memo: '교내 식당 · 단체테이블', sponsor: false },
        { id: 'mp30', name: '꼬꼬아찌숯불치킨 가야동의대점', category: '기타', area: '가야대로572번길', walk: '도보 7분', menu: '숯불양념구이 18,000원·세트 33,000원', price: '1만~2만원', delivery: '가능', reservation: '미확인', room: '미확인', phone: '051-891-7292', address: '부산진구 가야대로572번길 105', hours: '11:00~01:00', memo: '포장·배달 · 연중무휴', sponsor: false },
        { id: 'mp31', name: '또레세치킨 꾸븐두마리본점', category: '기타', area: '가야대로552번길', walk: '도보 6분', menu: '참숯양념구이 18,000원', price: '1만~2만원', delivery: '가능', reservation: '미확인', room: '미확인', phone: '051-891-7977', address: '부산진구 가야대로552번길 137 2층', hours: '17:00~02:00', memo: '동의대 학생 단골 치킨집 · 배달', sponsor: false },
        { id: 'mp32', name: '순살의달인', category: '기타', area: '대학로', walk: '도보 6분', menu: '순살후라이드 7,000원·순살양념 8,000원', price: '1만원 이하', delivery: '가능', reservation: '미확인', room: '미확인', phone: '', address: '부산진구 대학로 32-1 1층', hours: '15:30~ (마감 미확인)', memo: '테이크아웃·배달 가능', sponsor: false },
        { id: 'mp33', name: '푸라닭 부산가야점', category: '기타', area: '가야대로', walk: '도보 9분', menu: '고추마요 23,900원·홍고추마요 24,900원', price: '2만원 이상', delivery: '가능', reservation: '미확인', room: '미확인', phone: '051-891-9206', address: '부산진구 가야대로 613', hours: '11:00~24:00 (금·토 01:00)', memo: '배달 전문 치킨', sponsor: false },
        { id: 'mp34', name: '투썸플레이스 동의대역점', category: '기타', area: '동의대역', walk: '도보 2분', menu: '커피·디저트', price: '1만원 이하', delivery: '미확인', reservation: '미확인', room: '미확인', phone: '051-893-2333', address: '부산진구 가야대로 538 가야롯데캐슬골드아너 2동 105호', hours: '08:00~22:00', memo: '카페 · 미팅용', sponsor: false }
      ]
    },

    /* 식사·주문 기록 (처음에는 비어 있습니다) */
    mealsLogs: { schema: 1, logs: [] }
  }
};
