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

  /* ---------- 6-1) 공모 목록 갱신 기준 ----------
     '연구과제 도우미 > 공모 목록' 맨 위에 표시됩니다. 공고 자료를 새로 받아
     SEED.projects 를 교체할 때 이 값과 SEED_VERSION.projects 를 함께 올려 주세요. */
  PROJECT_INFO: {
    updated: '2026-12-31 06:40',
    label: '2026-12-31 모닝 스캔 기준',
    source: '아침 스캔 확인분 — 교육부·과기정통부·산업통상부·중소벤처기업부·보건복지부·농림축산식품부·해양수산부·기후에너지환경부·식약처·NRF·국가신약개발사업단·IRIS·기업마당·KOTRA·창업진흥원·한국로봇산업진흥원·부산광역시·부산TP 공고',
    note: '확인된 원문만 담았습니다. 신청기간·지원규모가 확인되지 않은 건은 그대로 표기했습니다.'
  },

  /* ---------- 6-2) 처음 자료(SEED) 버전 ----------
     값을 올리면 그 자료는 새 시드로 다시 깔립니다. 관리자가 직접 등록·수정한
     항목(updatedAt 이 있는 자료)은 지우지 않고 그대로 남깁니다. */
  SEED_VERSION: { projects: 24 },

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

    /* ---------- 연구과제 도우미 : 공모 목록 ----------
       2026-12-31 아침 스캔(handoffs/☀️-12월-31일-아침-스캔/briefing-data.md §5)에서 확인된
       실제 공고만 넣었습니다. 링크는 모두 스캔에서 확인한 공식 원문입니다.
       · D-day는 오늘 날짜로 자동 계산됩니다. · 신청기간·규모가 '확인 필요'인 건은 그대로 표기했습니다. */
    projects: [
      /* ── 12월 중순 ~ 말 마감 ── */
      {
        id: 'pr-1231-incheon-physical-ai',
        title: '[인천] 2026년 피지컬 AI 모사·가상환경 실증 지원사업',
        agency: '인천광역시 · 인천테크노파크',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128438',
        note: '접수 12-16 ~ 12-31. 피지컬 AI 실증 참여기업 모집 — 동의대 피지컬 AI 과제와 같은 계열 사업.'
      },
      {
        id: 'pr-1231-energy-voucher',
        title: '부산 소상공인 에너지바우처 지원 (20만 원)',
        agency: '부산광역시',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '20만 원 (동백전 지급)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128377',
        note: '신청기간 12-31까지 연장(12-14 공고). 연매출 0원 초과 3억 원 이하·2026-08-31 이전 개업·부산 사업장 소상공인. 동백전 앱 접수, 시청 1층 민원센터 12-31까지 운영(이후 전화민원센터 1551-5301). 사용기한 2027-06-30, 사용처에 수도·택시·전기차충전 포함. ※ 12-14까지 ‘12-15 18:00 마감’으로 안내된 건이 연장된 것입니다.'
      },
      {
        id: 'pr-1231-btp-rnd-equipment',
        title: '[부산TP] 2026 부산 연구개발장비 공동활용 지원 (2차·수정공고)',
        agency: '부산테크노파크',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '확인 필요',
        link: 'https://www.btp.or.kr/kor/CMS/Board/Board.do?mCode=MN013',
        note: '접수 ~ 12-31. 부산 소재 기업·기관의 연구개발장비 공동활용 지원 — 대학·연구자 장비 활용과 직결. 부산TP 공고 게시판에서 원문 확인.'
      },
      {
        id: 'pr-1231-btp-hvac-testbed',
        title: '[부산TP] 글로벌시장 대응 AI기반 공조부품 성능평가 인프라 고도화 2차 (기간 연장)',
        agency: '부산테크노파크',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '확인 필요',
        link: 'https://www.btp.or.kr/kor/CMS/Board/Board.do?mCode=MN013',
        note: '기간 연장 ~ 12-31. AI 기반 공조부품 성능평가 인프라 고도화 참여기업 모집. 부산TP 공고 게시판에서 원문 확인.'
      },
      {
        id: 'pr-1231-btp-techdoctor',
        title: '[부산TP] 2026 산업기술단지 거점기능강화 「기술닥터제」 수요기업 모집',
        agency: '부산테크노파크',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '확인 필요',
        link: 'https://www.btp.or.kr/kor/CMS/Board/Board.do?mCode=MN013',
        note: '접수 ~ 12-31. 부산 기업 대상 기술닥터(전문가 자문) 지원 수요기업 모집. 부산TP 공고 게시판에서 원문 확인.'
      },
      {
        id: 'pr-1231-service-bm',
        title: '2027년 서비스 BM(브랜드 마케팅) 해외진출 지원사업',
        agency: '산업통상부 · KOTRA',
        cat: '사업',
        type: '정부',
        deadline: '2026-12-31',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128368',
        note: '접수 12-14 ~ 12-31. 프랜차이즈·에듀테크·콘텐츠·헬스케어·ICT·기타 용역 서비스 분야 중소·중견기업. 무역투자24 접수.'
      },
      {
        id: 'pr-1231-busan-global',
        title: '[부산] 글로벌 교류·투자유치 지원사업 2026년 자율형 프로그램 참가기업 — 정정 공고',
        agency: '부산기술창업투자원',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '지원 200만~300만 원 (원문 표기 상이)',
        link: 'https://www.beaconoi.io/programs/%EC%88%98%EC%B6%9C-%EA%B8%80%EB%A1%9C%EB%B2%8C-%EA%B5%90%EB%A5%98-%ED%88%AC%EC%9E%90%EC%9C%A0%EC%B9%98-%EC%A7%80%EC%9B%90%EC%82%AC%EC%97%85-2026%EB%85%84-%EC%9E%90%EC%9C%A8%ED%98%95-%ED%94%84%EB%A1%9C%EA%B7%B8%EB%9E%A8-%EC%B0%B8%EA%B0%80-%EA%B8%B0%EC%97%85-%EB%AA%A8-d8ec096b',
        note: '상시모집 ~ 12-31(예산 소진 시). 부산 소재 업력 7년 이내(신산업 10년) 기술창업기업. 부산창업포털 접수, 매월 첫째 주 심사. 12-14 정정 공고 반영.'
      },
      {
        id: 'pr-1231-busan-manufacture',
        title: '[부산] 제조산업 산업전환을 통한 혁신성장 지원 사업 참여기업',
        agency: '부산경영자총협회',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '신규 채용 1인당 1,000만 원 · 기업별 최대 4,000만 원',
        link: 'https://www.beaconoi.io/programs/%EC%9D%B8%EB%A0%A5-%EB%B6%80%EC%82%B0-%EC%A0%9C%EC%A1%B0%EC%82%B0%EC%97%85-%EC%82%B0%EC%97%85%EC%A0%84%ED%99%98%EC%9D%84-%ED%86%B5%ED%95%9C-%ED%98%81%EC%8B%A0%EC%84%B1%EC%9E%A5-%EC%A7%80%EC%9B%90-%EC%82%AC%EC%97%85-%EC%B0%B8%EC%97%AC-%EA%B8%B0%EC%97%85-%EB%AA%A8-3c9cc9ce',
        note: '공고일 ~ 12-31(예산 소진 시). 부산 5인 이상 제조 중소·중견(기계·부품·철강·자동차). 산업전환 도입 후 신규 채용 시 지원, 월 1회 선정위원회. 접수 이메일 car@bsef.kr.'
      },
      {
        id: 'pr-1231-busan-ai-pc',
        title: '[부산] 부산AI실증지원센터 고성능 컴퓨터 이용 지원',
        agency: '부산정보산업진흥원',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '기업당 고성능 PC 1대 · 1Gbps 전용 회선',
        link: 'https://www.beaconoi.io/programs/r-d-2026%EB%85%84-%EB%B6%80%EC%82%B0ai%EC%8B%A4%EC%A6%9D%EC%A7%80%EC%9B%90%EC%84%BC%ED%84%B0-%EA%B3%A0%EC%84%B1%EB%8A%A5-%EC%BB%B4%ED%93%A8%ED%84%B0-%EC%9D%B4%EC%9A%A9-%EC%A7%80%EC%9B%90%EC%82%AC%EC%97%85-%EB%AA%A8%EC%A7%91-%EA%B3%B5%EA%B3%A0-4b182c64',
        note: '~12-31. 부산 소재 AI솔루션 기업·스타트업·AI개발자·대학원생 대상. 산학협력 과제용 AI 학습·실증 장비로 활용 가능 — 신청 자격·이용 기간은 공고문 확인.'
      },
      {
        id: 'pr-1231-kotra-interpets',
        title: '2027 일본 도쿄 반려동물용품 전시회(INTERPETS) 한국관',
        agency: '산업통상부 · KOTRA',
        cat: '사업',
        type: '정부',
        deadline: '2026-12-31',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128407',
        note: '접수 12-16 ~ 12-31. 중소기업 대상, 전시 2027-04-01~04.'
      },
      {
        id: 'pr-1231-btp-blockchain-pool',
        title: '[부산TP] 블록체인센터 전문가 POOL 모집 (2차 수정)',
        agency: '부산테크노파크 블록체인센터',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '확인 필요',
        link: 'https://www.suppofit.com/a/%EC%9E%AC-%EB%B6%80%EC%82%B0%ED%85%8C%ED%81%AC%EB%85%B8%ED%8C%8C%ED%81%AC-%EB%B8%94%EB%A1%9D%EC%B2%B4%EC%9D%B8%EC%84%BC%ED%84%B0-%EC%A0%84%EB%AC%B8%EA%B0%80-pool-%EB%AA%A8%EC%A7%91-%EA%B3%B5%EA%B3%A0-c552adeb-d71c-4b60-9927-7be0530fc080',
        note: '공고 ~ 12-31. 산업계·학계·연구계 전문가(학사 후 5년/석사 후 3년/박사). 등록 시 2027-12-31까지 활동.'
      },
      /* ── 2027년 1월 이후 마감 ── */
      {
        id: 'pr-1231-busan-remote-work',
        title: '[부산] 2027년 「부산 정주형 원격근무 프로젝트」 사업 수행기관 모집',
        agency: '부산광역시 경제일자리과',
        cat: '사업',
        type: '지자체',
        deadline: '2026-12-31',
        amount: '확인 필요',
        link: 'https://kaiba.kiam.kr/policy/20632',
        note: '부산광역시 고시공고 제2026-3632(12-17). 접수 12-22 ~ 12-31 18:00, 방문 또는 문서24 접수. 문의 051-888-4374.'
      },
      {
        id: 'pr-1231-rnd-integrated-plan',
        title: '2027년도 산업통상부-중소벤처기업부 연구개발사업 통합 시행계획 공고',
        agency: '산업통상부 · 중소벤처기업부 (KIAT·KEIT·TIPA)',
        cat: '과제',
        type: '정부',
        deadline: '2026-12-31',
        amount: '산업부 5조 9,000억 원(신규 1조 3,000억) · 중기부 2조 5,644억 원(신규 5,280억)',
        link: 'https://www.motir.go.kr/kor/article/ATCLc01b2801b/71492/view?mno=&pageIndex=1',
        note: '산업통상부 공고 제2026-754호(산업기술혁신사업)·중소벤처기업부 공고 제2026-681호, 12-23. SROME 접수 12-23 09:00 ~ 12-31 18:00 — 세부사업별 공고·일정은 별도(산업부 1월 선정공고·4월 협약, 중기부 12월 말부터 상반기 공고). 산업부 첨단·주력산업 2조 4,527억·제조 AI 전환(M.AX)·메가프로젝트 1조 6,866억·5극3특 2,967억·GX 2,551억·소부장 1조 6,171억.'
      },
      {
        id: 'pr-0103-gyeongnam-tokyo-food',
        title: '[경남] 2027년 일본 동경 국제식품박람회 참가 지원 사업 참가 업체 모집',
        agency: '경상남도 · 경남무역',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-03',
        amount: '부스 임차료(장치비 포함), 통역비 50%, 편도 항공료(1사 1인)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128457',
        note: '접수 12-21 ~ 2027-01-03. 도내 본사·공장이 있는 농수산 식품 분야 중소기업 — 경상남도 해외마케팅 사업지원시스템 온라인 접수. 문의 경상남도 국제통상과 055-211-3184·경남무역 기업지원팀 055-249-8022.'
      },
      {
        id: 'pr-0104-bgc-orange-planet',
        title: '[부산] 부산 글로벌게임센터(BGC) 오렌지플래닛 입주모집',
        agency: '부산정보산업진흥원',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-04',
        amount: '확인 필요',
        link: 'https://btis.bistep.re.kr/web/board/list.do?mId=35',
        note: '접수 12-11 ~ 2027-01-04. 게임·콘텐츠 창업기업 입주 모집 — 입주 요건·공간은 공고문 확인. 링크는 부산시 R&D 공고(BTIS) 게시판.'
      },
      {
        id: 'pr-0104-deu-ambulance-bid',
        title: '[동의대] 제2026-34호 [대학혁신지원사업/국고] 응급구조학과 구급차모형 외 2건 구입 입찰공고',
        agency: '동의대학교 구매팀',
        cat: '입찰',
        type: '교내',
        deadline: '2027-01-04',
        amount: '확인 필요',
        link: 'https://www.deu.ac.kr/www/deu-bids.do?mode=view&articleNo=514660',
        note: '12-21 공고, 입찰 마감 2027-01-04 10:00. 제한(총액)경쟁입찰, 2단계(규격·가격 동시)입찰. 나라장터·학교 홈페이지 공고.'
      },
      {
        id: 'pr-0104-deu-pc-bid',
        title: '[동의대] 제2026-35호 [조기취업형계약학과] 디지털융합학과 PC 외 7건 구입 입찰공고',
        agency: '동의대학교 구매팀',
        cat: '입찰',
        type: '교내',
        deadline: '2027-01-04',
        amount: '확인 필요',
        link: 'https://www.deu.ac.kr/www/deu-bids.do?mode=view&articleNo=514661',
        note: '12-21 공고, 입찰 마감 2027-01-04 10:00. 제한(총액)경쟁입찰, 2단계(규격·가격 동시)입찰. 나라장터·학교 홈페이지 공고.'
      },
      {
        id: 'pr-0104-nrf-nano-survey',
        title: '[NRF] 유망 나노기술 R&D 연구주제 수요조사',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-04',
        amount: '수요조사 (신규과제 선정과 별개)',
        link: 'https://plan.nrf.re.kr/site/kor/html/sub01/0102.html?mode=V&site_dvs_cd=kor&mng_no=11564',
        note: '기획마루 특정기술수요조사 제323호. 접수 2026-12-21 ~ 2027-01-04 18:00. 제6기 나노기술종합발전계획 유망 나노기술 13개(메타·맥신·TMD·그래핀·CNT·양자점·LNP 등) 기반 시작품 개발 연구주제 발굴 — 대학·공공연구기관·기업 연구자 제안, 신규과제 선정과는 별개 과정.'
      },
      {
        id: 'pr-0104-bukgu-youth-office',
        title: '[부산 북구] 청년 창업오피스 「청년아이디어 스퀘어(Idea Square)」 입주자 추가 모집',
        agency: '부산광역시 북구 청년미래과',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-04',
        amount: '사무실 월 임차료·커뮤니티 공간, 교육 및 전문가 멘토링 지원',
        link: 'https://kaiba.kiam.kr/policy/20859',
        note: '부산 북구 공고 제2026-1404호(12-22). 접수 12-22 ~ 2027-01-04. 대상: 만 18~39세 초기(창업 7년 이내) 또는 예비 청년창업자 2인(또는 2인 1팀) — 개인·팀 대상 공고. 문의 051-309-5175.'
      },
      {
        id: 'pr-0104-bistep-ocean-survey',
        title: '[부산] 2027년도 해양수산부 신규 연구개발사업(공모) 유치지원 수요조사 (BISTEP)',
        agency: '부산산업과학혁신원(BISTEP) — 부산과학기술고등교육진흥원',
        cat: '과제',
        type: '지자체',
        deadline: '2027-01-04',
        amount: '확인 필요 (유치지원 대상 선정)',
        link: 'https://kaiba.kiam.kr/policy/21040',
        note: 'BISTEP 공고 제2026-103호(12-23). 접수 12-23 ~ 2027-01-04, 이메일(psj@bistep.re.kr). 2027년도 해양수산연구개발사업 신규과제 37개 중 유치를 희망하는 과제를 부산 소재 산·학·연 연구기관(연구자)이 제안 — 부산 지역 산업·기술 발전에 기여 가능한 과제. 문의 051-795-5054·5055. 12-24 국립한국해양대 산학협력단 게시판에 같은 공고가 재게시됨(K-AIBA 21105, 기간·대상·담당 이메일 동일) — 별도 공고 아니라 이 건과 같은 수요조사입니다.'
      },
      {
        id: 'pr-0104-houston-otc',
        title: '2027년 미국 휴스턴 해양플랜트 판로확대 수출컨소시엄(OTC 2027) 한국관 참가기업 모집',
        agency: '중소벤처기업부 · 한국조선해양기자재공업협동조합',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-04',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128534',
        note: '기업마당 12-24 등록(수출). 접수 2026-12-23 ~ 2027-01-04. 기업마당 개별 상세 페이지 타임아웃으로 세부 내용은 원문 확인 필요(pblancId는 목록 순서 추정 매핑).'
      },
      {
        id: 'pr-0104-dmea-2027',
        title: '2027년 독일 디지털헬스케어 전시회(DMEA 2027) 수출컨소시엄 한국관 참가기업 모집 (연장)',
        agency: '중소벤처기업부 · 대구경북첨단의료산업진흥재단',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-04',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128530',
        note: '기업마당 12-24 등록(수출·연장). 접수 2026-12-10 ~ 2027-01-04(기간 연장). 기업마당 개별 상세 페이지 타임아웃으로 세부 내용은 원문 확인 필요(pblancId는 목록 순서 추정 매핑).'
      },
      {
        id: 'pr-0104-busan-travel-fund',
        title: '[부산] 부산여행업 활성화 인센티브 지원 사무 민간위탁 수탁기관 모집 재공고',
        agency: '부산광역시 (관광콘텐츠산업국 관광마이스산업과)',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-04',
        amount: '확인 필요',
        link: 'https://kaiba.kiam.kr/policy/21104',
        note: '부산광역시 공고 제2026-3710(12-23). 접수 2026-12-23 ~ 2027-01-04, 방문접수만 가능(9:00~18:00, 우편·메일 불가) — 부산광역시청 23층 관광콘텐츠산업국 관광마이스산업과. 위탁사무: 부산여행업 활성화 인센티브 지원, 위탁기간 2027-02-01~2029-12-31. 문의 051-888-5176.'
      },
      {
        id: 'pr-0104-deu-web-firewall-bid',
        title: '[동의대] 제2026-36호 정보인프라팀 웹 방화벽 구입 입찰공고',
        agency: '동의대학교 구매팀',
        cat: '입찰',
        type: '교내',
        deadline: '2027-01-04',
        amount: '확인 필요',
        link: 'https://www.deu.ac.kr/www/deu-bids.do?mode=view&articleNo=514807',
        note: '12-24 공고. 입찰 마감 2027-01-04 10:00. 제한(총액)경쟁·2단계(규격·가격 동시)입찰. 나라장터·학교 홈페이지 공고. 예산·추정가는 공고서 확인.'
      },
      {
        id: 'pr-0104-deu-ai-startup-academy',
        title: '[동의대 기술이전센터] AI 활용 실전 기술창업 아카데미 모집 공고',
        agency: '동의대학교 기술이전센터 (앵커사업단)',
        cat: '사업',
        type: '교내',
        deadline: '2027-01-04',
        amount: '총 30팀 (팀당 1~2명) · 모의 IR 경진대회 우수 4팀 상금 총 400만 원(대상 200·최우수 100·우수 2팀 각 50만 원)',
        link: 'https://www.deu.ac.kr/www/deu-education.do?mode=view&articleNo=514895',
        note: '동의대 교육·모집 공지(게시 2026-12-30, 작성 기술이전센터). 신청마감 2027-01-04 13:00, 팀별 신청서 제출. 대상: 대학 연구자·교원창업자·학생 창업팀·예비창업자 및 초기 기술창업기업. 교육 2027-01-06~01-08(2박 3일) 경주 마우나 리조트 — 생성형 AI로 투자제안서(IR) 작성·모의 IR 경진대회. 주최 동의대 앵커사업단, 주관·운영 동의대 기술이전센터·(주)시리즈벤처스·(주)마이윌. 문의 (주)마이윌 김동진 본부장 070-4418-2451.'
      },
      {
        id: 'pr-0104-quantum-industry-reannounce',
        title: '2027년 양자산업협력사업 시행계획 수시 재공고',
        agency: '산업통상부',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-04',
        amount: '확인 필요 (공고문)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128606',
        note: '기업마당 128606(12-30 등록). 접수 2026-12-29 ~ 2027-01-04. 산업통상부 직접수행 양자산업협력사업 2027년 시행계획 수시 재공고 — 세부 내용은 원문 공고문 확인 필요(기업마당 상세 조회 불가).'
      },
      {
        id: 'pr-0105-rda-agri-1214',
        title: '2027년도 농업과학기술 연구개발사업 신규과제 공모 (농촌진흥청)',
        agency: '농촌진흥청',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-05',
        amount: '16개 사업 83개 과제 · 첫해 427억6,900만 원',
        link: 'https://www.rda.go.kr/board/board.do?boardId=farmprmninfo&dataNo=100000814634&mode=updateCnt&prgId=day_farmprmninfoEntry',
        note: '공고 2026-12-11 ~ 2027-01-05. 현장중심 37과제(159억)·균형성장 18과제(74억)·미래성장 28과제(195억: AI바이오소재·농업위성·영농형태양광·피지컬AI). 대학·출연연·지자체·산업체 모두 참여 가능, IRIS 접수, 서면·발표평가 후 4월 착수. 12-14 대전 KW컨벤션 사업 설명회·1:1 상담.'
      },
      {
        id: 'pr-0105-dongnae-bank-account',
        title: '[부산 동래구] 「지방보조금 전용계좌 협약 금융기관」 공개모집',
        agency: '부산광역시 동래구 기획감사실',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-05',
        amount: '확인 필요 (지방보조금 전용계좌 추가 지정)',
        link: 'https://kaiba.kiam.kr/policy/21043',
        note: '동래구 공고 제2026-1601호(12-24). 접수 12-24 ~ 2027-01-05, 평일 근무시간 직접 방문. 대상: 동래구 관내 본점·지점을 둔 금융기관(대학·기관 아님) — 경영실태평가 양호(2등급) 이상, 보탬e 연계, 전용계좌 금리 1.0%·신용카드 캐시백 0.5%·체크카드 0.2% 이상. 문의 051-550-4025.'
      },
      {
        id: 'pr-0105-bpa-unmanned-mooring',
        title: '[부산항만공사] 선박고정 줄잡이업 무인자동화 장비 시제품 제작 및 실증테스트 용역',
        agency: '부산항만공사',
        cat: '입찰',
        type: '지자체',
        deadline: '2027-01-05',
        amount: '추정가 500,000,000원 · 배정예산 550,000,000원',
        link: 'https://kaiba.kiam.kr/policy/19558',
        note: '나라장터 R26BK01921397-000(재공고), 공고 12-23 11:29. 입찰서 접수 12-24 00:00 ~ 2027-01-05 15:00, 참가자격 등록 01-04 18:00, 개찰 01-05 16:00. 제한경쟁·협상에 의한 계약(기술 80·가격 20), 공동수급 전자혼합방식, 업종 제한 있음. 일반용역(학술연구서비스). 문의 051-999-3036.'
      },
      {
        id: 'pr-0105-deu-bootcamp-event-bid',
        title: '[동의대] 산학협력단 제2026-49호 2026학년도 부트캠프AI사업단 성과공유회 운영 입찰공고',
        agency: '동의대학교 산학협력단',
        cat: '입찰',
        type: '교내',
        deadline: '2027-01-05',
        amount: '추정가격 31,818,182원(부가세 3,181,818원) · 배정예산 35,000,000원',
        link: 'https://www.deu.ac.kr/www/deu-bids.do?mode=view&articleNo=514855',
        note: '입찰공고 2026-12-28(산학협력단). 입찰마감 2027-01-05 10:00, 참가등록 마감 2027-01-04 18:00, 개찰 2027-01-05 11:00. 나라장터 R26BK01926185, 기타행사기획및대행서비스. 제한경쟁·규격가격동시입찰·총액계약, 공동수급 불허, 이행기간 계약체결일 ~ 2027-02-28. 중소기업·소상공인 확인서 소지 업체 대상. 동의대 입찰공지·서울비드 확인.'
      },
      {
        id: 'pr-0105-k-moonshot-brainlink',
        title: '2027년도 K-문샷 프로그램 브레인링크 이니셔티브 사업 신규과제 1차 사전공고(26.12.31 수정)',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-05',
        amount: '확인 필요 (NRF 공고상 사업 금액 0원 표기·붙임 hwpx 미열람)',
        link: 'https://www.nrf.re.kr/biz/notice/view?menuNo=362&postNo=289341&bizNotGubn=guide',
        note: 'NRF 289341(등록 2026-12-30, 12-31 수정). 사전공고·연구자 의견수렴 2026-12-30 ~ 2027-01-05 14:00, 기획마루(plan.nrf.re.kr) 접속 → [참여마당]-[사전공고 의견수렴] 온라인 접수. 12-31 수정: 붙임 파일 내 누락 RFP 추가(2027-BCI-01-분야공모-06) 및 목차 페이지 조정. 문의 K-문샷 추진지원단 장미애 044-287-7263, NRF 뇌·첨단의공학단 이효민 042-869-7752. 세부 RFP·규모는 붙임 hwpx 확인 필요.'
      },
      {
        id: 'pr-0106-pnu-bk21-talent',
        title: '[BK21 대학원혁신] 부산대학교 대학원 인재상 및 핵심역량 개편 연구 용역(긴급)',
        agency: '부산대학교',
        cat: '입찰',
        type: '민간',
        deadline: '2027-01-06',
        amount: '추정가격 50,000,000원(부가세 5,000,000원) · 배정예산 55,000,000원',
        link: 'https://kaiba.kiam.kr/policy/21161',
        note: '나라장터 R26BK01924914-000(공고 2026-12-26 11:04). 입찰서 접수 2026-12-26 11:30 ~ 2027-01-06 11:30, 참가자격 등록 마감 2027-01-05 18:00, 개찰 2027-01-06 12:30. 제한경쟁·협상에 의한 계약(기술 90·가격 10), 공동수급 불허, 업종(면허) 제한 있음. 부산대 담당 김지예 051-510-7993.'
      },
      {
        id: 'pr-0106-smartfactory-1213',
        title: '2027년 스마트공장 구축지원 통합공고',
        agency: '중소벤처기업부 · 부산테크노파크',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-06',
        amount: '최대 2억 원 (사업유형별 상이)',
        link: 'https://www.btp.or.kr/kor/CMS/Board/Board.do?mCode=MN013',
        note: '12-07 ~ 2027-01-06. 12-13 스캔에서 수정공고 확인 — 정부일반형·제조AI특화·자율형공장·상생형 AX선도모델, 최대 2억 원. 제조 중소·중견기업 대상, 수행기관은 smart-factory.kr 안내.'
      },
      {
        id: 'pr-0106-ax-valley',
        title: '2027년 AX실증밸리조성(R&D) 신규지원대상 과제 통합공고',
        agency: '과학기술정보통신부 · 정보통신산업진흥원(NIPA)·인공지능산업융합사업단',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-06',
        amount: '총 425억 원 (과제별 상이)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128296',
        note: '접수 12-17 ~ 2027-01-06 17:00. 도시·생활 혁신 AX, 자율주행 모빌리티 AX R&D. 중소기업·연구개발기관 대상, IRIS 접수 후 발표평가 — 대학은 공동·위탁 참여 형태로 검토.'
      },
      {
        id: 'pr-0106-safety-winwin',
        title: '2027년 대·중소기업 안전보건 상생협력사업 (제조 등)',
        agency: '고용노동부 · 한국산업안전보건공단',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-06',
        amount: '기술·비용 지원 (공고문 확인)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128491',
        note: '접수 2026-12-21 ~ 2027-01-06. 100인 이상 모기업이 사내·외 협력업체·지역중소기업과 안전보건 상생협의체를 구성해 안전보건관리 노하우를 전수 — 공단이 기술지원·비용 지원. 건설업은 별도 공고. K2B 온라인 접수, 문의 052-7030-631~3.'
      },
      {
        id: 'pr-0106-egy-beauty',
        title: '2027년 이집트 카이로 뷰티 전시회(Egy Beauty Africa 2027) 한국관 참가기업 모집',
        agency: '산업통상부 · KOTRA (수행 ㈜코이코)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-06',
        amount: '부스임차료·장치비 50~70% 국고지원 (운송비 1CBM 편도·디렉토리 제작비 100%)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128475',
        note: '접수 2026-12-21 ~ 2027-01-06 18:00. 전시 2027-04-24 ~ 04-26 이집트 카이로, 한국관 20개사 — 화장품·미용용품·뷰티 기기·원료·OEM/ODM 등. KOTRA 무역투자24·글로벌전시플랫폼 온라인 신청 후 부속서류 이메일 제출·참가 신청금 납부.'
      },
      {
        id: 'pr-0106-quantum-transition',
        title: '2027년 양자전환 애로기술 해결 및 사업화 과제 수요접수',
        agency: '과학기술정보통신부 · 한국표준과학연구원(KRISS)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-06',
        amount: '확인 필요 (수요접수)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128538',
        note: '기업마당 12-24 등록(기술). 접수 2026-12-23 ~ 2027-01-06. 기업마당 개별 상세 페이지 타임아웃으로 세부 내용은 원문 확인 필요(pblancId는 목록 순서 추정 매핑).'
      },
      {
        id: 'pr-0106-agrifood-startup-followup',
        title: '2026년도 기술사업화지원사업 「농식품 우수·융복합기술 창업활성화 지원」 후속연구',
        agency: '농림축산식품부 · 농림식품기술기획평가원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-06',
        amount: '확인 필요 (공고문·IRIS) — 지원분야: 첨단바이오 적용 기술 1과제, 농업인 안전 예방·보호기술 2과제',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025878&ancmPrg=ancmIng',
        note: '농림축산식품부 공고 제2025-556호(12-28). 접수 2026-12-28 ~ 2027-01-06(IRIS). 2026년 기술사업화지원사업 기획연구 최종평가 결과에 따라 후속연구 지원 대상으로 선정된 기관(공문·이메일 안내 받은 기관)에 한정 — 일반 공모 아님. 1단계 기획연구 평가 상위 50% 과제에 2단계 제품개발·사업화 지원. 담당 061-338-9737·9766·9782.'
      },
      {
        id: 'pr-0107-ask2027-1214',
        title: 'AI Co-Scientist Challenge Korea 2027 (ASK 2027) 경진대회',
        agency: '과학기술정보통신부 · KIST·국가과학인공지능연구센터(NST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-07',
        amount: 'Track1 상금 1,200만 원 · Track2 우수팀 연 3억 원×최대 3년 후속 R&D',
        link: 'https://www.msit.go.kr/bbs/view.do?bbsSeqNo=100&mId=129&mPid=128&nttSeqNo=3186922&sCode=user',
        note: '과기정통부 공고 제2026-1157호. 접수 2026-12-11 13:00 ~ 2027-01-07 18:00. Track1 AI활용 과학문제 해결(기반바이오·반도체·산업공학·소재·수학·신약 6분야, 대표는 신진연구자·이공계 학생), Track2 연구용 도메인 특화 AI Agent 개발. 슈퍼컴 6호기 ‘한강’·LG AI·SKT·업스테이지 모델 지원, 사전설명회 12-17 14:00 YouTube 라이브. 접수 aifactory.space.'
      },
      {
        id: 'pr-0107-quantum-sensing',
        title: '[부산] 「동남권 양자센싱 클러스터 조성사업」 기술사업화 연구개발과제 모집',
        agency: '부산광역시 · 부산정보산업진흥원(BIPA)',
        cat: '과제',
        type: '지자체',
        deadline: '2027-01-07',
        amount: '과제당 2억 6,000만 원 · 2개 과제 (2027.4~12, 9개월)',
        link: 'https://www.bipa.kr/board/business/view?seq=85560',
        note: '접수 2026-12-16 ~ 2027-01-07 16:00(이메일 hmj1208@bipa.kr). 대표 신청기관은 부산 소재 기업·기관, 참여기관은 지역 제한 없음(대학·연구기관 참여 가능) — 양자센싱 소재·부품·장비·알고리즘 기술사업화 연구개발과제. 서면평가 2027-01-12, 선정 안내 01-14. 부산시 R&D 공고(BTIS) 8221 게시 건. 문의 051-749-9377.'
      },
      {
        id: 'pr-0107-aacr-korea',
        title: '2027년 미국암연구학회(AACR) 연례회의 한국관 참가기업 모집',
        agency: '보건복지부 · 한국보건산업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-07',
        amount: '한국관 공동부스 내 홍보 공간 · Exhibitor Badge 기업별 3매 내 · 공동 홍보·네트워킹',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128505',
        note: '접수 2026-12-21 ~ 2027-01-07. 항암 분야 신약·치료제·진단·플랫폼 기술을 보유한 국내 제약바이오 기업(법인) — 이메일 접수(ssss1567@khidi.or.kr), 문의 043-713-8846.'
      },
      {
        id: 'pr-0108-klid-public-service-it',
        title: '2027년 「첨단 정보기술을 활용한 공공서비스 촉진사업」 주관기관 추가 공모',
        agency: '한국지역정보개발원(KLID)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '확인 필요 (KLID 공지 첨부 공고문·과제별 설명자료 참조)',
        link: 'https://www.klid.or.kr/open/selectBoardDetail.do?PID=notice&bbsSeq=13896&part=%EA%B3%B5%EC%A7%80',
        note: '공지 2026-12-16(KLID). 접수 2026-12-14 ~ 2027-01-08. 「첨단 정보기술을 활용한 공공서비스 촉진사업」 주관기관 추가 공모 — 세부 과제·규모·자격은 KLID 공지 첨부 PDF(공모계획·과제별 설명자료) 확인 필요. K-AIBA 21158 목록 기준(공고문 세부 규모·자격 확인 필요).'
      },
      {
        id: 'pr-0108-scaleup-rnd2',
        title: '2027년도 스케일업 기술사업화 프로그램 2단계(R&D지원) 신규과제 공고',
        agency: '산업통상부 · 한국산업기술진흥원(KIAT)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-08',
        amount: '확인 필요 (자유공모)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025337',
        note: '산업통상부 공고 제2026-753호. 접수 2026-12-16 ~ 2027-01-08(IRIS). 2026년 본 사업 1단계(BM기획) 과제를 수행한 기관에 한해 지원 가능 — 세부 규모·자격은 공고문 확인. 문의 02-6009-3636/3934.'
      },
      {
        id: 'pr-0108-food-function',
        title: '2027년 식품 기능성평가 지원 사업',
        agency: '농림축산식품부 · 한국식품연구원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128369',
        note: '접수 12-14 ~ 2027-01-08. 국산 농산물(축산물·임산물 포함) 유래 식품소재 기능성 규명 — 중소기업 대상.'
      },
      {
        id: 'pr-ateu2027-1215',
        title: '2027년 첨단산업 특성화대학 재정지원 사업 (반도체·로봇·이차전지·바이오·항공방산)',
        agency: '교육부 · 한국산업기술진흥원(KIAT)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '신규·전환 15개 사업단 603억 원 (2027년분) · 전체 40개 사업단 1,448억 원',
        link: 'https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=294&boardSeq=108042&lev=0&m=020402&opType=N&s=moe',
        note: '교육부 공고 제2026-452호. 접수 12-17 ~ 2027-01-08. 12-11 세부 확정 — 로봇 7개교로 확대, 항공방산 첫 도입. 통합 설명회(2차)는 12-15 14:00~17:50 더리버사이드호텔 7층 콘서트홀(서울 서초 강남대로107길 6, 주차 불가) — 전일 보도된 16:40은 오기, 14:00 시작으로 정정. 대학·지자체·기업 10% 이상 대응투자 의무. 문의 첨단산업 특성화대학 이자운 선임연구원 02-6009-3283. 접수 개시 12-17 09:00 — 12-22 14:00 총장님 미팅 안건.'
      },
      {
        id: 'pr-0108-kiat-bootcamp-advanced',
        title: '2027년 첨단산업 인재양성 부트캠프(첨단인재형·실전인재형) 사업공고',
        agency: '교육부 · 한국산업기술진흥원(KIAT)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '과제당 14억2,500만 원 규모(표기)',
        link: 'https://www.beaconoi.io/programs/%EC%9D%B8%EB%A0%A5-2027%EB%85%84-%EC%B2%A8%EB%8B%A8%EC%82%B0%EC%97%85-%EC%9D%B8%EC%9E%AC%EC%96%91%EC%84%B1-%EB%B6%80%ED%8A%B8%EC%BA%A0%ED%94%84-%EC%B2%A8%EB%8B%A8%EC%9D%B8%EC%9E%AC%ED%98%95-%EC%8B%A4%EC%A0%84%EC%9D%B8%EC%9E%AC%ED%98%95-%EC%82%AC%EC%97%85%EA%B3%B5%EA%B3%A0-64589bbc',
        note: '접수 2027-01-04 ~ 01-08 15:00. 대학-기업 공동 단기 집중교육(첨단인재형·실전인재형·AI융합과정). 특성화대학과 동일 분야 중복 신청 불가, 경영위기대학·기관평가 미인증 대학 제외. k-pass.kr 접수.'
      },
      {
        id: 'pr-0108-food-cluster-consortium',
        title: '지역특화 식품 상품개발 기업·연구기관 컨소시엄 모집',
        agency: '농림축산식품부 · 한국식품산업클러스터진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '기업별 최대 7,000만 원',
        link: 'https://donworry.net/policies/regional-specialty-food-product-development-support',
        note: '접수 12-14 ~ 2027-01-08 13:00. 식품기업+지역 거점 연구기관 컨소시엄. BASA 기업회원 가입·경영진단 선행 필요.'
      },
      {
        id: 'pr-0108-cern-ssp',
        title: '2027년도 유럽핵입자물리연구소(CERN) 협력사업 Summer Student Program 참가 대학생 모집',
        agency: '과학기술정보통신부 · 한국연구재단(NRF) · 한국물리학회',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '왕복항공료 최대 250만 원 + CERN 체류비 · 파견 15명 (2주)',
        link: 'https://physics.sookmyung.ac.kr/bbs/physics/712/217553/artclView.do',
        note: '한국물리학회 공고(2026-12-14). 접수 2026-12-14 09:00 ~ 2027-01-08 18:00(이메일 office@kps.or.kr), 교수 추천 2027-01-11 18:00. 국내 4년제 이공계 학부 3학년 이상 15명 — 2027-06-28~07-09 2주 파견(CERN Summer Workshop·시설 견학·팀 프로젝트), 영어 성적·교수 추천서 등 제출. 링크는 대학 공지 공고문(NRF 원문 링크 미확인). 문의 한국물리학회 02-556-4737.'
      },
      {
        id: 'pr-0108-physicalai-field',
        title: '2027년 기술확산형 협업지능 피지컬AI 연구개발사업 현장실증 R&D 프로젝트 참여 컨소시엄 모집',
        agency: '과학기술정보통신부 · 캠틱종합기술원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-08',
        amount: '프로젝트당 최대 10억 원 (정부지원금)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128479',
        note: '접수 2026-11-30 ~ 2027-01-08. 현장실증 수요기업·핵심기술연구기관·기술공급기업 컨소시엄 — 제조현장에 협업지능 피지컬AI 핵심기술 적용·실증. 단순 생산능력 확대·범용 자동화 과제는 제외. 방문 접수(전주 첨단벤처단지), 문의 063-219-0331·0469·0465.'
      },
      {
        id: 'pr-0108-export-voucher-package',
        title: '2027년 수출지원기반활용사업 참여기업 모집 — 산업(패키지)바우처',
        agency: '산업통상부 · KOTRA',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '발급한도 최대 2억 원 (정부지원금+기업분담금)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128485',
        note: '산업통상부 공고 제2026-756호. 접수 2026-12-21 ~ 2027-01-08. 4대 전략산업(첨단제조·K-소비재·서비스·디지털·기후·에너지) 중소·중견기업 — 수출바우처 14대 메뉴(국제운송·디자인·인증·전시회·특허 등) 선택 이용 후 정산. 수출바우처 홈페이지 온라인 접수.'
      },
      {
        id: 'pr-0108-export-voucher-emergency',
        title: '2027년 수출지원기반활용사업 참여기업 모집 — 긴급대응바우처 1차',
        agency: '산업통상부 · KOTRA',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '발급한도 최대 1.5억 원',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128484',
        note: '산업통상부 공고 제2026-756호. 접수 2026-12-21 ~ 2027-01-08. 통상환경 변화로 수출 애로를 겪는 중소·중견기업(2025년 이후 대미 직접·간접 수출 실적 보유, EU·영국 수출 통상 애로) — 현안대응형 바우처. 수출바우처 홈페이지 온라인 접수.'
      },
      {
        id: 'pr-0108-zoomark',
        title: '2027년 이탈리아 볼로냐 반려동물용품 전시회(ZOOMARK) 한국관 참가기업 모집',
        agency: '산업통상부 · KOTRA (수행 한국펫산업수출협회)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '부스임차료·장치비 70% 이내 국고지원 (운송비 1CBM 편도·디렉토리 제작비 100%)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128474',
        note: '접수 2026-12-21 ~ 2027-01-08 18:00. 전시 2027-05-11 ~ 05-13 이탈리아 볼로냐, 한국관 12개사 내외 — 반려동물 식품·용품. KOTRA 무역투자24·글로벌전시플랫폼 온라인 신청 후 부속서류 이메일 제출·참가 신청금 납부.'
      },
      {
        id: 'pr-0108-dusseldorf-beauty',
        title: '2027년 독일 뒤셀도르프 뷰티 전시회(BEAUTY Düsseldorf 2027) 한국관 참가기업 모집',
        agency: '산업통상부 · KOTRA (수행 한국뷰티산업무역협회)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '부스임차료·장치비 50~70% 이내 국고지원 (운송비 1CBM 편도·디렉토리 제작비 100%)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128494',
        note: '접수 2026-12-21 ~ 2027-01-08. 전시 2027-04-09 ~ 04-11 독일 뒤셀도르프 — 스킨케어·에스테틱·코스메틱·네일·미용기기 등. GEP·무역투자24 신청 + buyKOREA 등록 + 참가신청금 납부(01-08 18:00). 문의 070-8797-6566.'
      },
      {
        id: 'pr-0108-agri-field-tech',
        title: '2027년 농업·농촌 현장애로 단기해결 기술개발사업 연구기관 공모 (지역주도 문제해결·전북)',
        agency: '농림축산식품부 · 전북특별자치도 (공고 제2026-597호)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-08',
        amount: '확인 필요',
        link: 'https://kaiba.kiam.kr/policy/20937',
        note: '접수 2026-12-21 ~ 2027-01-08 16:00. 연구기관·대학·기업·단체 대상, 이메일 접수(koe2000@korea.kr), 발표평가 2027-01-14. 농식품부 공고 제2026-597호 지역주도 문제해결 분야 — 전북특별자치도 주관 공고.'
      },
      {
        id: 'pr-0108-ocean-mobility-expo',
        title: '2027 대한민국 해양모빌리티·안전 엑스포 보조사업자 공모',
        agency: '해양수산부 · 부산광역시',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-08',
        amount: '총 360,000,000원 (국고 180,000,000 · 지자체 180,000,000)',
        link: 'https://kaiba.kiam.kr/policy/21038',
        note: '공고 12-24. 접수 12-24 ~ 2027-01-08 18:00. 제6회 대한민국 해양안전엑스포 개최 지원 보조사업자 공모 — 원문·서식은 보조금24(bojo.go.kr) 공고 참고.'
      },
      {
        id: 'pr-0108-busan-maeul-enterprise',
        title: '[부산] 2027년 부산광역시 마을기업 모집 공고',
        agency: '부산광역시 사회연대경제과 (부산경제진흥원)',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-08',
        amount: '신규 5천만 원 · 재지정 3천만 원 · 고도화 2천만 원 (자부담 20% 이상)',
        link: 'https://kaiba.kiam.kr/policy/20856',
        note: '부산광역시 고시공고 제2026-3647(12-21). 접수 2027-01-04 ~ 01-08 18:00, 사업장 소재지 관할 구·군 방문 접수. 부산 내 사업장을 기반으로 마을기업 운영요건을 충족한 법인(신규·재지정·고도화). 문의 부산경제진흥원 051-600-1391.'
      },
      {
        id: 'pr-0108-ulsan-quantum-cluster',
        title: '동남권 양자클러스터 기술사업화 연구개발과제 모집 공고 (울산테크노파크)',
        agency: '울산테크노파크 (동남권 양자센싱 클러스터 조성사업)',
        cat: '과제',
        type: '지자체',
        deadline: '2027-01-08',
        amount: '과제당 2억 2,000만 원 (기관부담금 제외) · 연구개발과제 2개 (2027.4~12, 9개월)',
        link: 'https://bizalimi.com/notice.php?id=200699',
        note: '공고 2026-12-24(울산TP 기업지원단). 접수 2026-12-24 13:00 ~ 2027-01-08 16:00 도착분(이메일 thkim@utp.or.kr). 주관기관은 울산시 소재 기업·기관, 참여기관은 지역 제한 없음(단독·컨소시엄 가능) — 양자센싱·관련 소부장·알고리즘을 동남권 주력산업(해양·항만·조선, 자동차·에너지, 우주항공·방산, 첨단제조)에 연계. 본사업 반영을 위한 후보과제 선정(서면평가 01-12, 결과 01-14). 부산정보산업진흥원 공고(pr-0107-quantum-sensing)와는 별건. 문의 052-219-8585.'
      },
      {
        id: 'pr-0110-gyeongnam-ccus',
        title: '[경남] 2026년 CCUS 설비·기자재 상용화 지원 수혜기업 1차년도',
        agency: '기후에너지환경부 · 경남테크노파크',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-10',
        amount: '기업당 3,800만 원 이내 (시제품 제작·장비활용 필수)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128433',
        note: '접수 12-16 ~ 2027-01-10. 중소·중견 제조기업 — 선정 후 2027년 4월까지 경남 또는 밀양 사업장 입주·등록 조건. 문의 경남TP 나노융합본부 055-351-4055.'
      },
      {
        id: 'pr-0110-iiasa-yssp',
        title: '2027년 IIASA 박사과정생 하계연수 프로그램(YSSP) 참가자 모집',
        agency: '한국연구재단(NRF) · 국제응용시스템분석연구소(IIASA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-10',
        amount: '과제당 1,000만 원 내외 (생활비 5,100유로 + 왕복항공권) · 2명 내외',
        link: 'https://www.beaconoi.io/programs/r-d-2027%EB%85%84-iiasa-%EB%B0%95%EC%82%AC%EA%B3%BC%EC%A0%95%EC%83%9D-%ED%95%98%EA%B3%84%EC%97%B0%EC%88%98-%ED%94%84%EB%A1%9C%EA%B7%B8%EB%9E%A8-yssp-%ED%99%8D%EB%B3%B4-5782ddef',
        note: '접수 2027-01-10 23:00 CET까지(IIASA 홈페이지 온라인 접수). 국내 대학 소속 박사과정생 — 2027-06-01~08-31 3개월, 오스트리아 락센부르크 IIASA. 선정 통보 2027-03월. 링크는 수집 사이트(비코노이), IIASA 원문 iiasa.ac.at/early-career/yssp — NRF 원문 링크 미확인.'
      },
      {
        id: 'pr-0111-strategic-tech-confirm',
        title: '2027년도 제1차 국가전략기술 확인 신청 공고',
        agency: '과학기술정보통신부 · 한국과학기술기획평가원(KISTEP)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-11',
        amount: '지원금 없음 — 국가전략기술 해당 여부 확인(확인서 발급) 제도',
        link: 'https://www.kistep.re.kr/board.es?mid=a10402000000&bid=0003&act=view&list_no=94965',
        note: '과기정통부 공고 제2026-1174호(2026-12-21). 접수 2026-12-21 ~ 2027-01-11 18:00. 대상: 보유·관리 중이거나 연구개발 중인 기술의 국가전략기술 해당 여부를 확인받으려는 기술육성주체(기업·대학·연구소). 신청서류 이메일 제출. 근거 「국가전략기술 육성에 관한 특별법」 제9조·시행령 제8조. K-AIBA 21156 등재.'
      },
      {
        id: 'pr-0111-port-alv-ax',
        title: '항만 자율하역이송장비(ALV) AX 실증사업 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-11',
        amount: '국비 73.5억 원 (지자체·민간 부담 포함 총 105억 원) · 시제품 2대',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128462',
        note: '해양수산부 공고 제2026-1589호. 접수 12-28 ~ 2027-01-11(바다봄 온라인). 중소·중견기업 주관(컨소시엄, 주관은 민간기업) — 대학·연구소·기업·공기업은 참여기관 가능. 피지컬 AI 기반 항만 ALV 설계·제작·현장 실증, 디지털트윈 가상 검증. 문의 해양수산과학기술진흥원 해사항만팀 02-3460-0331.'
      },
      {
        id: 'pr-0111-cvc-rnd2',
        title: '2027년 CVC투자연계 대중견중소기업협력(R&D) 2단계 사업 공고',
        agency: '산업통상부 · 한국산업기술진흥원(KIAT)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-11',
        amount: '과제당 5억 원 이내 · 2개 과제 내외 · 12개월',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=024957',
        note: '산업통상부 공고 제2026-758호. 접수 2026-12-18 ~ 2027-01-11 16:00(IRIS). 2025년 1단계 수행기업 중 1단계 기간(2025.04~2026.12) 내 CVC 등 후속투자(신청 정부지원비의 100% 이상)를 유치하고 기업부설연구소를 보유한 중소·중견기업이 주관, 공동은 CVC 모기업·계열사(선택) — 대학은 직접 신청 대상 아님. 6대 국가첨단전략산업(반도체·디스플레이·이차전지·첨단바이오·로봇·방산). 투자심사 2027-01-04~18(KITIA).'
      },
      {
        id: 'pr-0111-exroad-sme-rnd',
        title: '2027년 1차 한국도로공사 중소기업 기술개발 지원사업',
        agency: '국토교통부 · 한국도로공사',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-11',
        amount: '과제당 최대 2년 12억 원 이내 (정부 42.5 · 도로공사 42.5 · 기업 15%)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128516',
        note: '접수 12-22 ~ 2027-01-11 15:00, 도공기술마켓 온라인 접수. 중소기업(대기업·중견기업 제외) 단독 또는 컨소시엄 — 지정과제 3개: ① 교각 코핑부 스마트 거푸집 ② 고속도로 현장 위험 탐지·안전점검 AI 글래스 ③ 비탈면·옹벽 점검 4족 보행로봇 및 AI 점검시스템. 문의 054-811-2415.'
      },
      {
        id: 'pr-0111-data-voucher-supplier',
        title: '2027년 데이터바우처 및 AX원스톱바우처(데이터 분야) 지원사업 공급기업 모집 공고',
        agency: '과학기술정보통신부 · 한국데이터산업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-11',
        amount: '확인 필요 (모집 안내서) — 데이터 기획·설계, 수집·생성, 가공·분석·활용 분야 공급기업 모집',
        link: 'https://www.msit.go.kr/bbs/view.do?sCode=user&mId=311&mPid=121&bbsSeqNo=100&nttSeqNo=3186939',
        note: '과학기술정보통신부 공고 제2026-1201호(12-29). 신청 2026-12-29 ~ 2027-01-11 17:00, 사업관리시스템(kdata.or.kr/pms) 최종 제출. 자격: 데이터 서비스 제공이 가능한 국내 기업(법인)·기관으로 데이터사업자 신고 완료(개인사업자 신청은 가능하나 수요기업 공모 전 법인 전환·승인 필요). AX원스톱바우처 공급기업은 데이터바우처 공급기업 선정 후 별도 평가. 문의 02-3708-5472·5477, AX원스톱 5461~4.'
      },
      {
        id: 'pr-0111-kist-defense-semi',
        title: '한국과학기술연구원(KIST)·경북도·구미시 국방반도체 공동연구사업 세부 연구개발과제 공동연구개발기관 모집 공고',
        agency: '한국과학기술연구원(KIST) · 경상북도 · 구미전자정보기술원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-11',
        amount: '확인 필요 (공고문) — 지정공모형 연구개발(R&D) 지원',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128574',
        note: '기업마당 12-29 등록(PBLN_128574). 신청 2026-12-28 ~ 2027-01-11, 이메일 접수(jslee1245@geri.re.kr, 직인날인 스캔본·수취확인). 대상: 관련 기술·연구개발 역량을 보유한 기업·대학·연구기관 등(한국과학기술연구원과 공동연구개발 가능). 문의 구미전자정보기술원 반도체방산연구센터 054-460-9082.'
      },
      {
        id: 'pr-0112-cbuk-aca-admin',
        title: '2026학년도 학사행정시스템 고도화 구축',
        agency: '충북보건과학대학교 산학협력단',
        cat: '입찰',
        type: '민간',
        deadline: '2027-01-12',
        amount: '추정가격 148,181,818원(부가세 14,818,182원) · 배정예산 163,000,000원',
        link: 'https://kaiba.kiam.kr/policy/21162',
        note: '나라장터 R26BK01924927-000(공고 2026-12-26 11:21). 입찰서 접수 2026-12-28 09:00 ~ 2027-01-12 14:00, 개찰 2027-01-15 14:00(나라장터). 일반경쟁·협상에 의한 계약(기술 80·가격 20), 공동수급 불허. 담당 김광식 043-210-8136.'
      },
      {
        id: 'pr-0112-cbuk-remote-edu',
        title: '2026학년도 원격교육시스템 고도화 구축',
        agency: '충북보건과학대학교 산학협력단',
        cat: '입찰',
        type: '민간',
        deadline: '2027-01-12',
        amount: '추정가격 190,909,090원(부가세 19,090,909원) · 배정예산 209,999,999원',
        link: 'https://kaiba.kiam.kr/policy/21163',
        note: '나라장터 R26BK01924933-000(공고 2026-12-26 11:31). 입찰서 접수 2026-12-28 09:00 ~ 2027-01-12 12:00, 개찰 2027-01-14 14:00(충북보건과학대). 일반경쟁·협상에 의한 계약(기술 80·가격 20), 공동수급 불허. 담당 김광식 043-210-8136. K-AIBA 상세 21163에서 금액·일정 확인.'
      },
      {
        id: 'pr-0112-daegu-alpha-city',
        title: '[대구] 2027년 1차 수성 알파시티 기업 전용 저궤도 위성 통신망 서비스 지원',
        agency: '국토교통부 · 대구테크노파크',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-12',
        amount: '기업당 월 500GB 저궤도 위성통신망(스타링크 미니 키트) · 4곳 내외',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128436',
        note: '접수 12-16 ~ 2027-01-12. 대구 수성구 알파시티(스마트도시 특화단지) 내 실증을 수행하는 국내 법인사업자 — 이메일 smartcity@dgtp.or.kr.'
      },
      {
        id: 'pr-0112-ict-internship',
        title: '2027년 ICT 학점연계 프로젝트 인턴십 사업',
        agency: '과학기술정보통신부 · 정보통신기획평가원(IITP) · 한국정보산업연합회',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-12',
        amount: '월 120만 원 × 4개월 × 매칭 실습생 수 (상반기 97명 내외)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128350',
        note: '공고 제2026-1146호. 상반기 참여기업 모집 12-11 ~ 2027-01-12 17:00(하반기 과정 ~ 2027-06-02 17:00). 국내 중소·중견·스타트업 기업 대상 — 2027-03-01~06-30 4개월 인턴십, 국내 중소·중견·스타트업 기업이 ICT 직무 프로젝트 제안·지도. 온라인 접수(ictintern.or.kr), 문의 02-2046-1465~8.'
      },
      {
        id: 'pr-0112-busan-culture-audit',
        title: '[부산] 2027년도 부산문화예술지원사업 지원금 정산회계검증 용역 입찰',
        agency: '재단법인 부산문화재단 (창작지원1팀)',
        cat: '입찰',
        type: '지자체',
        deadline: '2027-01-12',
        amount: '사업예산 1억 3,000만 원 (추정가격 118,181,818원)',
        link: 'https://bscf.or.kr/view.do?no=1011&pbancSn=2485&pgMode=show',
        note: '부산문화재단 공고 제2026-281호(12-22), 나라장터 R26BK01920461. 입찰·제안서 제출 12-22 ~ 2027-01-12 17:00(제안서 방문접수 01-12 10:00~17:00), 제안서 평가 2027-01-15 14:00. 제한경쟁·협상에 의한 계약(기술 80·가격 20), 회계법인·부산 지역제한. 과업기간 계약일 ~ 2028-02-29.'
      },
      {
        id: 'pr-0112-kazakhstan-beauty',
        title: '2027년 카자흐스탄 알마티 뷰티 전시회(Central Asia Beauty Expo 2027) 한국관 참가기업 모집',
        agency: '산업통상부 · KOTRA',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-12',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128536',
        note: '기업마당 12-24 등록(수출). 접수 2026-12-23 ~ 2027-01-12. 기업마당 개별 상세 페이지 타임아웃으로 세부 내용은 원문 확인 필요(pblancId는 목록 순서 추정 매핑).'
      },
      {
        id: 'pr-0112-disabled-it-edu',
        title: '2027년 장애인 집합정보화 교육기관 모집 공모',
        agency: '과학기술정보통신부 · 부산광역시',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-12',
        amount: '84,000,000원 (국고 42,000,000 · 지자체 42,000,000)',
        link: 'https://kaiba.kiam.kr/policy/21102',
        note: '보조금24 공모(공고·접수 2026-12-28 ~ 2027-01-12). 소관 과기정통부·수행기관 부산광역시. 대상: 법령에 의한 비영리법인, 사회복지법인 및 이에 준하는 부산시 관내 기관·단체, 대학 부설 평생교육원 등(영리기관 제외). e나라도움 접수. 장애인·직계가족 대상 컴퓨터·인터넷·모바일 정보화 교육 운영기관 선정. 선정 결과는 부산시 홈페이지 게시.'
      },
      {
        id: 'pr-0112-ai-youth-voucher-supplier',
        title: '2027년 AI 청년창업기업 동반성장 바우처 지원사업 공급기업 모집 공고',
        agency: '과학기술정보통신부 · 정보통신산업진흥원(NIPA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-12',
        amount: '확인 필요 (모집 안내서) — AI 솔루션 보유 청년·창업기업 공급기업 모집',
        link: 'https://www.msit.go.kr/bbs/view.do?sCode=user&mId=311&mPid=121&bbsSeqNo=100&nttSeqNo=3186943',
        note: '과학기술정보통신부 공고 제2026-1207호(12-30, 인공지능데이터진흥과). 신청 2026-12-30 ~ 2027-01-12 17:00, 사업관리시스템(pms.youth-voucher.or.kr) 등록. 자격: 청년기업(대표자 만 39세 이하)·창업기업(창업기업 확인서 발급 가능) 중 자체 개발 AI 솔루션 보유 기업(국내법인). 선정절차 신청→서류평가·AI 솔루션 전문가 심사→등록. 문의 043-931-5750/51.'
      },
      {
        id: 'pr-0112-ai-voucher-supplier',
        title: '2027년 AI바우처 지원사업 공급기업 모집 공고',
        agency: '과학기술정보통신부 · 정보통신산업진흥원(NIPA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-12',
        amount: '확인 필요 (모집 안내서) — AI 솔루션 보유 공급기업 모집',
        link: 'https://www.msit.go.kr/bbs/view.do?sCode=user&mId=311&mPid=121&bbsSeqNo=100&nttSeqNo=3186942',
        note: '과학기술정보통신부 공고 제2026-1206호(12-30, 인공지능데이터진흥과). 신청 2026-12-30 ~ 2027-01-12 17:00, AI바우처 사업관리시스템(supply.ai-voucher.or.kr). 자격: 자체 개발한 AI 솔루션을 보유한 기업(국내법인), 공급기업 자격은 매년 재신청·검증(미등록 시 사업 참여 불가). 문의 043-931-5760.'
      },
      {
        id: 'pr-0112-ax-onestop-voucher-supplier',
        title: '2027년 AX 원스톱 바우처 지원사업 공급기업(AX솔루션·클라우드 인프라 분야) 모집 공고',
        agency: '과학기술정보통신부 · 정보통신산업진흥원(NIPA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-12',
        amount: '확인 필요 (모집 안내서) — AX솔루션·클라우드 인프라 분야 공급기업 모집',
        link: 'https://www.msit.go.kr/bbs/view.do?sCode=user&mId=311&mPid=121&bbsSeqNo=100&nttSeqNo=3186941',
        note: '과학기술정보통신부 공고 제2026-1208호(12-30, 인공지능데이터진흥과). 신청 2026-12-30 ~ 2027-01-12 17:00, 사업관리시스템(supply.axvoucher.or.kr). 자격: 자체 개발 AI 솔루션 보유 기업 또는 클라우드 인프라(GPU, IaaS 등) 제공 기업(국내법인). 데이터 분야는 데이터바우처 공급기업 공고(제2026-1201호) 참조. 문의 043-931-5755·5766(시스템 5768).'
      },
      {
        id: 'pr-0112-sme-cloud-supplier',
        title: '2027년 중소기업 클라우드 서비스 보급·확산 지원사업 공급기업(컨설팅 포함) 모집 공고',
        agency: '과학기술정보통신부 · 정보통신산업진흥원(NIPA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-12',
        amount: '확인 필요 (모집 안내서) — 퍼블릭 클라우드 서비스·심화 컨설팅 공급기업 모집',
        link: 'https://www.msit.go.kr/bbs/view.do?sCode=user&mId=311&mPid=121&bbsSeqNo=100&nttSeqNo=3186940',
        note: '과학기술정보통신부 공고 제2026-1203호(12-30, 인공지능데이터진흥과). 신청 2026-12-30 ~ 2027-01-12 17:00, 전자우편 접수(apply@cloudsup.or.kr). 자격: 퍼블릭 클라우드 서비스를 보유하거나 클라우드 심화 컨설팅 수행 역량을 갖춘 국내법인(재판매기업 제외, 매년 재신청·자격 검증). 문의 043-931-5773.'
      },
      {
        id: 'pr-0113-root-industry',
        title: '[전남광주] 2026년 4차 뿌리산업 선도기업 육성사업',
        agency: '전남광주통합특별시 · 전남테크노파크',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-13',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do?cpage=1&hashCode=02&rows=15',
        note: '접수 12-10 ~ 2027-01-13. 뿌리산업 선도기업 육성 — 지원 항목은 공고문 확인.'
      },
      {
        id: 'pr-0113-mfg-startup-hub',
        title: '2027년 제조 창업 활성화 지원사업 주관기관 모집',
        agency: '중소벤처기업부 · 창업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-13',
        amount: '확인 필요 (지역제조창업허브·제품화 All-in-One팩·권역별 성장엔진 3개 사업)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128495',
        note: '접수 2026-12-29 ~ 2027-01-13 16:00, 온라인 접수(K-Startup). 제조 창업기업을 지원할 주관기관(컨소시엄 대표기관) 모집 — ① 지역제조창업허브(舊 메이커스페이스) ② 제품화 All-in-One팩 ③ 권역별 성장엔진 기반 제조창업 스케일업. 문의 창업진흥원 044-410-1881·1961.'
      },
      {
        id: 'pr-0113-busan-fashion-square',
        title: '[부산 동구] 패션비즈스퀘어 입주디자이너 모집',
        agency: '부산광역시 동구 일자리경제과',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-13',
        amount: '입주 공간 (1팀 모집)',
        link: 'https://kaiba.kiam.kr/policy/21045',
        note: '동구 공고 제2026-1153호(12-23). 접수 12-23 ~ 2027-01-13, 방문 또는 등기우편. 섬유패션 산업 활성화·청년 창업 지원 — 패션디자인(의류·잡화 등) 관련 창업자·창업준비자 1팀. 제출: 입주신청서·개인정보 동의서·포트폴리오·주민등록등본.'
      },
      {
        id: 'pr-0113-regional-anchor-demand-survey',
        title: '2027년도 지역앵커기업-지역대학 전략기술공동개발 지역전략품목 수요조사 공고',
        agency: '산업통상부 · 교육부 · 한국산업기술진흥원(KIAT)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-13',
        amount: '기술수요조사 (신규과제 선정과 별개) — 권역별 성장엔진 산업 정의 및 핵심 품목 연계 전략기술 공동개발 품목 조사',
        link: 'https://www.wepiu.kr/announcements/e709b389-98fb-5d7b-b0a2-2cbca82417cb',
        note: '한국산업기술진흥원(KIAT) 공고(공고 12-24). 산업부-교육부 부처협업 사업(교육부 RISE 연계) — 지역산업지원사업 공통운영요령 제13조·제21조에 따른 권역별 전략품목 수요조사. 접수 2026-12-24 ~ 2027-01-13 18:00, 권역별 지역산업진흥원 담당자 이메일 접수만 가능(우편·방문 불가). 지역앵커기업-지역대학 전략기술 공동개발을 위한 권역별 성장엔진 산업 정의·핵심 품목 연계 지역전략품목 수요조사 — 제안품목(기술)의 기능·범위, 연구개발 목표·내용, 국내외 동향, 예산규모, 파급효과 등 조사. 공고문·수요조사서 양식은 KIAT 원문 첨부. 부산지역산업진흥원 051-315-9264. wepiu.kr 공고 상세·KIAT 원문 확인.'
      },
      {
        id: 'pr-0113-deu-electric-safety-hire',
        title: '[동의대] 시설관리팀 계약직 직원 채용 안내(전기안전 분야)',
        agency: '동의대학교 총무인사팀',
        cat: '채용',
        type: '교내',
        deadline: '2027-01-13',
        amount: '월 2,600,000원 + 자격수당(법정 안전관리자 수당) · 계약 2027-02-01~2028-01-31(1년, 성과평가에 따라 정규직 전환 가능)',
        link: 'https://www.deu.ac.kr/www/deu-job.do?mode=view&articleNo=514888',
        note: '동의대 채용공고(작성 2026-12-29, 처리상태 모집중). 접수 2026-12-31 ~ 2027-01-13 15:00, 온라인 접수(입사지원서·자기소개서). 채용분야 전기안전·전기안전관리자·시설 행정(임용 2027-02-01). 필수자격: 전기기사·전기기능장(자격 후 실무 2년 이상) 또는 전기산업기사(실무 4년 이상), 2종보통 운전면허. 전형: 서류발표 2027-01-18 17:00, 면접 2027-01-21, 최종발표 2027-01-25 13:00 이후. 문의 총무인사팀 051-890-1075. ※ 공고문의 채용 인원이 0명으로 표기돼 있음.'
      },
      {
        id: 'pr-0113-gangwon-batch-2',
        title: '[강원] 2026년 강원연구개발특구육성(R&D) 강원 특구 배치 프로그램 2기',
        agency: '재단법인 강원창조경제혁신센터',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-13',
        amount: '확인 필요 (공고문) — 모의 IR 2회·심사역 기업진단·데모데이, 우수 1개사 직접투자 심의',
        link: 'https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?schM=view&pbancSn=180028',
        note: 'K-Startup 180028(공고 제2026-12-04호, 12-23). 접수 2026-12-24 13:00 ~ 2027-01-13 15:00, 온라인 접수. 대상: 투자유치를 준비·진행 중인 (예비)창업기업 중 강원연구개발특구(춘천·원주·강릉) 내 본사·연구소·지사·공장 1곳 이상 소재(이전·설립 예정 포함), 3대 특화산업(바이오 신소재·디지털 헬스케어·반도체(센서) 소재·부품). 문의 강원창조경제혁신센터 033-248-7933.'
      },
      {
        id: 'pr-0114-joint-farming',
        title: '2027년 공동영농 확산지원 사업자 모집',
        agency: '농림축산식품부',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-14',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128370',
        note: '접수 12-31 ~ 2027-01-14. 공동영농 요건을 충족하는 농업법인 모집.'
      },
      {
        id: 'pr-0114-kddf-2027-fix',
        title: '2027년 제1차 국가신약개발사업 신규지원 대상과제 통합공고',
        agency: '보건복지부 · 국가신약개발사업단',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-14',
        amount: '확인 필요 (공고번호 KDDF_2027_01)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=023737&ancmPrg=ancmIng',
        note: '공고 12-15, 접수 2027-01-02 09:00 ~ 2027-01-14 14:00(IRIS). 신약 기반 확충(유효·선도물질)·R&D 생태계 구축(후보물질·비임상)·임상 개발(1·2상). 2026년 2차 대비 제출서류·양식 다수 변경 — 공고문·붙임 숙지 필수, 폐쇄형 문서(hwp·doc·ppt) 업로드 불가(hwpx·docx·pptx), 기관담당자 승인까지 완료해야 최종 접수.'
      },
      {
        id: 'pr-0114-56th-restructuring',
        title: '2027년 1분기(56차) 사업재편지원사업 참여기업 모집',
        agency: '산업통상부 · 한국경영혁신중소기업협회',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-14',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128411',
        note: '접수 12-15 ~ 2027-01-14. 업력 4년 이상 중소·중견 법인 — 사업재편 전용자금·정부 R&D·세제·규제특례·컨설팅 지원.'
      },
      {
        id: 'pr-0114-all-changup-mentor',
        title: '2027년 모두의 창업 프로젝트 멘토기관 모집',
        agency: '중소벤처기업부 · 창업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-14',
        amount: '연 5.5억 ~ 8.5억 원',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128450',
        note: '접수 12-17 ~ 2027-01-14 16:00. 공공기관·대학·연구기관·민간기관(협·단체, 투자기관 포함) 모두 가능 — 일반·기술·로컬 트랙, K-Startup 온라인 접수. 공고 제2026-678호.'
      },
      {
        id: 'pr-0114-shipbuilding-rnd-survey',
        title: '조선해양 분야 중장기 R&D 로드맵 고도화를 위한 기술수요조사',
        agency: '산업통상부 · 한국산업기술기획평가원(KEIT)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-14',
        amount: '기술수요조사 (신규과제 선정과 별개)',
        link: 'https://srome.keit.re.kr/srome/biz/perform/opnnPrpsl/retrieveRndPlnnDtlView.do?prgmId=XPG201010000&sbjtPlnnAncid=001051',
        note: '접수 2026-12-24 ~ 2027-01-14 23:59, KEIT 시스템 접수. 조선해양 분야 중장기 R&D 로드맵 고도화를 위한 기술수요조사(시행계획 아님) — 연구소·대학·기관 신청 가능. K-AIBA 21235·KEIT 원문 확인. 문의 1544-6633.'
      },
      {
        id: 'pr-0115-nrf-future-research-center',
        title: '2027년도 집단연구사업(미래연구센터) 후속신규과제 공모',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-15',
        amount: '확인 필요 (원문 공고)',
        link: 'https://www.beaconoi.io/programs/r-d-2027%EB%85%84%EB%8F%84-%EC%A7%91%EB%8B%A8%EC%97%B0%EA%B5%AC%EC%82%AC%EC%97%85-%EB%AF%B8%EB%9E%98%EC%97%B0%EA%B5%AC%EC%84%BC%ED%84%B0-%ED%9B%84%EC%86%8D%EC%8B%A0%EA%B7%9C%EA%B3%BC%EC%A0%9C-%EC%8B%A0%EA%B7%9C%EA%B3%BC%EC%A0%9C-%EA%B3%B5%EB%AA%A8-9dae6603',
        note: '접수 2027-01-07 ~ 2027-01-15. 접수 전 공고 — 세부 규모·자격은 원문 확인.'
      },
      {
        id: 'pr-0115-nipa-dc-center',
        title: '2027년 디지털콘텐츠기업 성장지원센터 운영 사업수행기관 모집',
        agency: '과학기술정보통신부 · 정보통신산업진흥원(NIPA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-15',
        amount: '총 2억5,000만 원 · 수행기관 1곳',
        link: 'https://www.nipa.kr/home/2-2/17036',
        note: '과기정통부 공고 제2026-1160호. 접수 2027-01-04 10:00 ~ 2027-01-15 15:00(NIPA 사업관리시스템 온라인). 인큐베이팅 시설 운영·기업지원 프로그램 실적을 보유한 과기정통부 소관 비영리법인 1곳(컨소시엄 불가) — 안양 센터 운영·입주기업 성장지원. 대학은 과기정통부 소관 비영리법인이 아니면 신청 자격 확인 필요.'
      },
      {
        id: 'pr-0115-busan-youth-firstcareer',
        title: '2027년 부산청년 민간형 첫경력 보장제 지방보조사업자 모집 공고',
        agency: '부산광역시',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-15',
        amount: '운영기관 4개 기관(목표인원 350명) · 청년 1인당 월 165만 원(12개월) · 정규직 3개월 이상 유지 기업 600만 원',
        link: 'https://kaiba.kiam.kr/policy/21213',
        note: '부산광역시 고시·공고(12-28). 접수 2026-12-28 ~ 2027-01-15 18:00, 지방보조금관리시스템 보탬e(losims.go.kr). 부산지역 미취업 청년의 일경험·직무교육·경력관리와 기업 인건비를 지원할 운영기관(지방보조사업자) 공모. 인건비 지원 종료 후 3개월 이상 정규직 고용 유지 기업 600만 원 일시 지급. 단순 노무·기존 근로자 대체 불가. K-AIBA 21213·부산시 고시 원문(sno=81079) 확인.'
      },
      {
        id: 'pr-0115-global-export-star',
        title: '2027년 수출지원기반활용사업 참여기업 모집 공고(산업통상부 글로벌 수출스타)',
        agency: '산업통상부 · 대한무역투자진흥공사(KOTRA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-15',
        amount: '매칭펀드형 사업비 기업당 최대 2억 원(국고+기업분담금) · 사업기간 2027-01-01 ~ 12-31',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128558',
        note: '산업통상부 공고 제2026-782호(12-28). 접수 2026-12-28 ~ 2027-01-15 18:00, KOTRA 홈페이지 신청 + 원클릭 서비스 서류 제출. 대상: 「중소기업기본법」상 중소기업·「중견기업 성장 촉진 및 경쟁력 강화에 관한 특별법」상 중견기업 중 해외 직접마케팅 수요가 있는 강소·중견기업. 해외전시·고객행사·세일즈랩·인증 등 맞춤형 수출 마케팅, 수출전문위원 배정. 같은 수출바우처 패키지·긴급대응바우처(01-08 마감)와는 별도 트랙. 문의 KOTRA 중견기업팀 02-3460-7228·7233·7238.'
      },
      {
        id: 'pr-0115-global-strong-1000',
        title: '2027년 글로벌 강소기업 1,000+ 프로젝트 참여기업 모집 공고',
        agency: '중소벤처기업부 · 중소벤처기업진흥공단(부산테크노파크)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-15',
        amount: '확인 필요 (공고문)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128583',
        note: '중소벤처기업부 공고 제2026-701호(등록 2026-12-29, 글로벌성장정책과). 신청 2026-12-30 ~ 2027-01-15(부산TP·부산시 12-30 게시, 부산TP 목록 4606). 수출 선도기업 육성을 위한 「글로벌 강소기업 1,000+ 프로젝트」 참여기업 모집. 중기부 1073766·기업마당 128583. 세부 지원내용은 공고문 확인 필요.'
      },
      {
        id: 'pr-0115-export-growth-package',
        title: '2027년 수출지원기반활용사업(수출성장패키지) 참여기업 1차 모집 공고',
        agency: '중소벤처기업부 · 중소벤처기업진흥공단',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-15',
        amount: '확인 필요 (공고문)',
        link: 'https://www.mss.go.kr/site/smba/ex/bbs/View.do?cbIdx=310&bcIdx=1073765',
        note: '중소벤처기업부 공고 제2026-700호(등록 2026-12-29, 글로벌성장정책과). 신청 2026-12-30 ~ 2027-01-15(수집 자료 기준, 중기부 원문 표 신청기간은 2026-12-30 개시로 표기). 중기부 소관 수출성장패키지사업 참여기업 1차 모집 — 산업통상부 수출바우처(산업 패키지바우처·긴급대응바우처·글로벌 수출스타)와 별개 사업. 세부 내용은 첨부 공고문 확인 필요.'
      },
      {
        id: 'pr-0118-gyeongbuk-digital-growth',
        title: '[경북] 2028년 지역디지털기초체력지원사업 지역디지털기업성장지원 신규과제',
        agency: '중소벤처기업부 · 포항테크노파크',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-18',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128440',
        note: '접수 12-16 ~ 2027-01-18. 지역 디지털 기업 성장지원 신규과제.'
      },
      {
        id: 'pr-0118-standard-patent',
        title: '2027년 표준특허 창출지원 사업 시행계획 공고',
        agency: '지식재산처 · 한국특허전략개발원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-18',
        amount: '확인 필요 (표준·특허 분석 및 표준특허 창출전략 지원)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128497',
        note: '접수 2026-12-21 ~ 2027-01-18, 온라인 접수(IP-R&D 사업관리시스템). 국제표준 관련 R&D·표준화 활동을 하는 중소·중견기업, 대학·공공연 및 협회·공사 — 일반현황·표준·특허 분석과 표준특허 창출전략 지원. 문의 02-3287-4319.'
      },
      {
        id: 'pr-0118-snuh-bio-scaleup',
        title: '서울대학교병원 「글로벌 바이오 스케일업 기업 육성 프로젝트」2단계 참여기업(공동연구개발기관) 모집공고',
        agency: '서울대학교병원 (과학기술정보통신부·한국연구재단 지원)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-18',
        amount: '설립 5년 이내 바이오 분야 창업기업 7개사 (2026년 12월 기준) · 기업당 연 2억 원 내외 × 3년(2027-01-01 ~ 2029-12-31)',
        link: 'https://www.nrf.re.kr/biz/notice/view?menuNo=364&postNo=289109&bizNotGubn=notice',
        note: 'NRF 사업일반공지 등록 2026-12-28 09:32(공고일 12-24, 수정공고 표기). 접수 2026-12-24 ~ 2027-01-18 18:00, 이메일 접수(8y997@snuh.org). 선정기업은 서울대학교병원 공동연구개발기관으로 참여 — 청년인력 의무채용·병원 연계 프로그램 참여 의무. 상세 공고는 서울대병원 tlo.snuh.org. 문의 02-2072-0807.'
      },
      {
        id: 'pr-0120-geoje-fishery',
        title: '[경남] 거제시 2027년 해양수산사업 공고',
        agency: '경상남도 거제시',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-20',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128460',
        note: '접수 2026-12-21 ~ 2027-01-20(거제시청 방문 접수). 어업인·어업인단체·어촌계·수협·영어조합법인 등(사업지침상 대상자) — 친환경 에너지 절감장비 보급 등 2027년 해양수산사업. 문의 거제시청 수산과 055-639-4271.'
      },
      {
        id: 'pr-0120-regen-medicine',
        title: '2027년도 범부처재생의료기술개발사업 신규지원 대상과제 공고',
        agency: '다부처(과학기술정보통신부·보건복지부) · 범부처재생의료기술개발사업단',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-20',
        amount: '품목지정공모 RFP A1·A2·B·C1·C2·D1·D2 (규모는 RFP 확인)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025257&ancmPrg=ancmPre',
        note: '공고 제2026-02호(12-21). 접수 2027-01-04 13:00 ~ 01-20 18:00 — 연구책임자 과제 제출 01-19 18:00, 기관담당자 승인 01-20 18:00. 재생의료 원천기술·치료제·치료기술·연계기술 RFP. IRIS 전산 접수, 문의 02-6263-3077·3078.'
      },
      {
        id: 'pr-0120-kbrand-dispute',
        title: '2027년 K-브랜드분쟁 대응전략 지원사업 사전신청제',
        agency: '지식재산처 · 한국지식재산보호원(KOIPA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-20',
        amount: '무단선점 대응(개별대응) 건당 최대 4,000만 원',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128468',
        note: '접수 2026-12-21 ~ 2027-01-20(사전신청제 14:00 마감). 수출 중이거나 수출 예정인 국내 중소·중견기업의 상표·디자인권 보호 — 해외 브랜드 분쟁 대응. 사업관리시스템 온라인 접수, 문의 02-2183-5893·5894.'
      },
      {
        id: 'pr-0121-manufacturing-auto',
        title: '2027년 제조기반기업 공정자동화 구축 지원사업',
        agency: '중소벤처기업부 · 한국생산기술연구원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-21',
        amount: '확인 필요',
        link: 'https://www.mss.go.kr/site/smba/ex/bbs/View.do?bcIdx=1073326&cbIdx=310',
        note: '중기부 정식 수정 공고 제2026-677호(12-14 등록, 담당 제조혁신과), 접수 12-14 ~ 2027-01-21. 기업마당 1053호 대비 수정 공고 — 지원한도·자부담 비율은 부처 원문 공고문 확인.'
      },
      {
        id: 'pr-0121-robot-innovation',
        title: '2027년 로봇활용 제조혁신 지원사업',
        agency: '중소벤처기업부 · 한국로봇산업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-21',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do?cpage=1&hashCode=02&rows=15',
        note: '접수 12-11 ~ 2027-01-21. 로봇 도입·공정혁신 지원 — 지원 규모는 공고문 확인.'
      },
      {
        id: 'pr-0121-youth-ai-first-job',
        title: '2027년 청년 AI 첫 일자리 경력지원 사업 참여기업 모집 공고',
        agency: '고용노동부 · 한국산업인력공단',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-21',
        amount: '청년 1인당 월 최대 235만 원 (최저임금 수준 지원금 + 멘토수당)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128580',
        note: '고용노동부·한국산업인력공단(기업마당 12-29 등록, K-AIBA 21336). 신청 2027-01-06 ~ 2027-01-21(기업마당 기준, K-AIBA는 2026-12-30~로 표기), HRD4U 온라인 접수. 대상: 청년 AI 인재가 필요한 기업(유형별 규모 요건·적정임금 등 근로조건 준수) — 참여기업 모집으로 대학 신청 대상 아님. 문의 052-714-8291·8292·8263.'
      },
      {
        id: 'pr-0121-eureka-japan',
        title: '2026년도 일본 다자간 국제공동기술개발사업(Eureka Globalstars Call with Japan)',
        agency: '산업통상부 · 한국산업기술진흥원(KIAT)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-21',
        amount: '과제당 연 5억 원 이내 · 최대 3년',
        link: 'https://kiat.or.kr/front/board/boardContentsView.do?contents_id=bb3b60e71514452a9351124a309f62af',
        note: '산업통상부 공고 제2026-165호(10-12). 국문 접수 ~2027-01-21 16:00(k-pass.kr), 영문 ~2027-01-20(유레카 사무국). 일본 필수 포함 2개국 이상 컨소시엄, 산업 전 분야(원자력·의약품·재생의료 제외), 국내 컨소시엄에 영리기업 참여 필수 — 국내 주관은 기업만 가능하고 대학·연구기관은 공동·위탁 참여. 문의 02-6009-3768.'
      },
      {
        id: 'pr-0122-gangwon-defense-venture',
        title: '[강원] 2027년 국방기술진흥연구소 강원국방벤처센터 협약기업 모집',
        agency: '강원특별자치도 · 국방기술진흥연구소',
        cat: '사업',
        type: '지자체',
        deadline: '2027-01-22',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128401',
        note: '접수 2027-01-11 ~ 01-22. 국방 분야 벤처·중소기업(강원) 협약기업 모집 — 대학 산학협력단의 신청 대상 해당 여부는 원문에서 확인.'
      },
      {
        id: 'pr-0122-eco-refrigerant',
        title: '2027년 친환경 냉매사용기기 교체 지원사업',
        agency: '기후에너지환경부 · 한국환경공단',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-22',
        amount: '기기별 최대 10억 원 · 업체별 최대 30억 원 (중견 50%·중소 70%)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128487',
        note: '접수 2026-12-21 ~ 2027-01-22. 10RT 이상 냉장설비·냉장·냉동용 냉동기를 운영하는 중소·중견기업 — 자연냉매(CO₂·NH₃) 등 GWP 150 미만 기기로 교체 지원. 이메일 접수(refrigerant7134@keco.or.kr), 문의 1833-7134.'
      },
      {
        id: 'pr-0122-edu-first-career',
        title: '2027년 대학생 첫경력 프로젝트 사업 공고 (대학생 첫 경력 지원)',
        agency: '교육부 · 한국산업기술진흥원(KIAT)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-22',
        amount: '2027년 총 4,650억 원 (대학 운영비 540억 원) · 대학생 4만+전문대생 2만=6만 명',
        link: 'https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=294&boardSeq=108140&lev=0&m=020402&opType=N&s=moe',
        note: '교육부 공고 제2026-471호(12-21). 사업계획서 접수 2027-01-18 ~ 01-22 — 2027-02 선정, 3월 개시(2027~2029년 3년). 만 15~34세 미취업 재학생 1~12개월 현장실습(학점 인정), 월 230만 원 내외 실습지원비+월 10만 원 참여비. 기업 실습지원비 지원 한도 최저임금 25%→50%·월 10만 원 현장지도비, 대학 운영비 540억 원. k-pass 전산 접수, 문의 02-6009-3322·3323.'
      },
      {
        id: 'pr-0122-forest-service-5',
        title: '산림청 2027년도 신규과제 선정계획 공고 (5개 사업·23개 과제)',
        agency: '산림청 · 한국임업진흥원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-22',
        amount: '5개 사업 23개 과제 · 19,053백만 원 (K-방산 스마트 산불 11,000 · 바이오데이터 3,425 · 작업자 안전 2,800 · 임도 AI 1,228 · 유레카 600)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmBtinSituListView.do?ancmPrg=ancmPre',
        note: '공고일 12-23, IRIS 접수예정. 접수 12-23 ~ 2027-01-22 — ① K-방산기술 기반 스마트 산불 정밀타격(7과제, 지정) ② AI 기반 바이오 데이터·소재 통합·활용(6과제, 지정) ③ 산림산업 작업자 안전확보(3과제, 지정) ④ AI 기반 임도 설계·유지관리 최적화(1과제, 지정) ⑤ 산림 지식재산 기반 유레카(6과제, 품목지정). 공고번호는 IRIS에 제2026-000호로 임시 표기.'
      },
      {
        id: 'pr-0122-5geuk3teuk-growth',
        title: '2027년 5극3특 성장엔진 사업화 지원사업 신규과제 모집',
        agency: '중소벤처기업부 · 중소기업기술정보진흥원(TIPA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-22',
        amount: '컨소시엄당 연 최대 5억 원 · 최대 2년 10억 원 이내 (7개 권역)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128493',
        note: '접수 2027-01-11 ~ 01-22. 지역주력산업 분야 공동 사업화 역량을 갖춘 중소기업 2개사 이상 컨소시엄(중견·대기업, 대학, 연구기관 등 컨소시엄 참여 가능) — 7개 권역별 RFP 방향 과제 기획·사업화 비용 지원. 온라인 접수(중소기업기술개발사업 종합관리시스템), 문의 1357.'
      },
      {
        id: 'pr-0122-mst-startup-explore',
        title: '2027년도 「공공기술기반 시장연계 창업탐색 지원사업(TeX-Corps)」 시행 공고',
        agency: '과학기술정보통신부 · 과학기술사업화진흥원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-22',
        amount: '실험실창업혁신단 운영비 5억 원 내외 · 재도전교육기관 38.4억 원 내외 (탐색팀 지원비 별도)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025778',
        note: '공고 제2026-1190호(12-23, 자유공모). 접수 12-23 ~ 2027-01-22 18:00, IRIS 온라인. 실험실창업혁신단(신규)·재도전교육기관 연구개발과제·실험실창업탐색팀 선정·지원 — 대학·출연(연) 등 공공연구성과 기반 실험실창업탐색팀 대상. 문의 과학기술사업화진흥원 02-6347-5547.'
      },
      {
        id: 'pr-0122-craft-youth-intern',
        title: '2027년 공예청년 인턴십 지원사업 참여기관 모집',
        agency: '문화체육관광부 · 한국공예디자인문화진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-22',
        amount: '인턴 1인당 월 132만 원(인건비 112만+사회보험료 20만) · 최대 6개월 · 참여기관당 최대 2명',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128514',
        note: '접수 12-22 ~ 2027-01-22 18:00, 이메일(internship@kcdf.kr). 공예 분야 기관·기업·공방·단체(사업자등록 2년 이상, 국가기관·지자체·단순 유통·공예 무관 제외) — 인턴 월 급여 224만 원 이상 지급 필수. 문의 02-398-7958.'
      },
      {
        id: 'pr-0122-ict-honor-award',
        title: '2027년도 정보통신 및 정보문화 유공 정부포상 계획 연장 공고',
        agency: '과학기술정보통신부 · 한국정보방송통신대연합 (정보문화: 한국지능정보사회진흥원)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-22',
        amount: '훈·포장, 대통령표창, 국무총리표창, 부총리 겸 장관표창',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128518',
        note: '공고 제2026-1183호(12-22, 연장). 접수 2026-11-17 ~ 2027-01-22 18:00(우편은 소인 유효). 정보통신 분야(AI·정보방송통신·국가지능정보화·우정사업)와 정보문화 분야 — 개인·단체 추천. 문의 한국정보방송통신대연합 02-2132-2106.'
      },
      {
        id: 'pr-0122-cancer-conquest',
        title: '2027년도 암정복추진연구개발사업 신규과제 공모',
        agency: '보건복지부 · 국립암센터',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-22',
        amount: '확인 필요 (1차년도 9개월 — 연간 연구개발비의 3/4 지원)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025679&ancmPrg=ancmIng',
        note: '국립암센터 공고 제2026-3호(CC_2026_002, 12-24). 접수 12-24 ~ 2027-01-22 12:00(기관 인증 14:00). 자유·지정·품목지정 공모. 2027-04-01 협약·연구개시, 사전검토·선정평가 2월, 기획단 심의·예비선정 3월.'
      },
      {
        id: 'pr-0122-kobra-conference-2027',
        title: '[바이오·의료기술개발사업] KOBRA Conference 2027 프로그램 세션 오거나이저 및 집행위원 초빙 공고',
        agency: '과학기술정보통신부 · 한국연구재단(NRF) (KOBRA 첨단바이오 연구협력센터)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-22',
        amount: '확인 필요 (NRF 공고상 사업 금액 0원 표기)',
        link: 'https://www.nrf.re.kr/biz/notice/view?menuNo=362&postNo=289282&bizNotGubn=guide',
        note: 'NRF 289282(등록 2026-12-30). 신청 2026-12-28 08:29 ~ 2027-01-22 17:00. 과기정통부 바이오·의료기술개발사업(바이오혁신기반조성) 첨단바이오 기술·인력 교류 지원사업(RFP A9-24-1-05) 주관기관 KOBRA 첨단바이오 연구협력센터(Korea Bio Research Association)가 KOBRA Conference 2027 학술 프로그램 세션 오거나이저·집행위원 초빙. 문의 KOBRA 사무국 031-219-7871, NRF 차세대바이오단 노영석 042-869-7826.'
      },
      {
        id: 'pr-0122-kobra-bio-exchange',
        title: '2027년도 바이오·의료기술개발사업 첨단바이오 연구교류 프로그램 공고',
        agency: '과학기술정보통신부 · 한국연구재단(NRF) (KOBRA 첨단바이오 연구협력센터)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-22',
        amount: '확인 필요 (NRF 공고상 사업 금액 0원 표기)',
        link: 'https://www.nrf.re.kr/biz/notice/view?menuNo=362&postNo=289281&bizNotGubn=guide',
        note: 'NRF 289281(등록 2026-12-30). 신청 2026-12-23 08:24 ~ 2027-01-22 17:00. 과기정통부 바이오·의료기술개발사업(바이오혁신기반조성) 첨단바이오 기술·인력 교류 지원사업(RFP A9-24-1-05) 주관 KOBRA 첨단바이오 연구협력센터의 국제연구교류 프로그램 — 첨단바이오 분야 연구자 대상. 문의 KOBRA 사무국 031-219-7871, NRF 차세대바이오단 노영석 042-869-7826.'
      },
      {
        id: 'pr-0125-mfds-rd-1st',
        title: '2027년도 제1차 식품의약품안전처 출연연구개발사업 신규과제 통합 공고',
        agency: '식품의약품안전처 · 한국보건산업진흥원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-25',
        amount: 'RFP 7개 (규모는 공고문 확인)',
        link: 'https://kaiba.kiam.kr/policy/20869',
        note: '공고 12-23(지정공모). 접수 2026-12-24 ~ 2027-01-25 14:00(기관담당자 승인 완료분), IRIS 온라인 접수만. RFP 7개: mRNA 원료 품질관리체계, 배양배지 품질관리, 보급·확산형 스마트센서·실용화 기술, 원부자재 품질 신뢰성, 일회용백·바이알 직접접촉용기, 필터·레진 정제소재, 화장품 성분유형별 안전성 평가모델.'
      },
      {
        id: 'pr-0125-kei-biodata',
        title: 'AI 기반 바이오 데이터·소재 통합 분석·활용 지원사업 (KE_2026_003)',
        agency: '기후에너지환경부 · 한국환경산업기술원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-25',
        amount: '6개 과제(총괄과제 기준) · 규모는 공고문 확인',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025658&ancmPrg=ancmIng',
        note: '공고 KE_2026_003(12-23, 지정공모). 접수 12-23 ~ 2027-01-25. 6개 과제: ① 섬 야생생물 핵심소재 확보·소재은행 운영 고도화 ② 담수 야생생물 소재 확보·보존·품질관리 고도화 ③ 멸종위기종 포함 야생생물 소재 확보·소재은행 운영 ④ 섬 야생생물 유용정보 고도화·산업화 기술 ⑤ 담수 야생생물소재 데이터화·융합·사업화 ⑥ 멸종위기종 포함 야생생물 소재 유용정보·사업화 소재. 문의 02-2284-1390·1396.'
      },
      {
        id: 'pr-0125-ultra-anchor',
        title: '2027년 초광역 성장엔진 인재육성(ULTRA앵커) 사업계획서 서식·신청 안내 (가신청 01-07 / 본신청 01-25)',
        agency: '교육부 · 한국연구재단(NRF)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-25',
        amount: '확인 필요',
        link: 'https://www.nrf.re.kr/biz/notice/view?menuNo=364&postNo=289030&bizNotGubn=notice',
        note: 'NRF 앵커협력총괄팀 12-24 11:05 안내. 초광역 단위 대학-기업 협의체. 가신청 ~2027-01-07 17:00(지자체→교육부·재단 전자공문), 본신청 ~2027-01-25 17:00(온라인 시스템·현장 우편 일괄).'
      },
      {
        id: 'pr-0125-ai-computing-ops',
        title: '2027년도「AI컴퓨팅자원」 운영기관 모집 공고 (과기정통부 공고 제2026-1195호)',
        agency: '과학기술정보통신부 · 정보통신산업진흥원(NIPA)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-25',
        amount: '총 3,870억 원(VAT 포함) — 공급사·운영기관 3,845억 원 내외(GPU 약 6,000장) + 운영기관 25억 원 이내',
        link: 'https://www.msit.go.kr/bbs/view.do?sCode=user&mId=311&mPid=121&bbsSeqNo=100&nttSeqNo=3186936',
        note: '공고 2026-12-24(제2026-1195호·NIPA 사업공고 17056). 공고 12-24 ~ 2027-01-25 15:00, 접수 2027-01-14 ~ 2027-01-25 15:00(NIPA 사업관리시스템 전산접수·총괄책임자 로그인). 신청자격: 비영리기관·협단체(컨소시엄 가능). 사업기간 협약일~2027-12-31. 산·학·연 AI 연구개발용 연산자원 지원 운영기관 선발. 문의 NIPA 043-931-5761.'
      },
      {
        id: 'pr-0125-watertech-scaleup',
        title: '2027년 물기술 사업화 지원사업(도약기) 모집 공고',
        agency: '기후에너지환경부 · 국가물산업클러스터(한국환경공단)',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-25',
        amount: '4개사 · 기업당 1차년도 최대 3억 원, 2~5차년도 최대 5억 원/년(최대 5년 23억 원, 기술개발·사업화 비용 최대 70% 지원)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128545',
        note: '공고 2026-12-24. 접수 2026-12-24 ~ 2027-01-25 18:00, e나라도움 온라인 접수. 대상: 물기술 관련 사업 이력 7년 이상·매출 50억 원 이상 또는 종업원 20명 이상·국내 생산 공장 보유 물기업, TRL 7 이상·물산업 소부장 14개 핵심품목 해당. 문의 국가물산업클러스터사업단 053-601-6042·6043. 공고문 원문 확인.'
      },
      {
        id: 'pr-0126-vaccine-sandan',
        title: '2027년도 제1차 백신실용화기술개발사업단 신규지원 대상과제 공고',
        agency: '보건복지부 · 한국보건산업진흥원(백신실용화기술개발사업단)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-26',
        amount: '확인 필요 (공고문·RFP 첨부)',
        link: 'https://kaiba.kiam.kr/policy/21165',
        note: '백신실용화기술개발사업단 공고 제2027-001호(12-28). 접수 2026-12-28 ~ 2027-01-26 15:00(IRIS; 연구책임자 제출·기관 승인 완료 필수). 품목지정공모 — 1.미래대응·미해결, 2.백신기반기술. K-AIBA 카드상 신청 대상은 연구소로 표기(대학 신청 가능 여부는 공고문 확인 필요).'
      },
      {
        id: 'pr-0126-agri-bioresource-ops',
        title: '2027년 농업생명자원국가관리기관 운영과제 공고 및 협약',
        agency: '농촌진흥청',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-26',
        amount: '15과제 (농업생명자원 관리기관 대상)',
        link: 'https://kaiba.kiam.kr/policy/21169',
        note: '농촌진흥청 공고 제2026-314호(12-28). 접수 2026-12-28 ~ 2027-01-26(IRIS), 지정공모. 농업생명자원 관리기관 대상 15과제 — 종자자원 증식·보존, 영양체·곤충·가축 자원 현지 내 보존, 미생물 특성평가 등. K-AIBA 21169 원문 확인.'
      },
      {
        id: 'pr-0126-dementia-medtech',
        title: '2027년도 치매의료기술연구개발사업 1차 신규과제 공모',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-26',
        amount: '총 49.5억 원 (6개 과제 내외 · 당해 13.5억, 1차년 2.25억)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025797&ancmPrg=ancmIng',
        note: '공고 제2026-1192호(12-24). 접수 12-24 ~ 2027-01-26(IRIS; 연구책임자 01-25 18:00, 기관 승인 01-26 18:00). RFP 1건 — AI·융합기술 기반 치매 신규타겟·바이오마커·유효 선도물질 발굴. 2027-04-01~2029-12-31(2년 9개월). 복지부 치매사업과 중복 신청 제한.'
      },
      {
        id: 'pr-0126-cmc-modality',
        title: '2027년도 첨단모달리티 CMC 기반기술 개발 및 활용지원 사업 신규과제 제1차 공모',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-26',
        amount: '총 152억 원 (1개 내외 · 5년, 1차년 9개월 24억)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025757&ancmPrg=ancmIng',
        note: '공고 제2026-1191호(12-24). 접수 12-24 ~ 2027-01-26 18:00. RFP 2027-신약-01-분야공모-05, 일반연구개발 1개 내외. 주관연구개발기관은 공동연구개발기관 필수 구성. 3+2(4년 9개월), 2~5차년 각 32억 원 내외.'
      },
      {
        id: 'pr-0126-bio-medtech',
        title: '2027년도 바이오·의료기술개발 사업 신규과제 제1차 공모',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-26',
        amount: '과제별 상이 (신약·차세대바이오·뇌·첨단의공학 등 다수 RFP)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025683&ancmPrg=ancmIng',
        note: '공고 제2026-1193호(12-24). 접수 12-24 ~ 2027-01-26(IRIS; 연구책임자 01-25 18:00). 다수 RFP(신약·차세대바이오·뇌·첨단의공학, 감염병·AI바이오·첨단GW 등). 과제별 규모는 집계원별 수치 차이(STEP G·Pensiv) — RFP 원문 확인 필요. 당해 9개월(2027.4~12) 포함.'
      },
      {
        id: 'pr-0126-gmep-operator',
        title: '2027년 투자연계형 글로벌 액셀러레이팅(GMEP) 주관기관 모집 공고',
        agency: '중소벤처기업부 · 창업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-26',
        amount: '운영비 5억 원(500백만 원) 등 — 공고문 참조',
        link: 'https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?schM=view&pbancSn=180048',
        note: '중소벤처기업부 공고 제2026-711호(12-30). 접수 2026-12-30 18:10 ~ 2027-01-26 16:00, 온라인 접수(K-Startup 180048). 대상: 창업기업 해외 투자유치·현지 실증(PoC) 등을 지원할 전문성·수행역량을 보유한 기관(기업). 선정절차 요건검토·서류평가·발표평가. 문의 창업진흥원 글로벌확산실 02-2039-1686·1652.'
      },
      {
        id: 'pr-0127-medical-device',
        title: '2027년 국산의료기기 사용자(의료기관) 임상평가 지원 사업',
        agency: '보건복지부 · 한국보건산업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-27',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128375',
        note: '접수 12-09 ~ 2027-01-27. 국내 의료기기 제조기업(주관) + 임상평가가 가능한 의료기관 참여 — 대학병원·보건의료 분야 산학협력 연결 검토.'
      },
      {
        id: 'pr-0127-mrna-antibody',
        title: '2027년도 미래감염병 mRNA항체치료제 개발지원사업 신규지원 대상과제 공고',
        agency: '질병관리청 국립보건연구원 · 한국보건산업진흥원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-27',
        amount: '확인 필요 (공고문·RFP) — RFP 2건(최우선 바이러스 mRNA항체치료제 생산 및 임상평가 지원 / 신변종 mRNA 항체전략자원 뱅킹화)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025677&ancmPrg=ancmPre',
        note: '질병관리청 국립보건연구원 공고 제2026-625호(12-28). 접수 2027-01-08 ~ 2027-01-27 14:00(IRIS 전산입력·제출완료 필수, 마감 후 접수·전자인증 불가). RFP 1-1. 담당 043-713-8714·8712.'
      },
      {
        id: 'pr-0128-minmil-dualuse',
        title: '2027년 착수 민·군겸용기술개발사업 주관연구개발기관 선정 공고',
        agency: '산업통상부 · 민군협력진흥원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-28',
        amount: '확인 필요 (공고문) — 4개 과제',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128552',
        note: '산업통상부 공고 제2026-789호(12-24). 접수 2026-12-22 ~ 2027-01-28, 온라인 접수 후 우편·방문 제출(민군협력진흥원). 신청 대상: 국가연구개발혁신법상 연구개발기관(기업마당 지원대상 표기 중소기업). 과제: 대대급 엣지클라우드 기반 통합 COP 전술 지휘통제 플랫폼 / 대대급 실시간 방호(방공·화생방) 의사결정지원 / 고도자율 AI 기반 다목적 수송용 군집드론 / 통신·정찰 드론용 국산 SoC 기반 차세대 FCC·통신모뎀. 문의 042-607-6045.'
      },
      {
        id: 'pr-0128-ai-port-safety',
        title: '2027년 AI 기반 항만 안전관리 플랫폼 개발 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-28',
        amount: '확인 필요 (공고문·IRIS) — AI기반 항만안전관리플랫폼개발 2027 1과제',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025737&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1625호(공고일 12-24). 접수 2027-01-14 ~ 2027-01-28(IRIS). 지정공모. 담당 이미영 02-3460-4000. 기업마당 PBLN_128559(12-28 등록)와 같은 공고 — 통합 1건.'
      },
      {
        id: 'pr-0128-nrf-research-living',
        title: '2027년 이공계 연구생활장려금 지원 사업 신규과제 공고',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-28',
        amount: '사업금액 3,052,000,000원(30.52억 원) — 기관(대학) 단위 신청, 개인 신청 불가',
        link: 'https://www.nrf.re.kr/biz/notice/view?menuNo=362&postNo=289262&bizNotGubn=guide',
        note: '과학기술정보통신부 공고 제2026-1198호(등록 2026-12-29 16:00). 신청 2027-01-12 09:00 ~ 2027-01-28 18:00, IRIS 접수(접수 전 필수 이행사항 사전 점검). 1단계(2025~2027) 신규대학 선정을 위한 마지막 공모. 대학별 지원 단가·선정 규모는 공고문(hwpx) 확인 필요. 문의 NRF 인재양성사업팀 송재문 042-869-6456·권혜정 6452.'
      },
      {
        id: 'pr-0128-medical-site-infection',
        title: '2027년도 제1차 의료현장감염대응역량고도화기술개발(R&D)사업 신규지원 대상과제 공고',
        agency: '보건복지부 · 한국보건산업진흥원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-28',
        amount: '확인 필요 (공고문·RFP) — RFP 2건: 구급차량 내 공기정화 및 감염관리 시스템 개발 / 감염(의심) 환자용 진료도구 실증 및 실용화',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025997&ancmPrg=ancmPre',
        note: '보건복지부·한국보건산업진흥원(공고 2026-12-30, IRIS 025997). 접수 2026-12-30 ~ 2027-01-28, IRIS. 세부과제(RFP): 구급차량 내 공기정화·감염관리 시스템, 감염(의심) 환자용 진료도구 실증·실용화. 담당 김현진 043-713-8676. 세부 예산·지원규모는 공고문(hwpx) 확인 필요.'
      },
      {
        id: 'pr-0129-ktalpha',
        title: 'KT알파 쇼핑과 함께하는 가치·같이 방송 참여기업 모집',
        agency: '한국사회적기업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-01-29',
        amount: '확인 필요',
        link: 'https://www.goyang.go.kr/jobs/cmpnSprt/BD_bizInfoView.do?page=1',
        note: '접수 12-08 ~ 2027-01-29. 사회적기업 판로(방송 판매) 지원 — 방송 참여 조건·제품 요건은 공고문 확인.'
      },
      {
        id: 'pr-0129-ai-maritime-safety',
        title: '2027년도 AI 기반 해사안전 재난·재해 관리시스템 구축사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-29',
        amount: '확인 필요 (공고문·IRIS) — 2과제: AI기반 차세대 해양수산 상황관리체계 구축 / 해사안전 특화 통합 AI 플랫폼 구축',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025680&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1618호(12-28). 접수 2027-01-15 ~ 2027-01-29(IRIS), 지정공모. 담당 김수원 02-3460-0335.'
      },
      {
        id: 'pr-0129-green-tech-overseas',
        title: '2027년 녹색기술 해외 현지실증 지원사업 신규과제 모집 공고(자유공모)',
        agency: '기후에너지환경부 · 한국환경산업기술원(KEITI)',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-29',
        amount: '과제당 최대 5억 원 정부보조금',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128565',
        note: '기업마당 12-29 등록(PBLN_128565). 신청 2027-01-11 ~ 2027-01-29, e나라도움 온라인 접수. 대상: 녹색기술을 보유한 해외 진출 희망 국내 중소·중견기업(환경산업체) — 대학 단독 신청 대상 아님. 현지조사·분석, 파일럿 설계·제작, 운반·설치·운영·홍보, 현지 활동비 등 지원. 문의 한국환경산업기술원 환경산업처 해외사업실 032-540-2178·2181·2186·2189.'
      },
      {
        id: 'pr-0131-power-semi',
        title: '전력반도체 특화단지 테스트베드 수요조사 (기간 연장)',
        agency: '부산테크노파크',
        cat: '과제',
        type: '지자체',
        deadline: '2027-01-31',
        amount: '수요조사',
        link: 'https://www.btp.or.kr/kor/CMS/Board/Board.do?mCode=MN013',
        note: '기간 연장 ~2027-01-31. 전력반도체 특화단지 테스트베드 수요조사.'
      },
      {
        id: 'pr-0131-ocean-rnd',
        title: '2027년도 해양수산연구개발사업 신규과제 통합공고',
        agency: '해양수산부 · 해양수산과학기술진흥원',
        cat: '과제',
        type: '정부',
        deadline: '2027-01-31',
        amount: '25개 사업 37개 과제 · 898.18억 원 이내',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128371',
        note: '12-14 등록. 지금은 사전 공고(예고) 단계이고 접수는 세부사업별로 다릅니다 — IRIS 접수, 마감은 IRIS 공고문으로 재확인 필요. 국가연구개발혁신법 제2조3호·해양수산과학기술육성법 제8조1항 해당 기관. 주관·공동·위탁기관을 모두 다른 기관으로 구성해야 해 대학은 공동·위탁 참여 검토. 그린란드 빙하·북극해·해양환경·해양생명자원·블루카본·스마트수산물 유통·항만 안전·자율하역 등.'
      },
      {
        id: 'pr-0201-bluecarbon-2027',
        title: '2027년 신규 블루카본(갯벌, 해조류, 조하대퇴적물 등) 산정 고도화 및 활용기술 개발 사업 신규과제 선정계획 공고',
        agency: '기후에너지환경부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 — 예산서 기준 총 450억 원(2027~2031)·2027년 24억 원 (공고문 원문 미열람)',
        link: 'https://kaiba.kiam.kr/policy/21164',
        note: 'IRIS 공고번호 KS_2026_007(공고일 12-28). 접수 2026-12-28 ~ 2027-02-01(IRIS), 지정공모, 신청 대상 연구소·대학·기업. 비식생 갯벌·조하대퇴적물·해조류 등 신규 블루카본 3종의 탄소저장 메커니즘·흡수계수·산정 방법론 개발. 규모(450억·24억)는 나라예산한눈에·해양수산부 통합공고(12-15) 교차 확인, 공고문 원문(hwpx) 미열람. 해양수산연구개발사업 통합공고(pr-0131-ocean-rnd)와는 별도 공고.'
      },
      {
        id: 'pr-0201-mulgim-storage',
        title: '2027년도 물김 생산성 평가 및 장기저장 기술개발 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·IRIS)',
        link: 'https://kaiba.kiam.kr/policy/21166',
        note: '해양수산부 공고 제2026-1611호. 접수 2027-01-07 ~ 2027-02-01(IRIS), 지정공모, 신청 대상 연구소·대학·기업. 공고문 표기 공고일 12-21, K-AIBA 공고일 12-28.'
      },
      {
        id: 'pr-0201-shark-nanobody',
        title: '2027년 연골어류 나노바디 활용 정밀 타겟팅 소재 기술 개발 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·IRIS)',
        link: 'https://kaiba.kiam.kr/policy/21167',
        note: 'IRIS 공고번호 KS_2026_006(공고일 12-28). 접수 2027-01-07 ~ 2027-02-01(IRIS), 지정공모, 신청 대상 대학·연구소·기업. 공고문 원문 표기 공고일 12-28.'
      },
      {
        id: 'pr-0201-deu-language-ops-bid',
        title: '[동의대] 제2026-32호 외국어 및 한국어 비정규과정 위탁운영 사업자 선정 입찰공고',
        agency: '동의대학교 구매팀',
        cat: '입찰',
        type: '교내',
        deadline: '2027-02-01',
        amount: '확인 필요',
        link: 'https://www.deu.ac.kr/www/deu-bids.do?mode=view&articleNo=514663',
        note: '12-21 공고, 입찰 마감 2027-02-01 10:00. 제한(총액)경쟁입찰, 협상에 의한 계약. 사업설명회 2027-01-05 14:00(성파글로벌관 209호), 제안서평가 2027-02-02 14:00(본관 2층 회의실). 나라장터·학교 홈페이지 공고.'
      },
      {
        id: 'pr-0201-marine-microplastic',
        title: '2027년도 해양 미세플라스틱 오염 및 생태위해성 통합 관리기술 개발사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·IRIS) — 2과제: 미세플라스틱 해양 발생원인 인벤토리 구축 및 오염평가 기술 고도화 / 해양 미세플라스틱 다중영향 진단 및 중장기 영향평가',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025937&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1631호(12-28). 접수 2027-01-07 ~ 2027-02-01(IRIS), 지정공모. 담당 김은송 02-3460-0314. 비즈알리미 202836에도 게시.'
      },
      {
        id: 'pr-0201-marine-biotoxin',
        title: '2027년도 해양 생물독 생산 및 기능성 활용 기술개발 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·IRIS) — 해양생물 고유특성 생체고분자 소재 기반 습윤환경 지속성 유효물질 전달시스템 실용화 기술개발',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025918&ancmPrg=ancmPre',
        note: '공고번호 제2026-1621호. IRIS 공고일자 12-28(공고문 표기 12-23). 접수 2027-01-07 ~ 2027-02-01(IRIS), 지정공모. 담당 최선미 02-3460-0312.'
      },
      {
        id: 'pr-0201-coastal-marine-litter',
        title: '2027년도 「연안·하구유입 해양쓰레기 확산방지 및 통합관리 기술개발」 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·IRIS)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025917&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1630호(12-28). 접수 2027-01-11 ~ 2027-02-01(IRIS), 지정공모. 담당 김은송 02-3460-0314.'
      },
      {
        id: 'pr-0201-biodata-material-ai',
        title: '2027년 AI기반 바이오데이터·소재통합·활용지원 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·IRIS) — 2과제: K-BDS 기반 바이오데이터 전주기 운영 서비스 활용지원 / 바이오소재 클러스터 운영',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025577&ancmPrg=ancmPre',
        note: 'IRIS 공고번호 KS_2026_003(공고일 12-28). 접수 2027-01-07 ~ 2027-02-01(IRIS), 지정공모. 공고문 원문 표기가 해양수산부 공고 제2026-000호·2026년도로 되어 있어 IRIS 목록(KS_2026_003·2027년)과 불일치 — 원문 확인 필요. 담당 이수현 02-3460-0315. 기후에너지환경부 KE_2026_003(025658, 기존 시드)과는 다른 사업.'
      },
      {
        id: 'pr-0201-fishery-physical-ai',
        title: '2027년도 수산물 스마트가공 고도화를 위한 Physical AI 적용 기술개발 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·IRIS)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025977&ancmPrg=ancmPre',
        note: 'IRIS 025977(공고 2026-12-30, KS_2026_003). 접수 2027-01-07 ~ 2027-02-01, IRIS. 담당 정동민 02-3460-0327. 세부과제·예산은 공고문 확인 필요.'
      },
      {
        id: 'pr-0201-marine-ecosystem-monitor',
        title: '2027년도 해양생태계 신속 관측 및 정밀 진단 기술 개발 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·IRIS)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025981&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1642호(공고 2026-12-29, IRIS 025981). 접수 2027-01-07 ~ 2027-02-01, IRIS. 담당 김은송 02-3460-0314. 세부과제·예산은 공고문 확인 필요.'
      },
      {
        id: 'pr-0201-open-collab-trl-jump',
        title: '2027년도 개방협력형기술개발(R&D)(기술이전사업화) TRL점프업 과제 상반기 시행계획 공고',
        agency: '중소벤처기업부 · 중소기업기술정보진흥원(TIPA)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·RFP)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025837&ancmPrg=ancmPre',
        note: '중소벤처기업부 공고 제2026-699호(12-29, IRIS 025837). 접수 2027-01-18 ~ 2027-02-01 18:00, IRIS. 공공연구기관으로부터 기술이전 예정확인서(공고일 2026-12-29 이후 작성분)를 받은 중소기업만 신청 가능 — 대학 단독 신청 대상 아님. 지정공모(RFP). 담당 김종갑 044-300-0653.'
      },
      {
        id: 'pr-0201-open-collab-tech-transfer',
        title: '2027년도 개방협력형기술개발(R&D)(기술이전사업화) 기술이전사업화 과제 상반기 시행계획 공고',
        agency: '중소벤처기업부 · 중소기업기술정보진흥원(TIPA)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025637&ancmPrg=ancmPre',
        note: '중소벤처기업부 공고 제2026-699호(12-29, IRIS 025637). 접수 2027-01-18 ~ 2027-02-01 18:00, IRIS. 공공연구기관으로부터 기술이전 예정확인서(공고일 2026-12-29 이후 작성분)를 받은 중소기업만 신청 가능 — 대학 단독 신청 대상 아님. 담당 김종갑 044-300-0653.'
      },
      {
        id: 'pr-0201-open-collab-overseas-demand',
        title: '2027년도 개방협력형기술개발(R&D)(구매연계·상생협력) 구매연계-해외수요처 과제 상반기 시행계획 공고',
        agency: '중소벤처기업부 · 중소기업기술정보진흥원(TIPA)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025597&ancmPrg=ancmPre',
        note: '중소벤처기업부 공고 제2026-699호(12-29, IRIS 025597). 접수 2027-01-18 ~ 2027-02-01 18:00, IRIS. 해외수요처로부터 구매동의서 또는 구매계약서를 받은 중소기업만 신청 가능 — 대학 단독 신청 대상 아님. 담당 김종갑 044-300-0653.'
      },
      {
        id: 'pr-0201-customs-border-safety',
        title: '2027년도 관세국경안전 현안대응 사업단 공모',
        agency: '과학기술정보통신부 · 관세청 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문·붙임)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=026037&ancmPrg=ancmIng',
        note: '과기정통부 공고 제2026-1197호·관세청 공고 제2026-182호(공고 2026-12-31, IRIS 026037). 접수 2027-01-18 ~ 2027-02-01(접수 미개시), IRIS. 「관세행정 현장맞춤형 기술개발 2.0」 현안대응형 사업단 공모. 담당 배성렬 042-869-7792.'
      },
      {
        id: 'pr-0201-kasa-explore-rnd',
        title: '2027년도 신규프로젝트 탐색연구 사업 신규과제 1차 공고',
        agency: '우주항공청',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-01',
        amount: '확인 필요 (공고문)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025920&ancmPrg=ancmIng',
        note: '우주항공청 공고 제2026-0134호(공고 2026-12-31, IRIS 025920). 접수 2027-01-18 ~ 2027-02-01(접수 미개시), IRIS. 담당 신동윤 055-856-5018·한철희 055-856-5016. 예산·과제 수 확인 필요.'
      },
      {
        id: 'pr-0202-kr-es-energy-1214',
        title: '2027년 한-스페인 에너지 국제공동연구사업 신규지원대상 연구개발과제',
        agency: '기후에너지환경부 · 한국에너지기술평가원(KETEP)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-02',
        amount: '총 15억 원 내외 (1차년도 2.5억 원) · 1개 과제 · 36개월 이내',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=024937',
        note: '기후에너지환경부 공고 제2026-1064호. 접수 2026-12-03 ~ 2027-02-02 18:00(IRIS). 재생에너지(태양광·풍력)·수소·전력계통, 기업 참여 필수, 스페인 CDTI에 같은 과제를 동시 신청해야 접수 인정. 대학은 참여기관으로 가능(기술료 징수). 영문 공고문 별첨.'
      },
      {
        id: 'pr-0202-defense-parts-6th',
        title: '2026년 6차 무기체계 부품국산화개발 지원사업 연구개발기관 모집',
        agency: '방위사업청 · 국방기술진흥연구소(KRIT)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-02',
        amount: '핵심부품 9개 · 전략부품 4개 과제 (과제별 상이)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128458',
        note: '접수 2026-12-16 ~ 2027-02-02(국방기술진흥연구소 PMS 온라인). 핵심부품·전략부품 국산화 연구개발비 지원·구매 보장 — 핵심부품은 중소기업 기본(중견·대기업은 명시 과제만), 대학 등 비영리기관은 공동·위탁 참여 형태(공고문 확인). 사업설명회 2027-01-07 10:00 대전컨벤션센터. 문의 055-751-4825.'
      },
      {
        id: 'pr-0202-marine-strategic-minerals',
        title: '2027년도 해양 전략광물 정밀 자원량 평가 및 환경관리 기술 개발 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-02',
        amount: '확인 필요 (공고문·IRIS)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=026097&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1646호(공고 2026-12-29, IRIS 026097). 접수 2027-01-12 ~ 2027-02-02(접수 미개시), IRIS. 담당 김다희 02-3460-0305. 12-29·30 브리핑 미수록 확인분.'
      },
      {
        id: 'pr-0204-culture-leading-sandan',
        title: '2027년도 문화선도산단 후보지 선정 공모',
        agency: '한국산업단지공단(KICOx)',
        cat: '사업',
        type: '정부',
        deadline: '2027-02-04',
        amount: '확인 필요 (공고문)',
        link: 'https://www.kicox.or.kr/boardList/1016',
        note: 'KICOx 공지 2026-12-11. 접수 2026-12-11 ~ 2027-02-04. 대상: 광역·기초 지자체, 산업단지 관리기관 등. 접수 방법: 전자문서·이메일. KICOx 공지사항 목록 링크이며 세부 규모·조건은 공고문 확인 필요(K-AIBA 21159 목록 기준). KICOx는 부산 서부산스마트밸리 노후공장 청년친화 리뉴얼사업(문화선도산단)도 운영 중.'
      },
      {
        id: 'pr-0205-arctic-route-propulsion',
        title: '2027년도 북극항로 운항선 추진발전시스템의 안전환경 기술개발 및 실증사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-05',
        amount: '확인 필요 (공고문·IRIS) — 2과제: 극지운항선 추진·발전시스템 실증 기술개발 및 실증지원체계 구축 / 극지환경대응 4행정 엔진 기반 추진·발전시스템 최적설계 및 운용안전 고도화',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025881&ancmPrg=ancmIng',
        note: '해양수산부 공고 제2026-1635호(12-28). 접수 2026-12-28 ~ 2027-02-05(IRIS 접수중), 지정공모. 담당 02-3460-0332.'
      },
      {
        id: 'pr-0205-arctic-frontier',
        title: '2027년도 북극해 현안대응 해빙-해양-해저환경변화 연구 사업 신규과제(북극 프론티어) 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-05',
        amount: '확인 필요 (공고문·IRIS) — 북극프론티어해역 정밀해저지질환경조사 및 전략자원 확보 기술개발 2027',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=026017&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1639호(공고 2026-12-29, IRIS 026017). 접수 2027-01-11 ~ 2027-02-05, IRIS. 담당 서훈화 02-3460-0308.'
      },
      {
        id: 'pr-0205-arctic-seaice',
        title: '2027년도 북극해 현안대응 해빙-해양-해저환경변화 연구 사업 신규과제(북극해빙 감소) 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-05',
        amount: '확인 필요 (공고문·IRIS) — 북극해빙감소에 따른 해빙-해양 변화 장기정밀감시·진단 기술개발 2027',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025999&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1640호(공고 2026-12-29, IRIS 025999). 접수 2027-01-11 ~ 2027-02-05, IRIS. 담당 서훈화 02-3460-0308.'
      },
      {
        id: 'pr-0205-intelligent-ocean-obs',
        title: '2027년도 기후위기 극복을 위한 지능형 대양관측 및 예측연구 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-05',
        amount: '200억 원 이내 (당해 20억 원 이내) · 4년 9개월 이내 (당해 9개월 이내) — 북서태평양 기후위기 대응 지능형 관측 및 미래전망 연구 1과제',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025998&ancmPrg=ancmPre',
        note: 'IRIS 025998(KS_2026_007, 공고 2026-12-29). 접수 2027-01-11 ~ 2027-02-05, IRIS. 지정공모 — 제안요구서(RFP)에 작성된 과제명으로 계획서 작성·신청. 담당 한선영 02-3460-0304.'
      },
      {
        id: 'pr-0205-greenland-glacier',
        title: '2027년도 그린란드 빙하 변동 진단 및 기후변화 대응을 위한 원격탐사 연구사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-05',
        amount: '확인 필요 (공고문·IRIS) — 그린란드빙하 관측 AI 기반 기술개발 2027',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025980&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1637호(공고 2026-12-29, IRIS 025980). 접수 2027-01-11 ~ 2027-02-05, IRIS. 담당 김태림 02-3460-4000.'
      },
      {
        id: 'pr-0205-ross-sea-protected',
        title: '2027년도 해양환경 변화에 따른 로스해 해양보호구역의 생태계 반응 연구 사업 신규과제 선정계획 공고',
        agency: '해양수산부 · 해양수산과학기술진흥원(KIMST)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-05',
        amount: '확인 필요 (공고문·IRIS)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025979&ancmPrg=ancmPre',
        note: '해양수산부 공고 제2026-1641호(공고 2026-12-29, IRIS 025979). 접수 2027-01-11 ~ 2027-02-05, IRIS. 담당 김태림 02-3460-4000.'
      },
      {
        id: 'pr-0205-global-edu-program',
        title: '2027년 첨단분야 글로벌 교육과정 프로그램 참여 모집 공고',
        agency: '교육부 · 한국산업기술진흥원(KIAT)',
        cat: '사업',
        type: '정부',
        deadline: '2027-02-05',
        amount: '학생 120명 내외 (첨단산업 인재양성 부트캠프·특성화대학 재학생 2학년 이상) — 해외 대학(Purdue·Toronto) 2~4주 교육·기숙사 제공(비자·보험료 학생 부담)',
        link: 'https://stepg.kr/postings/3280839',
        note: '교육부 공고 제2026-473호(공고 2026-12-28)·한국산업기술진흥원(KIAT) 주관. 접수 2027-01-13 ~ 2027-02-05. 대상: 2026년까지 선정된 첨단산업 인재양성 부트캠프·특성화대학 참여 재학생(2학년 이상, 부트캠프는 중급 이상 이수자). 사업단 추천 → 면접. Purdue University·University of Toronto 반도체·AI 실험실습·PBL. 문의 KIAT 02-6009-3291.'
      },
      {
        id: 'pr-0212-nrl20',
        title: '2027년도 국가연구소(NRL2.0) 사업 신규과제 공모',
        agency: '과학기술정보통신부 · 교육부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-12',
        amount: '연 100억 원 이내 × 10년(3+4+3) · 신규 3개 내외(비수도권 1개 이상)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025777&ancmPrg=ancmPre',
        note: '공고 제2026-1186호 · 교육부 제2026-474호(12-23). 접수 2027-01-12 09:00 ~ 02-11 18:00(연구책임자), 기관 승인 02-12 18:00. 고등교육법 제2조 대학 소속 KCI 등록 이공분야 대학부설연구소(특별법 대학 제외, 국립대학법인 포함) — 대학별 최대 2개 신청·1개 선정. 기존 국가연구소·G-LAMP·글로컬랩·대학중점연구소 수행 연구소는 신청 불가. 문의 NRF 042-869-6821.'
      },
      {
        id: 'pr-0215-open-collab-winwin',
        title: '2027년도 개방협력형기술개발(R&D)(구매연계·상생협력) 상생협력 과제 상반기 시행계획 수정공고',
        agency: '중소벤처기업부 · 중소기업기술정보진흥원(TIPA)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-15',
        amount: '확인 필요 (공고문)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025598&ancmPrg=ancmPre',
        note: '중소벤처기업부 공고 제2026-699호(12-29 수정공고, IRIS 025598). 접수 2027-01-18 ~ 2027-02-15 18:00, IRIS. 투자기업(대기업·중견기업·공공기관 등)의 투자동의서를 받은 중소기업만 신청 가능 — 대학 단독 신청 대상 아님. 담당 김종갑 044-300-0653.'
      },
      {
        id: 'pr-0218-nrf-frc-x',
        title: '2027년도 미래연구센터(FRC-X) 신규과제 공모',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-18',
        amount: '집단연구 총 4,693억 원 · 신규 142과제 중 미래연구센터 19과제(FRC-X 포함) — 7년·연 15~22억 원',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025557&ancmPrg=ancmPre',
        note: '공고 제2026-1180호(12-21, IRIS 025557). 접수 2027-02-02 ~ 2027-02-18(IRIS 미개시) — FRC-M/R/E/S(02-25~03-11)와 별도 공고·일정. 담당 미래연구센터 김별희 042-869-6826. 같은 공고의 FRC-M/R/E/S·기초연구실(혁신형·심화형)은 pr-0311-msit-group-research 참조.'
      },
      {
        id: 'pr-0222-distributed-energy',
        title: '2026년 3차 AI 기반 분산에너지 특화지역 지원 사업 공고',
        agency: '기후에너지환경부 · 한국에너지공단',
        cat: '사업',
        type: '정부',
        deadline: '2027-02-22',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128540',
        note: '기업마당 12-24 등록(기술). 접수 2027-02-10 ~ 2027-02-22. 기업마당 개별 상세 페이지 타임아웃으로 세부 내용은 원문 확인 필요(pblancId는 목록 순서 추정 매핑).'
      },
      {
        id: 'pr-0129-healthcare-tech-1st',
        title: '2027년도 제1차 보건의료기술 연구개발사업 신규지원 대상과제 통합공고',
        agency: '보건복지부 · 한국보건산업진흥원',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-25',
        amount: '확인 필요 (RFP별 지원규모 미확인) — 18개 사업·RFP 다수(1-1~18-1)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025697&ancmPrg=ancmIng',
        note: '보건복지부공고 제2026-1058호(공고 2026-12-30, IRIS 025697). IRIS 목록 접수 2026-12-30 ~ 2027-02-25, 과제 신청(시스템 입력) 2027-01-07 예정. RFP별 연구책임자 전산입력 마감 — RFP 15-1(최고급 해외인재 유치(바이오), 02-25 14:00)을 제외한 모든 사업은 2027-01-29 14:00(마감일 14:00까지 전산입력·제출서류 업로드 제출완료 원칙). 주요 RFP: 1-1 AI 기반 지역 의료수요 예측·재난 대응, 2-1 K-신약개발 플랫폼 고도화, 3-1 감염병 예방·치료(의료현장 맞춤형 진단), 3-2 미해결 치료제 도전, 4-1 구조기반 AI 신약개발, 5-1 제약바이오 CRDMO 육성, 6-1 글로벌 의사과학자 양성, 7-1·7-2 바이오 인공조직, 8-1 바이오분야 국내 우수인재 유치, 9-1 보건의료 R&D 핵심기술 Early Boost, 10-1 아동·청소년 디지털과의존 진단·치료, 11-1 연구중심병원 도약지원(C-LINK), 12-1·12-2 유전자·RNA·후성유전체 편집기술 유전자치료제, 13-1 이식형 의료기기 MRI 적합·안전성 평가, 14-1 첨단재생의료 공용생산 인프라, 14-2 유전자치료제 임상시료 생산, 16-1~16-3 치매의료기술, 17-1·17-2 치의학 혁신, 18-1 항노화·역노화 재생의료. 문의 043-713-8832 등.'
      },
      {
        id: 'pr-0226-env-tech',
        title: '2027년도 환경기술개발사업 신규과제 추진계획 수정 공고',
        agency: '기후에너지환경부 · 한국환경산업기술원(KEITI)',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-26',
        amount: '총 442억 원 · 40개 신규과제 (18개 사업)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025417',
        note: '기후에너지환경부 공고 제2026-1129호 → 12-29 수정공고 제2026-1178호(IRIS 025417). 접수 2026-12-18 ~ 2027-02-26 — 대부분 과제는 2027-01-18 15:00 마감, 환경R&D 사업화 촉진 과제만 2027-02-26 15:00. 자유·지정·품목지정, 대학 신청 가능 — 탄소중립 18과제(약 173억)·물관리 7과제(64억)·순환경제 11과제(175억)·환경보건·화학안전 4과제(30억). IRIS 접수. 수정공고 변경 내용은 공고문 본문이 이미지로만 게시돼 확인 불가(확인 필요).'
      },
      {
        id: 'pr-0228-mafra-rnd-plan',
        title: '2027년 농림축산식품부 연구개발사업 시행계획 통합공고',
        agency: '농림축산식품부 · 농림식품기술기획평가원',
        cat: '과제',
        type: '정부',
        deadline: '2027-02-28',
        amount: '확인 필요 (공고문)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128596',
        note: '기업마당 128596(12-30 등록). 접수 2027-01-04 ~ 2027-02-28. 농식품부 소관 2027년 R&D 시행계획 통합공고. 세부 과제·예산은 원문 공고문 확인 필요(기업마당 상세 조회 불가).'
      },
      {
        id: 'pr-0307-nrf-austria',
        title: '[NRF] 2027년도 한-오스트리아 협력기반조성사업 신규과제 사전공고',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-03-07',
        amount: '확인 필요 (사전공고)',
        link: 'https://nexusb.net/resources/agency/nrf/',
        note: '접수 12-15 ~ 2027-03-07. 사전공고(과제 신청 아님) — 세부 규모·일정은 원문 확인. 링크는 전국대학연구관리협의회(NEXUSB) NRF 공고 게시판.'
      },
      {
        id: 'pr-0311-msit-group-research',
        title: '2027년도 과학기술정보통신부 기초연구사업(집단연구) 신규과제 공모',
        agency: '과학기술정보통신부 · 한국연구재단(NRF)',
        cat: '과제',
        type: '정부',
        deadline: '2027-03-11',
        amount: '집단연구 총 4,693억 원 · 신규 142과제 (미래연구센터 19·기초연구실 120)',
        link: 'https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=025561&ancmPrg=ancmPre',
        note: '공고 제2026-1180호(12-21). 접수 2027-02-25 ~ 03-11(IRIS 미개시) — 미래연구센터 FRC-M/R/E/S 신규 19개(7년·연 15~22억)와 기초연구실 심화형 84·혁신형 36(3년·연 최대 5억, 심화형 지역대학 30% 이상). 트랙별 IRIS 공고로 따로 접수(FRC-R 025561·기초연구실 혁신형 025538·심화형 025537). FRC-X(025557)는 접수 2027-02-02~02-18 별도 공고(pr-0218-nrf-frc-x). 링크는 FRC-R 공고. K-AIBA 21152는 같은 공고를 국가연구소(NRL2.0) 접수 2027-01-12~02-11로 표기(별도 항목 pr-0212-nrl20).'
      },
      {
        id: 'pr-0331-daegu-robot-rnd-planning',
        title: '[대구] 로봇 국가R&D 기획지원단 R&D 과제 발굴·기획 지원 공고',
        agency: '대구광역시 · 대구기계부품연구원',
        cat: '사업',
        type: '지자체',
        deadline: '2027-03-31',
        amount: '과제기획위원회 지원(4회 내외)·전문가활용비 기업당 4,500천 원, 기획기술 특허분석 지원',
        link: 'https://kaiba.kiam.kr/policy/21413',
        note: 'K-AIBA 21413·기업마당 128613(등록 2026-12-30). 접수 2026-12-31 ~ 2027-03-31(K-AIBA) / 기업마당은 예산 소진 시까지. 대상: 대구광역시에 본사·공장·연구소 등 사업장을 둔 기업(AI 로봇·로봇전환(모빌리티)·AI·SW 등). 이메일 접수 sol8348@dmi.re.kr. 문의 대구기계부품연구원 053-608-2076·2030.'
      },
      {
        id: 'pr-0630-miraenaeil-intern',
        title: '2027년 미래내일 일경험(인턴형) 참여기업 모집',
        agency: '고용노동부 · 한국경영혁신중소기업협회(메인비즈)',
        cat: '사업',
        type: '정부',
        deadline: '2027-06-30',
        amount: '기업 지원금 청년 1명당 50만 원(5만 원×10주) · 멘토비 37.5만 원 · 청년 인건비 최대 375만 원(주 25시간)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128496',
        note: '접수 2027-01-04 ~ 06-30. 고용보험 피보험자 20인 이상 전국 기업 — 경영·사무, 광고·마케팅, IT 직무 인턴 프로그램 전액 지원. 온라인 접수(메인비즈협회), 문의 02-2230-2197.'
      },
      {
        id: 'pr-1231-startup-integrated-2027',
        title: '2027년 중앙부처 및 지방정부 창업지원사업 통합공고',
        agency: '중소벤처기업부 · 창업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '2027-12-31',
        amount: '2027년 창업지원 예산 4조 6,943억 원 (521개 사업)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128529',
        note: '공고 제2026-693호(12-24). 세부사업별 접수 일정은 각 세부 공고 별도(K-Startup ~2027-12-31). K-AIBA 21155는 같은 공고를 접수 2026-12-23~12-31로 표기. 16개 중앙부처·96개 지자체 521개 사업, 신규 모집 3조 7,544억·503개 사업. 융자·보증 1조 8,255 / 사업화 1조 5,292 / R&D 8,929억 원. 교육부 신규(대학 창업교육 고도화 등 365억 원).'
      },
      /* ── 기한 미정 · 상시 ── */
      {
        id: 'pr-always-mssm-fund-2027',
        title: '2027년 중소기업 정책자금 융자계획 공고',
        agency: '중소벤처기업부 · 중소벤처기업진흥공단',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '융자 4조 2,506억 원 · 이차보전 1조 원 (기업당 60억 원 이내)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128512',
        note: '공고 제2026-686호(12-23). 신청 2027-01-04 ~ 예산 소진 시까지, 중진공 누리집 온라인 접수. 창업기업·성장기업·재도약·긴급경영안정·공급망 지원자금 — 직접융자·이차보전, 투·융자(성장공유형대출·투자조건부융자). 문의 1811-3655.'
      },
      {
        id: 'pr-always-yeongdo-sna',
        title: '[부산 영도구] 2027년 기획전시 「S.N.A. EXHIBITION 시리즈」 공모',
        agency: '부산광역시 영도구 (영도문화예술회관)',
        cat: '사업',
        type: '지자체',
        deadline: '',
        amount: '확인 필요 (전시 운영비 지원 — 전년 공모 200만 원 이내)',
        link: 'https://kaiba.kiam.kr/policy/21042',
        note: '공고 12-23. 접수 12-23 ~ 마감일 확인 필요(K-AIBA 상시 표기) — 전년 공모는 1월 초 마감. 영도문화예술회관 선유갤러리 기획전시 시리즈, 작가(개인) 대상. 원문·일정은 영도구 공지사항 확인.'
      },
      {
        id: 'pr-always-yeongdo-onstage',
        title: '[부산 영도구] 2027 수요상설 onStage 공모',
        agency: '부산광역시 영도구 (영도문화예술회관)',
        cat: '사업',
        type: '지자체',
        deadline: '',
        amount: '확인 필요 (영도문화예술회관 수요상설공연 — 공연팀당 200만 원 이내, 1차 공모 기준)',
        link: 'https://kaiba.kiam.kr/policy/21107',
        note: '영도구 고시공고(12-24). K-AIBA 상세는 접수 2026-12-24 ~ 상시, 목록에는 마감일 확인 필요로 표시. 영도문화예술회관 수요상설공연 onStage — 공연예술 단체·개인·기획사 대상(공연 70분 이상, 부산·영도·청년 우대), 선정 10팀·공연당 200만 원 이내, 공연 2027년 3~12월(2026-11월 1차 공모 기준). 1차 공모는 11-27 마감했고 12-24에 새로 게시됨 — 영도구·회관 원문 확인 필요.'
      },
      {
        id: 'pr-always-yeongdo-subsidy-2027',
        title: '2027년 부산광역시 영도구 지방보조금 지원사업 시행 공고',
        agency: '부산광역시 영도구',
        cat: '사업',
        type: '지자체',
        deadline: '',
        amount: '확인 필요 (영도구 원문)',
        link: 'https://kaiba.kiam.kr/policy/21214',
        note: '영도구 고시공고(12-28). K-AIBA에는 접수 2026-12-28 ~ 상시로 표기되고 마감일은 수집 자료에 없음 — 공고 원문 확인 필요. 신청 대상: 기관·소상공인·기업 표기. K-AIBA 수집 본문에는 영도구 홈페이지 메뉴 문구만 있어 지원내용 미확인.'
      },
      {
        id: 'pr-always-vocedu-innovation-district',
        title: '2027년 직업교육 혁신지구 사업 공모 계획 공고',
        agency: '교육부',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '확인 필요 (공고문 첨부)',
        link: 'https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=72761&boardSeq=108142&lev=0&m=020502&opType=N&page=1&s=moe&searchType=null&statusYN=W',
        note: '교육부 공고 제2026-472호(2026-12-21 게시). 지역 거버넌스 주도 기술 인재 육성 사업 — 사전신청서·신규/재지정 사업계획서 양식 포함. 세부 접수 기한은 공고문 첨부(hwpx) 확인 필요. 담당 직업교육정책과 044-203-6393.'
      },
      {
        id: 'pr-always-ai-basic-curriculum',
        title: '2027년 대학 인공지능(AI) 기본교육과정 개발 지원사업 공고 안내',
        agency: '교육부',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '확인 필요 (추진계획·공고문)',
        link: 'https://www.moe.go.kr/boardCnts/view.do?boardID=294&boardSeq=108104&lev=0&m=020402&page=1&s=moe&statusYN=W',
        note: '교육부 2026-12-16 게시(보도자료). 2027년 대학 인공지능(AI) 기본교육과정 개발 지원사업 공고 안내 — 추진계획(안) 첨부. 세부 접수 기한은 추진계획·공고문 확인 필요. 담당 홍보담당관 044-203-6901.'
      },
      {
        id: 'pr-always-academic-research-plan',
        title: '2027년 학술연구지원사업 종합계획',
        agency: '교육부 · 한국연구재단(NRF)',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '총 1조 1,584억 원 · 16,426과제 (인문사회 5,136억·8,998과제 + 이공 6,448억·7,428과제, 신규 7,460과제)',
        link: 'https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=294&boardSeq=108146&lev=0&m=020402&opType=N&page=1&s=moe&searchType=null&statusYN=W',
        note: '교육부 2026-12-22 게시. 세부 사업별 공고는 2027년 1월부터 NRF·한국학중앙연구원 순차 안내 — 핵심연구지원센터 1~2월, 박사후국외연수 2~3월, 글로컬랩/글로컬 R&D/대학원생 장려금 4월, G-램프/SHARE 5~6월 예정.'
      },
      {
        id: 'pr-always-defense-manpower-univ',
        title: '방위산업 전문인력 양성 지원사업 27년도 신규 주관대학 모집 사전 안내',
        agency: '방위사업청 · 국방기술진흥연구소',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '확인 필요 (본공고 2027년 1월 예정)',
        link: 'https://sh.pknu.ac.kr/kor/CMS/Board/Board.do?board_seq=2098&mCode=MN061&mgr_seq=8&mode=view',
        note: '방위사업청·국방기술진흥연구소 2026-12-23 게시(부경대 산학협력단 게시판). 방위산업 계약학과 지원사업(석·박사) — 유·무인복합분야 계약학과 개설을 희망하는 비수도권 4년제 대학 대상. 지역거점 방위산업 전문인력 양성사업은 충청권·호남권 4년제 대학 대상. 본공고 2027년 1월 예정, 사전상담 2026-12-18 ~ 공고마감 1주 전. 문의 국방기술진흥연구소 055-751-4883·4884.'
      },
      {
        id: 'pr-worldclass-wing-1214',
        title: '월드클래스 10대 날개 프로젝트 — 12-14 해커톤, 연내 10개 내외 우선추진 후보과제 선정',
        agency: '산업통상부 (중견기업지원과)',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '2027~2035년 총 1조 원 · 과제당 최대 5년·1,000억 원',
        link: 'https://www.motir.go.kr/kor/article/ATCL3f49a5a8c/172374/view',
        note: '중견기업 주도 + 협력 중소기업·대학·연구소 컨소시엄의 10대 시스템 기술 확보 사업. 기술수요조사(11-05~11-25, 349건)를 거쳐 12-14 서울 해커톤에서 5개 분야 28개 후보기술을 검증, 연내 10개 내외 후보과제 확정 → 2027 선행연구(선정 과제 우선 지원) → 2028 선도사업 → 2029 본사업. 현재 별도 접수 공고는 없고 과제기획 단계 — 대학·연구소는 연구자용 수요조사로 참여해 왔으며, 후속 공고는 산업부 보도자료로 확인 필요.'
      },
      {
        id: 'pr-export-package2027',
        title: '2027년 중소기업 수출지원사업 통합공고',
        agency: '중소벤처기업부',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '세부사업별 상이',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do?cpage=1&hashCode=02&rows=15',
        note: '세부사업마다 접수기간·지원규모가 다릅니다. 통합공고 원문에서 우리 대학·기업에 맞는 세부사업을 골라 확인하세요.'
      },
      {
        id: 'pr-kca-techmarket',
        title: '2026년 하반기 KCA 중소기업기술마켓 인증기술·제품 모집',
        agency: '과학기술정보통신부 · 한국방송통신전파진흥원(KCA)',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do?cpage=1&hashCode=02&rows=15',
        note: '상시 모집 — 예산·모집 상황에 따라 조기 마감될 수 있습니다. 인증기술·제품 등록 요건은 공고문 확인.'
      },
      {
        id: 'pr-ip-collateral',
        title: '2026년 IP담보대출연계 지식재산평가 지원사업 변경 공고',
        agency: '지식재산처 · 한국발명진흥회',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do?cpage=1&hashCode=02&rows=15',
        note: '변경 공고 · 예산 소진 시까지 접수. 지식재산평가 비용 지원 — 변경된 지원 범위는 공고문 확인.'
      },
      {
        id: 'pr-overseas-resource-loan',
        title: '2026년 해외자원개발 특별융자사업 집행계획 수정 공고',
        agency: '산업통상부 · 한국해외자원산업협회',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '사업비 70% 이내 융자',
        link: 'https://www.thestart.kr/news/newsview.php?ncode=1065585034322340',
        note: '예산 소진 시까지 수시 접수. 석유·해외광물자원개발사업자 대상 융자 — 기업 참여 과제의 재원 검토용. 원문 링크는 스캔이 확보한 공고 묶음 기사입니다.'
      },
      {
        id: 'pr-always-training-flex',
        title: '2027년 기업훈련 탄력운영제 참여기업 모집',
        agency: '고용노동부 · 한국산업인력공단',
        cat: '사업',
        type: '정부',
        deadline: '',
        always: true,
        amount: '훈련비 지원 (신기술 21개 분야 기준단가의 300%까지)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128423',
        note: '상시(예산 소진 시까지). 고용보험 가입 기업 중 자체훈련 수요 기업 — 공고 제2026-222호. HRD-NET·고용24 행정지원 승인 후 신청. 문의 한국산업인력공단 기업지원부 052-714-8594.'
      },
      {
        id: 'pr-always-biohealth-export',
        title: '2026년 바이오헬스 글로벌 수출부대비용 지원 (지원 확대)',
        agency: '보건복지부 · 한국보건산업진흥원',
        cat: '사업',
        type: '정부',
        deadline: '',
        always: true,
        amount: '기업당 최대 1,000만 원',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128418',
        note: '예산 소진 시까지. 국내 바이오헬스 기업 — 국내물류·국제운송·창고·풀필먼트·수출포장·IT 부가서비스 지원. 이메일 접수(pyj8717717@khidi.or.kr).'
      },
      {
        id: 'pr-always-venture-nara',
        title: '2027년 벤처나라제품 지정 신청 공고',
        agency: '조달청',
        cat: '사업',
        type: '정부',
        deadline: '',
        always: true,
        amount: '확인 필요 (지정증서·인증마크, 홍보·공공구매 판로 지원)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128463',
        note: '차수별 상이(상시). 벤처기업·창업기업(사업 개시 7년 이내)·청년기업(대표 39세 이하)·사회적기업 등이 직접 생산하거나 OEM으로 생산하는 물품·서비스 — 벤처나라 공공구매 판로, 온라인 접수(벤처나라). 문의 조달청 첨단융복합제품구매과 02-590-8850.'
      },
      {
        id: 'pr-always-pet-cips',
        title: '2027년 중국 반려동물산업 수출컨소시엄(광저우 CIPS 전시회) 참가기업 모집',
        agency: '중소벤처기업부 · 한국펫산업수출협회',
        cat: '사업',
        type: '정부',
        deadline: '',
        always: true,
        amount: '부스임차료·장치비 70%, 사전마케팅 70%, 운송비 1CBM 편도 100% 등',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128452',
        note: '모집 완료 시까지(전국). 한국 반려동물 산업 종사·제조·수출기업 — 중소기업 해외전시포털 온라인 접수, 서약서 스캔본 메일(info@akppe.org). 문의 한국펫산업수출협회 02-359-3853.'
      },
      {
        id: 'pr-always-sme-voucher',
        title: '소상공인 경영안정 바우처 지원사업 시행 수정 공고',
        agency: '중소벤처기업부 · 소상공인시장진흥공단',
        cat: '사업',
        type: '정부',
        deadline: '',
        always: true,
        amount: '확인 필요',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128398',
        note: '예산 소진 시까지. 수정 공고이므로 지원 단가·대상이 바뀌었을 수 있어 원문 재확인 필요(전국 소상공인 대상).'
      },
      {
        id: 'pr-always-busan-fund-10th',
        title: '[부산] 2026년 9차·10차 중소기업·소상공인 자금지원계획 변경 공고',
        agency: '부산광역시 · 부산경제진흥원',
        cat: '사업',
        type: '지자체',
        deadline: '',
        always: true,
        amount: '1조 2,000억 원 신설(1% 대 저리대출·고금리 대환대출) 등 (이차보전·저금리 융자·특례보증)',
        link: 'https://www.beaconoi.io/programs/%EC%9E%90%EA%B8%88-%EB%B6%80%EC%82%B0-2026%EB%85%84-10%EC%B0%A8-%EC%A4%91%EC%86%8C%EA%B8%B0%EC%97%85%E3%86%8D%EC%86%8C%EC%83%81%EA%B3%B5%EC%9D%B8-%EC%9E%90%EA%B8%88%EC%A7%80%EC%9B%90%EA%B3%84%ED%9A%8D-%EB%B3%80%EA%B2%BD-%EA%B3%B5%EA%B3%A0-78b30ca6',
        note: '상시(자금 소진 시까지). 부산 소재 소기업·소상공인 및 중소기업 — 10차 변경 공고(9-16, 부산광역시 공고 제2026-2780호) 기준: 1% 대 저리대출·고금리 대환대출 신설(총 1조2,000억 원), 자금별 접수기한 상이. 접수: 부산경제진흥원 중소기업 자금지원·기술보증기금·신용보증기금·부산신용보증재단, 문의 051-728-8046. 12-19 비코노이 갱신 확인.'
      },
      {
        id: 'pr-always-suyeong-startup-nest',
        title: '[부산 수영구] 2027년도 수영구 청년 창업둥지사업 입주팀 모집 공고',
        agency: '부산광역시 수영구',
        cat: '사업',
        type: '지자체',
        deadline: '',
        amount: '확인 필요 (수영구 공고문)',
        link: 'https://kaiba.kiam.kr/policy/21333',
        note: '부산광역시 수영구 공고 제2026-1612호(2026-12-29, 일자리경제과). 마감일은 수집 자료에 없음 — 수영구 원문 확인 필요. 신청 대상 개인(청년 창업 입주팀) — 대학·기관 신청 대상 아님. K-AIBA 21333.'
      },
      {
        id: 'pr-always-legend-50plus',
        title: '2027년도 지역특화 프로젝트 「레전드 50+」 지원사업 통합공고',
        agency: '중소벤처기업부 (지역혁신정책과)',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '확인 필요 (공고문)',
        link: 'https://www.mss.go.kr/site/smba/ex/bbs/View.do?cbIdx=310&bcIdx=1073882',
        note: '중소벤처기업부 공고 제2026-713호(등록 2026-12-30, 지역혁신정책과). 신청기간·마감일은 중기부 원문 게시표에 없음(확인 필요). 중소벤처기업부 및 14개 광역자치단체가 함께 추진하는 지역중소기업 혁신성장·경쟁력 제고 사업.'
      },
      {
        id: 'pr-always-sme-employment-insurance',
        title: '2027년 소상공인 고용보험료 지원사업 공고',
        agency: '중소벤처기업부 · 소상공인시장진흥공단',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '확인 필요 (공고문)',
        link: 'https://www.mss.go.kr/site/smba/ex/bbs/View.do?cbIdx=310&bcIdx=1073854',
        note: '중소벤처기업부 공고 제2026-710호(등록 2026-12-30, 소상공인경영안정지원과). 신청 2027-01-01 ~ 예산 소진 시까지. 자영업자 고용보험에 가입한 소상공인에게 보험료를 지원해 비용 부담 완화 — 세부 내용은 첨부 공고문 참조. 기업마당 128605.'
      },
      {
        id: 'pr-always-sme-tech-trade',
        title: '2027년 중소기업 기술거래 기반조성사업 시행계획 공고',
        agency: '중소벤처기업부 · 기술보증기금',
        cat: '사업',
        type: '정부',
        deadline: '',
        amount: '확인 필요 (공고문)',
        link: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000128607',
        note: '기업마당 128607(12-30 등록). 마감 추후 공지(기업마당 상세 조회 불가 — 확인 필요). 중소벤처기업부·기술보증기금의 2027년 기술거래 기반조성사업 시행계획 공고.'
      },
      {
        id: 'pr-iris',
        title: '범부처 국가 R&D 사업공고 상시 확인 (IRIS)',
        agency: '한국연구재단 IRIS',
        cat: '과제',
        type: '정부',
        deadline: '',
        always: true,
        amount: '',
        link: 'https://www.iris.go.kr',
        note: '부처별 신규 공고가 매일 올라옵니다. 접수·기관 승인은 IRIS에서 처리합니다.'
      },
      {
        id: 'pr-bizinfo',
        title: '정부·지자체 지원사업 공고 상시 확인 (기업마당)',
        agency: '중소벤처기업부 기업마당',
        cat: '사업',
        type: '정부',
        deadline: '',
        always: true,
        amount: '',
        link: 'https://www.bizinfo.go.kr',
        note: '산학협력·기업지원 공고를 지역·분야로 걸러 볼 수 있습니다. 아래 공고 상당수가 기업마당 원문 링크입니다.'
      },
      {
        id: 'pr-rnd-board',
        title: '산학협력단 교외과제공모 게시판',
        agency: '동의대학교 산학협력단',
        cat: '과제',
        type: '교내',
        deadline: '',
        always: true,
        amount: '',
        link: 'https://www.deu.ac.kr/rnd/sub04_02.do',
        note: '산학기획팀이 접수·공유하는 교외과제 공모 원문. 교내 공지가 가장 먼저 올라오는 곳입니다.'
      },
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

    /* ---------- 4) 연구과제(사업) 수주 현황 ----------
       · 관리자가 [연구과제 도우미 → 연구과제(사업) 수주 현황]에서 등록한
         실제 수주 과제만 담깁니다. 처음에는 비어 있습니다(예시 과제 없음).
       · 저장 위치: 구글 시트 '앱_설정' 의 awards_data_v1 */
    awards: {
      schema: 1,
      source: '산학협력단 수주 과제 등록 자료',
      note: '관리자가 등록한 개별 수주 과제입니다. 위 요약 카드의 2025 결산·2026 본예산 수치는 실태조사 공시값이고, 등록 합계는 여기 등록된 자료만 집계한 값입니다.',
      items: []
    },

    /* =========================================================
       5) 오늘의 식사 — 동의대 주변 맛집 · 식사 기록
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
