/* =========================================================
   AX 혁신 — DEU AX Portal 통합 화면
   ---------------------------------------------------------
   · 상단 6번째 메뉴('AX 혁신', #/ax)로 들어오며 5개 서브탭을 씁니다.
     종합현황(overview) · 부서별 자동화 과제(tasks) · 개발 진행률(dev) ·
     AX 성과지표(metrics) · 13주 로드맵(roadmap)
   · '가상 데이터'(내부 검토용 가정치)와 '실제 계획'(직접 입력) 모드를
     분리해, 가상 수치를 실제 실적으로 오해하지 않게 합니다.
   · 과제·시스템·지표·로드맵은 이 브라우저 localStorage(hub:ax:v1)에
     모드별로 나누어 저장됩니다.
   · 시스템 항목의 '사업 공고 분석 보드'는 실제 운영 중인
     연구과제 도우미 > 공모 목록과 연계된 상태(배포 완료 100%)로 보여 줍니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.ax = (function () {
  'use strict';

  var U = window.HubUI;
  var LS_KEY = 'hub:ax:v1';
  var VERSION = 1;

  var DEPTS = ['산학기획팀', '연구지원팀', '재무회계팀', '공통'];
  var STAGES = [
    { id: 'discover', label: '발굴', w: 0 },
    { id: 'design', label: '설계', w: 25 },
    { id: 'dev', label: '개발', w: 50 },
    { id: 'test', label: '시험', w: 75 },
    { id: 'apply', label: '적용', w: 100 }
  ];
  var ROAD_STATUS = [
    { id: 'done', label: '완료', w: 100 },
    { id: 'doing', label: '진행', w: 70 },
    { id: 'delayed', label: '지연', w: 40 },
    { id: 'todo', label: '예정', w: 0 }
  ];
  var METRIC_GROUPS = ['효율', '품질', '활용'];
  var TABS = [
    { id: 'overview', label: '종합현황', icon: '📊' },
    { id: 'tasks', label: '부서별 자동화 과제', icon: '🗂️' },
    { id: 'dev', label: '개발 진행률', icon: '🛠️' },
    { id: 'metrics', label: 'AX 성과지표', icon: '🎯' },
    { id: 'roadmap', label: '13주 로드맵', icon: '🗓️' }
  ];
  var PROJECT_START = '2026-12-28';
  var PROJECT_END = '2027-03-26';
  var TOTAL_WEEKS = 13;
  var SIM_WEEK = 10;
  var SIM_ASOF = '2027-03-05';
  var SIM_BANNER = '내부 검토용, 2027년 3월 5일(10주차)을 가정한 가상 데이터입니다. 실제 실적이 아닙니다.';

  var rootEl = null;
  var currentTab = 'overview';
  var draggedId = null;
  var state = null;

  /* ---------------- 작은 도우미 ---------------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
    if (!m) return null;
    return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  }
  function addDays(s, days) {
    var d = parseDate(s);
    if (!d) return s;
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function weekOf(dateStr) {
    var s = parseDate(PROJECT_START), d = parseDate(dateStr);
    if (!s || !d) return 0;
    var diff = Math.round((d.getTime() - s.getTime()) / 86400000);
    if (diff < 0) return 0;
    return Math.min(TOTAL_WEEKS, Math.floor(diff / 7) + 1);
  }
  function weekRange(w) {
    var s = addDays(PROJECT_START, (w - 1) * 7);
    var e = addDays(s, 6);
    if (e > PROJECT_END) e = PROJECT_END;
    return [s, e];
  }
  function n(v) {
    var x = Number(String(v == null ? '' : v).replace(/,/g, ''));
    return isFinite(x) ? x : 0;
  }
  function numOrNull(v) {
    if (v === null || v === undefined) return null;
    var s = String(v).replace(/,/g, '').trim();
    if (s === '') return null;
    var x = Number(s);
    return isFinite(x) ? x : null;
  }
  function fmt1(v) {
    if (v == null || !isFinite(v)) return '0.0';
    return (Math.round(v * 10) / 10).toFixed(1);
  }
  function fmtVal(v) {
    if (v == null || v === '') return '';
    return String(Math.round(n(v) * 100) / 100);
  }
  function clampPct(v) { return Math.max(0, Math.min(100, n(v))); }
  function sum(arr) { var s = 0; for (var i = 0; i < arr.length; i++) s += arr[i]; return s; }
  function mean(arr) { return arr.length ? sum(arr) / arr.length : 0; }
  function sel(v, cur) { return String(v) === String(cur) ? ' selected' : ''; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) { return U.esc(s); }
  function newId(prefix) {
    var t = (new Date()).getTime().toString(36);
    var r = Math.floor(Math.random() * 1296).toString(36);
    while (r.length < 2) r = '0' + r;
    return prefix + t + r;
  }
  function findById(arr, id) {
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id === id) return arr[i];
    return null;
  }
  function stageInfo(id) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i].id === id) return STAGES[i];
    return STAGES[0];
  }
  function roadInfo(id) {
    for (var i = 0; i < ROAD_STATUS.length; i++) if (ROAD_STATUS[i].id === id) return ROAD_STATUS[i];
    return ROAD_STATUS[0];
  }

  /* ---------------- 가상 데이터 시드 (10주차 가정) ---------------- */
  function seedTasks() {
    return [
      { id: 'axt-01', title: '집행 증빙 구비 점검', desc: '집행 증빙 20종의 구비 여부를 자동 점검하고 누락 항목을 알려 줍니다.', dept: '재무회계팀', stage: 'test', priority: 84, hours: 12.4, due: '2027-02-26', owner: '재무회계팀' },
      { id: 'axt-02', title: '정산 서류 점검표 자동 생성', desc: '과제·비목별 정산 서류 점검표를 자동으로 만들어 누락 서류를 표시합니다.', dept: '재무회계팀', stage: 'dev', priority: 82, hours: 9.8, due: '2027-03-12', owner: '재무회계팀' },
      { id: 'axt-03', title: '공고 적합도 자동 비교', desc: '공모 공고 요건과 연구자·부서를 자동 비교해 적합도를 표시합니다. (사업 공고 분석 보드 운영 중)', dept: '산학기획팀', stage: 'apply', priority: 91, hours: 23.1, due: '2027-01-29', owner: '산학기획팀' },
      { id: 'axt-04', title: '연구비 불인정 사례 알림', desc: '집행 전 불인정 사례와 유사한 지출을 찾아 담당자에게 알립니다.', dept: '연구지원팀', stage: 'dev', priority: 74, hours: 6.5, due: '2027-03-05', owner: '연구지원팀' },
      { id: 'axt-05', title: '실태조사 데이터 정합성 점검', desc: '실태조사 실적과 내부 자료의 불일치 항목을 자동 점검합니다.', dept: '산학기획팀', stage: 'test', priority: 78, hours: 8.2, due: '2027-03-19', owner: '산학기획팀' },
      { id: 'axt-06', title: '주간업무보고 취합 자동화', desc: '부서별 주간업무보고를 한 화면으로 취합·요약합니다.', dept: '공통', stage: 'apply', priority: 95, hours: 18.6, due: '2027-02-20', owner: '공통' },
      { id: 'axt-07', title: '협약 변경 체크리스트', desc: '협약 변경 유형별 서류·결재선 체크리스트를 자동으로 생성합니다.', dept: '연구지원팀', stage: 'apply', priority: 80, hours: 11.2, due: '2027-02-27', owner: '연구지원팀' },
      { id: 'axt-08', title: '연구책임자 변경 서류 점검', desc: '연구책임자 변경 시 필요한 동의서·서류 누락을 점검합니다.', dept: '연구지원팀', stage: 'test', priority: 66, hours: 5.4, due: '2027-02-19', owner: '연구지원팀' },
      { id: 'axt-09', title: '연구비 잔액 알림', desc: '과제별 잔액과 집행률을 주간 단위로 알림 발송합니다.', dept: '연구지원팀', stage: 'dev', priority: 71, hours: 4.3, due: '2027-03-13', owner: '연구지원팀' },
      { id: 'axt-10', title: '성과보고 마감 알림', desc: '과제별 성과보고 일정과 마감 임박 과제를 알려 줍니다.', dept: '산학기획팀', stage: 'design', priority: 62, hours: 3.8, due: '2027-03-19', owner: '산학기획팀' },
      { id: 'axt-11', title: '법인카드 사용내역 증빙 매칭', desc: '법인카드 사용내역과 증빙 파일을 자동으로 짝지어 줍니다.', dept: '재무회계팀', stage: 'apply', priority: 88, hours: 14.5, due: '2027-02-27', owner: '재무회계팀' },
      { id: 'axt-12', title: '간접비 정산 대사', desc: '간접비 배분·정산 내역을 대사하고 차액을 표시합니다.', dept: '재무회계팀', stage: 'dev', priority: 76, hours: 7.6, due: '2027-03-19', owner: '재무회계팀' },
      { id: 'axt-13', title: '세금계산서·입금 매칭 점검', desc: '세금계산서 발행분과 입금 내역을 맞춰 미매칭 건을 찾습니다.', dept: '재무회계팀', stage: 'test', priority: 69, hours: 6.1, due: '2027-02-26', owner: '재무회계팀' },
      { id: 'axt-14', title: '회의실 사용 현황 대시보드', desc: '회의실 예약·사용률을 부서별로 집계해 보여 줍니다.', dept: '공통', stage: 'apply', priority: 73, hours: 13.7, due: '2027-03-05', owner: '공통' },
      { id: 'axt-15', title: 'FAQ 답변 초안 생성', desc: '자주 묻는 질문과 유사한 상담 내용을 찾아 답변 초안을 만듭니다.', dept: '산학기획팀', stage: 'design', priority: 58, hours: 3.4, due: '2027-03-12', owner: '산학기획팀' },
      { id: 'axt-16', title: '문서 서식 자동 채움', desc: '공문·서식의 반복 항목을 과제 정보로 자동 채웁니다.', dept: '공통', stage: 'dev', priority: 64, hours: 3.5, due: '2027-03-20', owner: '공통' }
    ];
  }

  function seedSystems() {
    return [
      { id: 'axs-01', name: '사업 공고 분석 보드', dept: '산학기획팀', scope: '기본 범위', level: '하', due: '2027-01-29', live: true, desc: '공고 목록, 요건·제출서류 추출, 적합도 비교, 마감 정렬, 적용 시 월 23.1시간 절감 예상. 공고 검토 누락 감소, 신청 기회 확대.', p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 } },
      { id: 'axs-02', name: '집행 증빙 구비 점검', dept: '재무회계팀', scope: '기본 범위', level: '중', due: '2027-02-26', desc: '집행 증빙 구비 여부를 자동 점검하고 누락 항목을 알림. 적용 시 월 12.4시간 절감 예상.', p: { req: 100, design: 100, dev: 86, test: 20, deploy: 0 } },
      { id: 'axs-03', name: '정산 서류 점검표 자동 생성', dept: '재무회계팀', scope: '확장 범위', level: '중', due: '2027-03-12', desc: '과제·비목별 정산 서류 점검표를 자동으로 생성. 적용 시 월 9.8시간 절감 예상.', p: { req: 100, design: 100, dev: 100, test: 30, deploy: 0 } },
      { id: 'axs-04', name: '연구비 잔액 알림', dept: '연구지원팀', scope: '기본 범위', level: '하', due: '2027-03-13', desc: '과제별 잔액과 집행률을 주간 단위로 알림 발송.', p: { req: 100, design: 100, dev: 50, test: 0, deploy: 0 } },
      { id: 'axs-05', name: '협약 변경 체크리스트', dept: '연구지원팀', scope: '기본 범위', level: '중', due: '2027-02-27', desc: '협약 변경 유형별 서류·결재선 체크리스트 자동 생성.', p: { req: 100, design: 100, dev: 100, test: 100, deploy: 0 } },
      { id: 'axs-06', name: '실태조사 데이터 정합성 점검', dept: '산학기획팀', scope: '확장 범위', level: '상', due: '2027-03-19', desc: '실태조사 실적과 내부 자료의 불일치 항목 자동 점검.', p: { req: 100, design: 100, dev: 50, test: 0, deploy: 0 } },
      { id: 'axs-07', name: '회의실 사용 현황 대시보드', dept: '공통', scope: '기본 범위', level: '하', due: '2027-03-05', desc: '회의실 예약·사용률을 부서별로 집계해 보여 줌.', p: { req: 100, design: 60, dev: 10, test: 0, deploy: 0 } },
      { id: 'axs-08', name: '주간업무보고 취합 자동화', dept: '공통', scope: '기본 범위', level: '중', due: '2027-02-20', desc: '부서별 주간업무보고를 한 화면으로 취합·요약.', p: { req: 100, design: 100, dev: 100, test: 60, deploy: 0 } }
    ];
  }

  function seedMetrics() {
    return [
      { id: 'axm-01', group: '효율', name: '자동화 과제 적용 건수', desc: '자동화 과제 중 적용 단계 건수', dept: '공통', base: 0, jan: 3, feb: 8, mar: null, target: 12, unit: '건' },
      { id: 'axm-02', group: '효율', name: '월 순절감시간', desc: '사후 측정값 − 유지관리 시간', dept: '공통', base: 0, jan: 28.4, feb: 52.8, mar: null, target: 110, unit: '시간' },
      { id: 'axm-03', group: '효율', name: '자동화 적용률', desc: '발굴된 과제 중 적용 단계에 도달한 비율', dept: '산학기획팀', base: 0, jan: 12, feb: 31, mar: 44, target: 60, unit: '%' },
      { id: 'axm-04', group: '품질', name: '증빙 사전 점검 비율', desc: '집행 전 증빙을 사전 점검한 과제 비율', dept: '재무회계팀', base: 35, jan: 52, feb: 74, mar: 89, target: 95, unit: '%' },
      { id: 'axm-05', group: '품질', name: '정산 검토 누락률 감소', desc: '누락 없이 검토한 정산 건 비율', dept: '연구지원팀', base: 88, jan: 92, feb: 96, mar: 98, target: 100, unit: '%' },
      { id: 'axm-06', group: '품질', name: '정산 검토 소요일 단축', desc: '과제당 평균 정산 검토 기간 단축 일수', dept: '연구지원팀', base: 0, jan: 0.5, feb: 1.2, mar: 1.7, target: 2.5, unit: '일' },
      { id: 'axm-07', group: '활용', name: '자동화 도구 주간 사용자', desc: '자동화 도구를 주 1회 이상 사용한 구성원 수', dept: '공통', base: 4, jan: 9, feb: 17, mar: 24, target: 35, unit: '명' },
      { id: 'axm-08', group: '활용', name: '직원 만족도', desc: '분기 만족도 조사 평균 점수 (5점 만점)', dept: '공통', base: 3.1, jan: 3.5, feb: 3.9, mar: 4.2, target: 5.0, unit: '점' }
    ];
  }

  function seedRoadmap() {
    return [
      { id: 'axr-01', week: 1, title: 'AX 혁신 로드맵 확정 및 부서별 과제 발굴', dept: '산학기획팀', ownerType: '부서', due: '2027-01-02', status: 'done' },
      { id: 'axr-02', week: 1, title: '자동화 후보 업무 목록 정리', dept: '공통', ownerType: '공통', due: '2027-01-02', status: 'done' },
      { id: 'axr-03', week: 2, title: '공고 목록 자동 수집·게시 체계 점검', dept: '산학기획팀', ownerType: '부서', due: '2027-01-08', status: 'done' },
      { id: 'axr-04', week: 2, title: '집행·정산 기준 FAQ 구조화', dept: '연구지원팀', ownerType: '부서', due: '2027-01-09', status: 'done' },
      { id: 'axr-05', week: 3, title: '사업 공고 분석 보드 요구정의', dept: '산학기획팀', ownerType: '부서', due: '2027-01-15', status: 'done' },
      { id: 'axr-06', week: 3, title: '증빙 점검 대상 목록 정의', dept: '재무회계팀', ownerType: '부서', due: '2027-01-16', status: 'done' },
      { id: 'axr-07', week: 4, title: '공고 분석 보드 설계·적합도 기준 정립', dept: '산학기획팀', ownerType: '부서', due: '2027-01-22', status: 'done' },
      { id: 'axr-08', week: 4, title: '연구비 집행 기준 데이터 정비', dept: '연구지원팀', ownerType: '부서', due: '2027-01-23', status: 'done' },
      { id: 'axr-09', week: 5, title: '사업 공고 분석 보드 배포', dept: '산학기획팀', ownerType: '부서', due: '2027-01-29', status: 'done' },
      { id: 'axr-10', week: 5, title: '법인카드 증빙 매칭 규칙 설계', dept: '재무회계팀', ownerType: '부서', due: '2027-01-30', status: 'done' },
      { id: 'axr-11', week: 6, title: '집행 증빙 구비 점검 프로토타입', dept: '재무회계팀', ownerType: '부서', due: '2027-02-05', status: 'done' },
      { id: 'axr-12', week: 6, title: '협약 변경 체크리스트 초안', dept: '연구지원팀', ownerType: '부서', due: '2027-02-06', status: 'done' },
      { id: 'axr-13', week: 7, title: '정산 서류 점검표 자동 생성 착수', dept: '재무회계팀', ownerType: '부서', due: '2027-02-12', status: 'doing' },
      { id: 'axr-14', week: 7, title: '실태조사 데이터 정합성 점검 착수', dept: '산학기획팀', ownerType: '부서', due: '2027-02-13', status: 'delayed' },
      { id: 'axr-15', week: 8, title: '연구책임자 변경 서류 점검 시험', dept: '연구지원팀', ownerType: '부서', due: '2027-02-19', status: 'doing' },
      { id: 'axr-16', week: 8, title: '주간업무보고 취합 자동화 적용', dept: '공통', ownerType: '공통', due: '2027-02-20', status: 'done' },
      { id: 'axr-17', week: 9, title: '세금계산서·입금 매칭 시험', dept: '재무회계팀', ownerType: '부서', due: '2027-02-26', status: 'doing' },
      { id: 'axr-18', week: 9, title: '협약 변경 체크리스트 적용', dept: '연구지원팀', ownerType: '부서', due: '2027-02-27', status: 'done' },
      { id: 'axr-19', week: 10, title: '공고 적합도 비교 고도화', dept: '산학기획팀', ownerType: '부서', due: '2027-03-05', status: 'delayed' },
      { id: 'axr-20', week: 10, title: '회의실 사용 현황 대시보드 적용', dept: '공통', ownerType: '공통', due: '2027-03-05', status: 'done' },
      { id: 'axr-21', week: 11, title: '자동화 과제 적용 확대 (2차)', dept: '산학기획팀', ownerType: '부서', due: '2027-03-12', status: 'doing' },
      { id: 'axr-22', week: 11, title: '연구비 잔액 알림 시험', dept: '연구지원팀', ownerType: '부서', due: '2027-03-13', status: 'todo' },
      { id: 'axr-23', week: 12, title: '간접비 정산 대사 시험', dept: '재무회계팀', ownerType: '부서', due: '2027-03-19', status: 'todo' },
      { id: 'axr-24', week: 12, title: '문서 서식 자동 채움 개발', dept: '공통', ownerType: '공통', due: '2027-03-20', status: 'todo' },
      { id: 'axr-25', week: 13, title: 'AX 성과지표 1차 측정·보고', dept: '산학기획팀', ownerType: '부서', due: '2027-03-26', status: 'todo' },
      { id: 'axr-26', week: 13, title: '자동화 도입 효과 분석·개선 계획', dept: '공통', ownerType: '공통', due: '2027-03-26', status: 'todo' }
    ];
  }

  function seedSim() {
    return { tasks: seedTasks(), systems: seedSystems(), metrics: seedMetrics(), roadmap: seedRoadmap() };
  }
  function emptySet() { return { tasks: [], systems: [], metrics: [], roadmap: [] }; }

  /* ---------------- 상태 불러오기·저장 ---------------- */
  function pickArrays(dst, src) {
    if (!src || typeof src !== 'object') return;
    ['tasks', 'systems', 'metrics', 'roadmap'].forEach(function (k) {
      if (Array.isArray(src[k])) dst[k] = src[k];
    });
  }
  function loadState() {
    if (state) return state;
    var def = { version: VERSION, mode: 'sim', scope: 'all', dept: 'all', taskView: 'board', query: {}, sim: seedSim(), real: emptySet() };
    try {
      var raw = window.localStorage ? window.localStorage.getItem(LS_KEY) : null;
      if (raw) {
        var s = JSON.parse(raw);
        if (s && typeof s === 'object') {
          if (s.mode === 'real' || s.mode === 'sim') def.mode = s.mode;
          if (s.scope === 'plan' || s.scope === 'all') def.scope = s.scope;
          if (s.dept === 'all' || DEPTS.indexOf(s.dept) >= 0) def.dept = s.dept;
          if (s.taskView === 'table' || s.taskView === 'board') def.taskView = s.taskView;
          if (s.sim && typeof s.sim === 'object') pickArrays(def.sim, s.sim);
          if (s.real && typeof s.real === 'object') pickArrays(def.real, s.real);
        }
      }
    } catch (e) { /* localStorage를 못 쓰면 기본(가상 데이터)으로 동작 */ }
    if (def.scope === 'plan' && def.dept !== 'all' && !availableDept(def.dept)) def.dept = 'all';
    state = def;
    return state;
  }
  function saveState() {
    if (!state) return;
    try {
      if (window.localStorage) {
        window.localStorage.setItem(LS_KEY, JSON.stringify({
          version: VERSION, mode: state.mode, scope: state.scope, dept: state.dept, taskView: state.taskView,
          sim: state.sim, real: state.real
        }));
      }
    } catch (e) {}
  }
  function isSim() { return loadState().mode !== 'real'; }
  function data() { var st = loadState(); return isSim() ? st.sim : st.real; }

  /* ---------------- 범위·필터 ---------------- */
  function availableDept(d) {
    var st = loadState();
    return st.scope !== 'plan' || d === '산학기획팀' || d === '공통';
  }
  function scopeOnly(rec) {
    var st = loadState();
    if (!rec) return false;
    if (!availableDept(rec.dept)) return false;
    return true;
  }
  function inScope(rec) {
    var st = loadState();
    if (!scopeOnly(rec)) return false;
    if (st.dept !== 'all' && rec.dept !== st.dept) return false;
    return true;
  }
  function scopeText() {
    var st = loadState();
    if (st.dept !== 'all') return st.dept + (st.scope === 'plan' ? ' (기획팀 한정)' : '') + ' 기준';
    return st.scope === 'plan' ? '산학기획팀 한정(공통 포함) 기준' : '산학협력단 전체 기준';
  }
  function qTokens(tab) {
    var st = loadState();
    var q = st.query && st.query[tab] ? String(st.query[tab]) : '';
    return q.toLowerCase().split(/\s+/).filter(Boolean);
  }
  function qText(tab) {
    var st = loadState();
    return st.query && st.query[tab] ? String(st.query[tab]) : '';
  }
  function hit(tokens, parts) {
    if (!tokens.length) return true;
    var h = parts.join(' ').toLowerCase();
    for (var i = 0; i < tokens.length; i++) if (h.indexOf(tokens[i]) < 0) return false;
    return true;
  }

  /* ---------------- 계산 ---------------- */
  function sysScore(p) {
    if (!p) return 0;
    return (clampPct(p.req) * 10 + clampPct(p.design) * 20 + clampPct(p.dev) * 40 + clampPct(p.test) * 20 + clampPct(p.deploy) * 10) / 100;
  }
  function sysStatus(score) {
    if (score >= 100) return { cls: 'done', label: '배포 완료' };
    if (score >= 70) return { cls: 'test', label: '시험 중' };
    if (score > 0) return { cls: 'doing', label: '진행 중' };
    return { cls: 'idle', label: '발굴' };
  }
  function latestMeasured(m) {
    if (!m) return null;
    if (m.mar != null && String(m.mar) !== '') return n(m.mar);
    if (m.feb != null && String(m.feb) !== '') return n(m.feb);
    if (m.jan != null && String(m.jan) !== '') return n(m.jan);
    return null;
  }
  function latestMonthLabel(m) {
    if (!m) return '';
    if (m.mar != null && String(m.mar) !== '') return '3월';
    if (m.feb != null && String(m.feb) !== '') return '2월';
    if (m.jan != null && String(m.jan) !== '') return '1월';
    return '';
  }
  function metricRate(m) {
    var v = latestMeasured(m), t = n(m.target);
    if (v == null || t <= 0) return null;
    return v / t * 100;
  }
  function devAverage() {
    var list = data().systems.filter(inScope);
    return mean(list.map(function (s) { return sysScore(s.p); }));
  }
  function projectCount() {
    try {
      if (window.HubStore && typeof window.HubStore.list === 'function') return window.HubStore.list('projects').length;
    } catch (e) {}
    return 0;
  }

  function calc() {
    var d = data();
    var tasks = d.tasks.filter(inScope);
    var systems = d.systems.filter(inScope);
    var metrics = d.metrics.filter(inScope);
    var road = d.roadmap.filter(inScope);
    var taskProg = mean(tasks.map(function (t) { return stageInfo(t.stage).w; }));
    var roadProg = mean(road.map(function (r) { return roadInfo(r.status).w; }));
    var overall;
    if (tasks.length && road.length) overall = (taskProg + roadProg) / 2;
    else if (tasks.length) overall = taskProg;
    else overall = roadProg;
    var cutoff = isSim() ? SIM_ASOF : todayStr();
    var plan = road.length ? (road.filter(function (r) { return String(r.due || '') <= cutoff; }).length / road.length) * 100 : 0;
    var devAvg = mean(systems.map(function (s) { return sysScore(s.p); }));
    var applied = tasks.filter(function (t) { return t.stage === 'apply'; });
    var appliedHours = sum(applied.map(function (t) { return n(t.hours); }));
    var totalHours = sum(tasks.map(function (t) { return n(t.hours); }));
    var rates = metrics.map(metricRate).filter(function (r) { return r != null; });
    var metricAvg = rates.length ? sum(rates) / rates.length : 0;
    var delayed = road.filter(function (r) { return r.status === 'delayed'; });
    return {
      tasks: tasks, systems: systems, metrics: metrics, road: road,
      taskProg: taskProg, roadProg: roadProg, overall: overall, plan: plan,
      devAvg: devAvg, appliedCount: applied.length, appliedHours: appliedHours, totalHours: totalHours,
      measuredCount: rates.length, metricAvg: metricAvg, delayed: delayed
    };
  }

  function headline(c) {
    var st = loadState();
    if (isSim()) {
      if (c.delayed.length) return SIM_WEEK + '주차, 지연 과업 ' + c.delayed.length + '건을 먼저 처리해야 합니다';
      return SIM_WEEK + '주차, 지연 과업 없이 계획대로 진행 중입니다';
    }
    var total = st.real.tasks.length + st.real.systems.length + st.real.metrics.length + st.real.roadmap.length;
    if (!total) return '실제 계획이 아직 등록되지 않았습니다';
    var w = weekOf(todayStr());
    if (w < 1) return '추진 시작 전입니다. 준비된 실제 계획 ' + total + '건이 등록되어 있습니다';
    if (c.delayed.length) return w + '주차, 지연 과업 ' + c.delayed.length + '건을 먼저 처리해야 합니다';
    return w + '주차, 지연 과업 없이 계획대로 진행 중입니다';
  }

  /* ---------------- CSV 내려받기 ---------------- */
  function csvCell(v) {
    var s = (v == null) ? '' : String(v);
    if (/[",\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function downloadCsv(name, rows) {
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 600);
  }

  /* ---------------- 공통 상단 ---------------- */
  function pageHeadHtml() {
    return '<div class="pageHead">' +
      '<div class="pageHeadTop"><h1 class="pageTitle">AX 혁신</h1><p class="eyebrow">AX PORTAL</p></div>' +
      '<p class="pageSub">부서별 자동화 과제 발굴부터 개발 진행률, AX 성과지표, 13주 로드맵까지 한 화면에서 관리합니다. 가상 데이터와 실제 계획을 분리해 보여 줍니다.</p>' +
      '</div>';
  }

  function controlBarHtml() {
    var st = loadState();
    var sim = isSim();
    var depts = DEPTS.filter(availableDept);
    var opts = '<option value="all"' + sel('all', st.dept) + '>전체 부서</option>' +
      depts.map(function (d) { return '<option value="' + esc(d) + '"' + sel(d, st.dept) + '>' + esc(d) + '</option>'; }).join('');
    return '<div class="axCtrl" role="group" aria-label="AX 혁신 공통 설정">' +
      '<label class="axCtrlField"><span class="axCtrlLbl">부서</span>' +
      '<select class="axSelect" data-ax-dept aria-label="부서 필터">' + opts + '</select></label>' +
      '<div class="axCtrlField"><span class="axCtrlLbl">데이터</span>' +
      '<div class="axSeg" role="group" aria-label="데이터 모드">' +
      '<button type="button" class="' + (sim ? 'on' : '') + '" data-ax-mode="sim" aria-pressed="' + (sim ? 'true' : 'false') + '">가상 데이터</button>' +
      '<button type="button" class="' + (!sim ? 'on' : '') + '" data-ax-mode="real" aria-pressed="' + (!sim ? 'true' : 'false') + '">실제 계획</button>' +
      '</div></div>' +
      '<div class="axCtrlField"><span class="axCtrlLbl">범위</span>' +
      '<div class="axSeg" role="group" aria-label="범위 선택">' +
      '<button type="button" class="' + (st.scope === 'all' ? 'on' : '') + '" data-ax-scope="all" aria-pressed="' + (st.scope === 'all' ? 'true' : 'false') + '">통합</button>' +
      '<button type="button" class="' + (st.scope === 'plan' ? 'on' : '') + '" data-ax-scope="plan" aria-pressed="' + (st.scope === 'plan' ? 'true' : 'false') + '">기획팀 한정</button>' +
      '</div></div>' +
      '<span class="axCtrlHint">기획팀 한정 = 산학기획팀 + 공통</span>' +
      '</div>';
  }

  function bannerHtml() {
    if (isSim()) {
      return '<div class="axBanner sim" role="note"><span class="axBannerIco" aria-hidden="true">ℹ️</span><span>' +
        '<b>가상 데이터</b> — ' + SIM_BANNER + '</span></div>';
    }
    return '<div class="axBanner real" role="note"><span class="axBannerIco" aria-hidden="true">✅</span><span>' +
      '<b>실제 계획 모드</b> — 여기서 등록·수정한 내용만 표시되며 가상 데이터는 보이지 않습니다. 입력 내용은 이 브라우저(localStorage)에 저장됩니다.</span></div>';
  }

  function tabsHtml(active) {
    var out = [];
    for (var i = 0; i < TABS.length; i++) {
      var t = TABS[i], on = t.id === active;
      out.push('<button class="seg' + (on ? ' on' : '') + '" type="button" role="tab" id="axTab-' + t.id + '" data-axtab="' + t.id + '"' +
        ' aria-selected="' + (on ? 'true' : 'false') + '" aria-controls="axPane-' + t.id + '">' +
        '<span class="tIcon" aria-hidden="true">' + t.icon + '</span>' + esc(t.label) + '</button>');
    }
    return '<div class="segTabs2 hubTabs axTabs" role="tablist" aria-label="AX 혁신 탭">' + out.join('') + '</div>';
  }

  function queryNoteHtml(tab) {
    var q = qText(tab);
    if (!q) return '';
    return '<div class="axQueryNote"><span aria-hidden="true">🔎</span><span><b>“' + esc(q) + '”</b> 검색 결과만 표시하고 있습니다.</span>' +
      '<button class="miniBtn" type="button" data-ax-clearq="' + esc(tab) + '">검색 해제</button></div>';
  }

  function barHtml(pct, planPct, extraClass) {
    var w = Math.max(0, Math.min(100, pct)).toFixed(1);
    var h = '<div class="axBar' + (extraClass ? ' ' + extraClass : '') + '" role="img" aria-label="' + fmt1(pct) + '%">' +
      '<i style="width:' + w + '%"></i>';
    if (planPct != null) h += '<b style="left:' + Math.max(0, Math.min(100, planPct)).toFixed(1) + '%" title="계획 ' + fmt1(planPct) + '%"></b>';
    h += '</div>';
    return h;
  }

  /* ---------------- 1. 종합현황 ---------------- */
  function overviewHtml(c) {
    var st = loadState();
    var sim = isSim();
    var week = sim ? SIM_WEEK : weekOf(todayStr());
    var hasReal = st.real.tasks.length + st.real.systems.length + st.real.metrics.length + st.real.roadmap.length > 0;
    var head = headline(c);

    var kpis = [
      {
        cls: 'primary', label: '전체 진척률', val: fmt1(c.overall) + '<i>%</i>',
        bar: barHtml(c.overall, c.plan),
        sub: '계획 ' + fmt1(c.plan) + '%',
        hint: '과제 ' + c.tasks.length + '건 · 로드맵 과업 ' + c.road.length + '건 평균'
      },
      {
        cls: '', label: '개발 진행률', val: fmt1(c.devAvg) + '<i>%</i>',
        bar: barHtml(c.devAvg, null),
        sub: c.systems.length + '개 시스템 평균',
        hint: '요구정의 10 · 설계 20 · 개발 40 · 시험 20 · 배포 10 비중'
      },
      {
        cls: '', label: '적용 과제 절감시간', val: fmt1(c.appliedHours) + '<i>시간/월</i>',
        bar: barHtml(c.totalHours > 0 ? c.appliedHours / c.totalHours * 100 : 0, null),
        sub: '전체 적용 시 ' + fmt1(c.totalHours) + '시간/월',
        hint: '적용 단계 과제 ' + c.appliedCount + '건 합계'
      },
      {
        cls: '', label: '성과 달성률', val: fmt1(c.metricAvg) + '<i>%</i>',
        bar: barHtml(c.metricAvg, null),
        sub: c.metrics.length + '개 지표 중 ' + c.measuredCount + '개 측정',
        hint: '최근 측정값 ÷ 목표(안) 평균'
      },
      {
        cls: 'kpiDelay' + (c.delayed.length ? ' danger' : ''), label: '지연 과업', val: c.delayed.length + '<i>건</i>',
        bar: '',
        sub: c.delayed.length ? '먼저 처리 필요' : '지연 과업 없음',
        hint: '로드맵 기준'
      }
    ];
    var kpiHtml = kpis.map(function (k) {
      return '<article class="axKpi card ' + k.cls + '">' +
        '<p class="axKpiLbl">' + k.label + '</p>' +
        '<p class="axKpiVal">' + k.val + '</p>' +
        (k.bar ? '<div class="axKpiBar">' + k.bar + '</div>' : '') +
        '<p class="axKpiSub">' + esc(k.sub) + '</p>' +
        '<p class="axKpiHint">' + esc(k.hint) + '</p>' +
        '</article>';
    }).join('');

    var html = '';
    html += '<section class="axHero card">' +
      '<div class="axHeroMain">' +
      '<p class="axHeroWeek">' + (sim ? '가상 데이터 · 10주차(2027-03-05) 가정' : (week > 0 ? '실제 계획 · ' + week + '주차' : '실제 계획 · 추진 시작 전')) + '</p>' +
      '<h2 class="axHeroTitle">' + esc(head) + '</h2>' +
      '<p class="axHeroSub">' + esc(scopeText()) + ', 추진기간 ' + PROJECT_START + ' ~ ' + PROJECT_END + ' (13주)</p>' +
      '</div>' +
      '<div class="axHeroActions">' +
      '<button class="btn primary" type="button" data-ax-csv="report">⬇ CSV 보고서 내려받기</button>' +
      '</div>' +
      '</section>';

    html += '<section class="axKpiGrid" aria-label="핵심 지표 5종">' + kpiHtml + '</section>';

    if (!sim && !hasReal) {
      html += U.empty('📝', '실제 계획 데이터가 없습니다', '부서별 자동화 과제에서 + 과제 등록으로 계획을 추가하면 이 화면의 KPI가 바로 계산됩니다.') +
        '<div class="axQuickRow">' +
        '<button class="btn sm primary" type="button" data-axtab="tasks">부서별 자동화 과제로 가기</button>' +
        '<button class="btn sm" type="button" data-axtab="dev">개발 진행률로 가기</button>' +
        '<button class="btn sm" type="button" data-axtab="metrics">AX 성과지표로 가기</button>' +
        '<button class="btn sm" type="button" data-axtab="roadmap">13주 로드맵으로 가기</button>' +
        '</div>';
    }

    if (c.delayed.length) {
      html += '<section class="axDelayBox" aria-label="지연 과업">' +
        '<p class="axDelayTitle"><span aria-hidden="true">⚠️</span> 지연 과업 ' + c.delayed.length + '건 — 먼저 처리해야 합니다</p>' +
        '<ul class="axDelayList">' +
        c.delayed.map(function (r) {
          return '<li><b>' + esc(r.title) + '</b><span>' + r.week + '주차 · ' + esc(r.dept) + ' · 담당 구분 ' + esc(r.ownerType || '부서') + ' · 목표일 ' + esc(r.due) + '</span></li>';
        }).join('') +
        '</ul>' +
        '<div class="axDelayActions"><button class="btn sm" type="button" data-axtab="roadmap">13주 로드맵에서 처리하기</button></div>' +
        '</section>';
    }

    var ds = deptSummaryHtml();
    if (ds) html += ds;

    return html;
  }

  function deptSummaryHtml() {
    var st = loadState();
    var d = data();
    var list = st.dept !== 'all' ? [st.dept] : DEPTS.filter(availableDept);
    var rows = [];
    list.forEach(function (dept) {
      var tasks = d.tasks.filter(function (t) { return t.dept === dept && scopeOnly(t); });
      var systems = d.systems.filter(function (s) { return s.dept === dept && scopeOnly(s); });
      var road = d.roadmap.filter(function (r) { return r.dept === dept && scopeOnly(r); });
      if (!tasks.length && !systems.length && !road.length) return;
      var applied = tasks.filter(function (t) { return t.stage === 'apply'; });
      var hours = sum(applied.map(function (t) { return n(t.hours); }));
      var tProg = mean(tasks.map(function (t) { return stageInfo(t.stage).w; }));
      var sAvg = mean(systems.map(function (s) { return sysScore(s.p); }));
      var delayed = road.filter(function (r) { return r.status === 'delayed'; }).length;
      rows.push('<tr>' +
        '<th scope="row">' + esc(dept) + '</th>' +
        '<td>' + tasks.length + '건</td>' +
        '<td>' + applied.length + '건</td>' +
        '<td>' + fmt1(hours) + '시간/월</td>' +
        '<td>' + fmt1(tProg) + '%</td>' +
        '<td>' + systems.length + '개 · ' + fmt1(sAvg) + '%</td>' +
        '<td>' + (delayed ? '<span class="axBadge delayed">' + delayed + '건</span>' : '0건') + '</td>' +
        '</tr>');
    });
    if (!rows.length) return '';
    return '<section class="axSec" aria-label="부서별 현황">' +
      '<div class="secHead"><h2>부서별 현황</h2><span class="count">' + rows.length + '개 부서</span></div>' +
      '<div class="axTblWrap"><table class="axTable axDeptTable">' +
      '<thead><tr><th>부서</th><th>과제</th><th>적용</th><th>월 절감시간</th><th>과제 진척률</th><th>개발 시스템</th><th>지연 과업</th></tr></thead>' +
      '<tbody>' + rows.join('') + '</tbody></table></div></section>';
  }

  /* ---------------- 2. 부서별 자동화 과제 ---------------- */
  function taskCardHtml(t) {
    var stInfo = stageInfo(t.stage);
    var stageOpts = STAGES.map(function (s) { return '<option value="' + s.id + '"' + sel(s.id, t.stage) + '>' + s.label + '</option>'; }).join('');
    return '<article class="axCard card" draggable="true" data-ax-card="' + esc(t.id) + '">' +
      '<div class="axCardTop"><span class="axDeptTag">' + esc(t.dept) + '</span><span class="axPri">우선순위 ' + esc(fmtVal(t.priority) || '0') + '점</span></div>' +
      '<h4 class="axCardTitle">' + esc(t.title) + '</h4>' +
      (t.desc ? '<p class="axCardDesc">' + esc(t.desc) + '</p>' : '') +
      '<div class="axCardMeta"><span>⏱ 월 ' + fmt1(n(t.hours)) + '시간</span>' + (t.due ? '<span>📅 ' + esc(t.due) + '</span>' : '') + '</div>' +
      '<div class="axCardFoot">' +
      '<label class="axStagePick"><span class="srOnly">단계</span>' +
      '<select class="axMiniSelect" data-ax-stage="' + esc(t.id) + '" aria-label="단계 변경">' + stageOpts + '</select></label>' +
      '<span class="axCardBtns"><button class="miniBtn" type="button" data-ax-edit="' + esc(t.id) + '">수정</button>' +
      '<button class="miniBtn danger" type="button" data-ax-del="' + esc(t.id) + '">삭제</button></span>' +
      '</div>' +
      '</article>';
  }

  function taskDisplayList() {
    var tokens = qTokens('tasks');
    return data().tasks.filter(inScope).filter(function (t) {
      return hit(tokens, [t.title, t.desc, t.dept, stageInfo(t.stage).label, t.owner]);
    });
  }

  function tasksHtml(c) {
    var st = loadState();
    var sim = isSim();
    var base = data().tasks.filter(function (t) { return scopeOnly(t); });
    var list = taskDisplayList();
    var deptLabel = st.dept === 'all' ? (st.scope === 'plan' ? '산학기획팀·공통' : '전체 부서') : st.dept;
    var desc = deptLabel + ' 과제 ' + c.tasks.length + '건입니다. 카드를 끌어 옮기거나 단계를 선택하면 저장됩니다.';
    if (!sim && !data().tasks.length) desc = '실제 계획에 등록된 자동화 과제가 없습니다. + 과제 등록으로 첫 과제를 추가해 보세요.';

    var chips = [];
    chips.push('<button type="button" class="fChip' + (st.dept === 'all' ? ' on' : '') + '" data-ax-deptchip="all">전체<i>' + base.length + '</i></button>');
    DEPTS.filter(availableDept).forEach(function (d) {
      var cnt = base.filter(function (t) { return t.dept === d; }).length;
      chips.push('<button type="button" class="fChip' + (st.dept === d ? ' on' : '') + '" data-ax-deptchip="' + esc(d) + '">' + esc(d) + '<i>' + cnt + '</i></button>');
    });

    var body;
    if (!list.length) {
      body = U.empty('🗂️',
        sim ? '조건에 맞는 자동화 과제가 없습니다' : '등록된 자동화 과제가 없습니다',
        sim ? '부서·검색 조건을 바꿔 보거나 + 과제 등록으로 추가할 수 있습니다.' : '+ 과제 등록으로 첫 과제를 추가할 수 있습니다.');
    } else if (st.taskView === 'table') {
      body = '<div class="axTblWrap"><table class="axTable axTaskTable">' +
        '<thead><tr><th>과제명</th><th>부서</th><th>단계</th><th>우선순위</th><th>월 절감시간</th><th>목표일</th><th>관리</th></tr></thead><tbody>' +
        list.map(function (t) {
          var opts = STAGES.map(function (s) { return '<option value="' + s.id + '"' + sel(s.id, t.stage) + '>' + s.label + '</option>'; }).join('');
          return '<tr>' +
            '<td class="axTTitle"><b>' + esc(t.title) + '</b>' + (t.desc ? '<small>' + esc(t.desc) + '</small>' : '') + '</td>' +
            '<td>' + esc(t.dept) + '</td>' +
            '<td><select class="axMiniSelect" data-ax-stage="' + esc(t.id) + '" aria-label="단계 변경">' + opts + '</select></td>' +
            '<td class="num">' + esc(fmtVal(t.priority) || '0') + '점</td>' +
            '<td class="num">' + fmt1(n(t.hours)) + '시간</td>' +
            '<td class="nowrap">' + esc(t.due || '—') + '</td>' +
            '<td class="nowrap"><button class="miniBtn" type="button" data-ax-edit="' + esc(t.id) + '">수정</button> ' +
            '<button class="miniBtn danger" type="button" data-ax-del="' + esc(t.id) + '">삭제</button></td>' +
            '</tr>';
        }).join('') +
        '</tbody></table></div>';
    } else {
      var cols = STAGES.map(function (s) {
        var cards = list.filter(function (t) { return t.stage === s.id; });
        return '<section class="axCol" data-ax-col="' + s.id + '" aria-label="' + s.label + ' 단계">' +
          '<header class="axColHead"><span class="axColName">' + s.label + '</span><i class="axColCount">' + cards.length + '</i></header>' +
          '<div class="axColBody" data-ax-drop="' + s.id + '">' +
          (cards.length ? cards.map(taskCardHtml).join('') : '<p class="axColEmpty">카드 없음</p>') +
          '</div></section>';
      }).join('');
      body = '<div class="axBoardWrap"><div class="axBoard">' + cols + '</div></div>' +
        '<p class="axBoardHint">카드를 다른 단계 열로 끌어 옮기거나 카드의 단계 선택을 바꾸면 바로 저장됩니다.</p>';
    }

    return '<div class="axTabHead"><p class="axDesc">' + esc(desc) + '</p></div>' +
      '<div class="axToolbar">' +
      '<div class="viewToggle axViewToggle" role="group" aria-label="보기 방식">' +
      '<button class="fChip mini' + (st.taskView !== 'table' ? ' on' : '') + '" type="button" data-ax-taskview="board" aria-pressed="' + (st.taskView !== 'table' ? 'true' : 'false') + '">보드</button>' +
      '<button class="fChip mini' + (st.taskView === 'table' ? ' on' : '') + '" type="button" data-ax-taskview="table" aria-pressed="' + (st.taskView === 'table' ? 'true' : 'false') + '">표</button>' +
      '</div>' +
      '<button class="btn sm primary" type="button" data-ax-add="task">+ 과제 등록</button>' +
      '<button class="btn sm" type="button" data-ax-csv="tasks">⬇ CSV 내려받기</button>' +
      '</div>' +
      '<div class="filterBar axChips" role="group" aria-label="부서 필터">' + chips.join('') + '</div>' +
      queryNoteHtml('tasks') +
      body;
  }

  /* ---------------- 3. 개발 진행률 ---------------- */
  function sysDisplayList() {
    var tokens = qTokens('dev');
    return data().systems.filter(inScope).filter(function (s) {
      return hit(tokens, [s.name, s.desc, s.dept, s.scope, s.level]);
    });
  }

  function sysCardHtml(s) {
    var score = sysScore(s.p);
    var stt = sysStatus(score);
    var p = s.p || {};
    var fields = [
      { k: 'req', label: '요구정의(%)' },
      { k: 'design', label: '설계(%)' },
      { k: 'dev', label: '개발(%)' },
      { k: 'test', label: '시험(%)' },
      { k: 'deploy', label: '배포(%)' }
    ];
    var inputs = fields.map(function (f) {
      return '<label class="axInputFld"><span>' + f.label + '</span>' +
        '<input type="number" min="0" max="100" step="1" inputmode="numeric" value="' + Math.round(clampPct(p[f.k])) + '"' +
        ' data-ax-sys="' + esc(s.id) + '" data-ax-field="' + f.k + '" aria-label="' + esc(s.name) + ' ' + f.label + '"></label>';
    }).join('');
    var live = s.live ?
      '<p class="axLive"><span aria-hidden="true">🔗</span> 연구과제 도우미 &gt; 공모 목록 <b>' + projectCount() + '건</b> 연계 운영 중 — 실제로 가동 중인 시스템입니다. ' +
      '<a href="#/projects">공모 목록 보기</a></p>' : '';
    return '<article class="axSys card" data-ax-syscard="' + esc(s.id) + '">' +
      '<div class="axSysHead">' +
      '<div class="axSysTitle"><h3>' + esc(s.name) + '</h3>' +
      '<p class="axSysMeta">' + esc(s.dept) + ' · ' + esc(s.scope || '기본 범위') + ' · 난이도 ' + esc(s.level || '중') + ' · 목표일 ' + esc(s.due || '—') + '</p></div>' +
      '<span class="axBadge ' + stt.cls + '" data-ax-sysbadge>' + stt.label + '</span>' +
      '</div>' +
      (s.desc ? '<p class="axSysDesc">' + esc(s.desc) + '</p>' : '') +
      live +
      '<div class="axSysProg"><span class="axSysProgLbl">종합 진행률</span>' +
      '<span class="pbar"><i data-ax-sysbar style="width:' + Math.min(100, score).toFixed(1) + '%"></i></span>' +
      '<b data-ax-sysscore>' + fmt1(score) + '%</b></div>' +
      '<div class="axInputs">' + inputs + '</div>' +
      '<div class="axSysFoot"><button class="miniBtn" type="button" data-ax-edit-sys="' + esc(s.id) + '">수정</button>' +
      '<button class="miniBtn danger" type="button" data-ax-del-sys="' + esc(s.id) + '">삭제</button></div>' +
      '</article>';
  }

  function devHtml(c) {
    var sim = isSim();
    var list = sysDisplayList();
    var desc = '단계별 진척률을 입력하면 요구정의 10%, 설계 20%, 개발 40%, 시험 20%, 배포 10% 비중으로 합산합니다. 현재 평균은 <b data-ax-devavg>' + fmt1(c.devAvg) + '%</b>입니다.';
    var body;
    if (!list.length) {
      body = U.empty('🛠️',
        sim ? '조건에 맞는 시스템이 없습니다' : '등록된 실제 시스템 계획이 없습니다',
        '+ 시스템 등록으로 개발 중인 시스템을 추가하면 가중 평균과 상태 배지가 자동 계산됩니다.');
      if (!sim) {
        body += '<div class="banner axLiveNote"><b>이미 운영 중인 시스템:</b> 사업 공고 분석 보드 — 연구과제 도우미 &gt; 공모 목록 <b>' + projectCount() + '건</b> 연계로 배포 완료(100%) 상태입니다. <a href="#/projects">공모 목록 보기</a></div>';
      }
    } else {
      body = '<div class="axSysGrid">' + list.map(sysCardHtml).join('') + '</div>';
    }
    return '<div class="axTabHead"><p class="axDesc">' + desc + '</p></div>' +
      '<div class="axToolbar">' +
      '<button class="btn sm" type="button" data-ax-csv="dev">⬇ CSV 내려받기</button>' +
      '<button class="btn sm primary" type="button" data-ax-add="system">+ 시스템 등록</button>' +
      '</div>' +
      queryNoteHtml('dev') + body;
  }

  /* ---------------- 4. AX 성과지표 ---------------- */
  function metricDisplayList() {
    var tokens = qTokens('metrics');
    return data().metrics.filter(inScope).filter(function (m) {
      return hit(tokens, [m.name, m.desc, m.group, m.dept]);
    });
  }
  function metricGroups(list) {
    var out = METRIC_GROUPS.slice();
    list.forEach(function (m) { var g = m.group || '기타'; if (out.indexOf(g) < 0) out.push(g); });
    return out;
  }
  function metricCardHtml(m) {
    var r = metricRate(m);
    var rateTxt = r == null ? '미측정' : Math.round(r) + '%';
    var w = r == null ? 0 : Math.max(0, Math.min(100, r)).toFixed(1);
    var lm = latestMonthLabel(m);
    var lv = latestMeasured(m);
    var source = r == null ? '측정값 없음' : ('최근 측정: ' + lm + ' ' + fmtVal(lv) + esc(m.unit || ''));
    return '<article class="axmCard card">' +
      '<div class="axmHead"><div class="axmTitle"><b>' + esc(m.name) + '</b>' + (m.desc ? '<p>' + esc(m.desc) + '</p>' : '') + '</div>' +
      '<span class="axmRate' + (r == null ? ' none' : '') + '">' + rateTxt + '</span></div>' +
      '<dl class="axmFacts">' +
      '<div><dt>부서</dt><dd>' + esc(m.dept) + '</dd></div>' +
      '<div><dt>기준값</dt><dd>' + (fmtVal(m.base) === '' ? '—' : fmtVal(m.base)) + '</dd></div>' +
      '<div><dt>1월</dt><dd>' + (m.jan == null || m.jan === '' ? '미측정' : fmtVal(m.jan)) + '</dd></div>' +
      '<div><dt>2월</dt><dd>' + (m.feb == null || m.feb === '' ? '미측정' : fmtVal(m.feb)) + '</dd></div>' +
      '<div><dt>3월</dt><dd>' + (m.mar == null || m.mar === '' ? '미측정' : fmtVal(m.mar)) + '</dd></div>' +
      '<div><dt>목표(안)</dt><dd>' + fmtVal(m.target) + esc(m.unit || '') + '</dd></div>' +
      '</dl>' +
      '<div class="axmBar"><span class="pbar"><i style="width:' + w + '%"></i></span><b>' + rateTxt + '</b></div>' +
      '<div class="axmFoot"><span class="axmSrc">' + source + '</span>' +
      '<span class="axCardBtns"><button class="miniBtn" type="button" data-ax-edit-metric="' + esc(m.id) + '">수정</button>' +
      '<button class="miniBtn danger" type="button" data-ax-del-metric="' + esc(m.id) + '">삭제</button></span></div>' +
      '</article>';
  }
  function metricsHtml(c) {
    var sim = isSim();
    var list = metricDisplayList();
    var desc = c.measuredCount
      ? '측정된 ' + c.measuredCount + '개 지표의 평균 달성률은 ' + fmt1(c.metricAvg) + '%입니다.'
      : '측정된 지표가 없습니다. + 지표 등록으로 지표를 추가하면 달성률이 계산됩니다.';
    var body;
    if (!list.length) {
      body = U.empty('🎯',
        sim ? '조건에 맞는 성과지표가 없습니다' : '등록된 AX 성과지표가 없습니다',
        '+ 지표 등록으로 자동화 과제 적용 건수·월 순절감시간 같은 지표를 추가할 수 있습니다.');
    } else {
      var groups = metricGroups(list);
      body = groups.map(function (g) {
        var items = list.filter(function (m) { return (m.group || '기타') === g; });
        if (!items.length) return '';
        return '<section class="axmGroup" aria-label="' + esc(g) + ' 지표">' +
          '<div class="axmGroupHead"><h3>' + esc(g) + '</h3><span class="count">' + items.length + '개 지표</span></div>' +
          '<div class="axmList">' + items.map(metricCardHtml).join('') + '</div></section>';
      }).join('');
    }
    return '<div class="axTabHead"><p class="axDesc">' + desc + '</p></div>' +
      '<div class="axToolbar">' +
      '<button class="btn sm primary" type="button" data-ax-add="metric">+ 지표 등록</button>' +
      '<button class="btn sm" type="button" data-ax-csv="metrics">⬇ CSV 내려받기</button>' +
      '</div>' +
      queryNoteHtml('metrics') + body;
  }

  /* ---------------- 5. 13주 로드맵 ---------------- */
  function roadDisplayList() {
    var tokens = qTokens('roadmap');
    return data().roadmap.filter(inScope).filter(function (r) {
      return hit(tokens, [r.title, r.dept, r.ownerType, roadInfo(r.status).label]);
    });
  }
  function roadSelectHtml(r, cls) {
    var opts = ROAD_STATUS.map(function (s) { return '<option value="' + s.id + '"' + sel(s.id, r.status) + '>' + s.label + '</option>'; }).join('');
    return '<select class="axRoadSel ' + (cls || '') + ' st-' + esc(r.status) + '" data-ax-road="' + esc(r.id) + '" aria-label="상태 변경">' + opts + '</select>';
  }
  function roadmapHtml(c) {
    var sim = isSim();
    var st = loadState();
    var list = roadDisplayList();
    var weekNow = sim ? SIM_WEEK : weekOf(todayStr());
    var desc = '추진기간 ' + PROJECT_START + ' ~ ' + PROJECT_END + ' (13주) · ' + scopeText() + ' 과업 ' + c.road.length + '건 · 지연 ' + c.delayed.length + '건. 상태를 바꾸면 종합현황의 지연 과업 건수와 진척률이 함께 바뀝니다.';
    var delayed = c.delayed;
    var body = '';
    if (delayed.length) {
      body += '<section class="axDelayBox" aria-label="지연 과업 강조">' +
        '<p class="axDelayTitle"><span aria-hidden="true">⚠️</span> 지연 과업 ' + delayed.length + '건 — 먼저 처리해야 합니다</p>' +
        '<div class="axDelayRows">' +
        delayed.map(function (r) {
          return '<div class="axDelayRow"><div class="axRoadMain"><b>' + esc(r.title) + '</b>' +
            '<p>' + r.week + '주차 · ' + esc(r.dept) + ' · 담당 구분 ' + esc(r.ownerType || '부서') + ' · 목표일 ' + esc(r.due) + '</p></div>' +
            roadSelectHtml(r, '') + '</div>';
        }).join('') +
        '</div></section>';
    }
    if (!list.length) {
      body += U.empty('🗓️',
        sim ? '조건에 맞는 로드맵 과업이 없습니다' : '등록된 실제 로드맵 과업이 없습니다',
        '+ 과업 등록으로 주차별 일정을 추가할 수 있습니다.');
    } else {
      var weeks = [];
      for (var w = 1; w <= TOTAL_WEEKS; w++) {
        var items = list.filter(function (r) { return Math.round(n(r.week)) === w; });
        if (!items.length && qText('roadmap')) continue;
        var rg = weekRange(w);
        weeks.push('<section class="axWeek' + (w === weekNow ? ' now' : '') + '" aria-label="' + w + '주차">' +
          '<header class="axWeekHead"><b>' + w + '주차</b><span class="axWeekRange">' + rg[0] + ' ~ ' + rg[1] + '</span>' +
          (w === weekNow ? '<span class="axBadge doing">이번 주</span>' : '') +
          '<span class="count">' + items.length + '건</span></header>' +
          '<div class="axWeekBody">' +
          (items.length ? items.map(function (r) {
            return '<div class="axRoadRow st-' + esc(r.status) + '">' +
              '<span class="axRoadDot" aria-hidden="true"></span>' +
              '<div class="axRoadMain"><b>' + esc(r.title) + '</b>' +
              '<p>' + esc(r.dept) + ' · 담당 구분 ' + esc(r.ownerType || '부서') + ' · 목표일 ' + esc(r.due || '—') + '</p></div>' +
              roadSelectHtml(r, '') +
              '<span class="axCardBtns"><button class="miniBtn" type="button" data-ax-edit-road="' + esc(r.id) + '">수정</button>' +
              '<button class="miniBtn danger" type="button" data-ax-del-road="' + esc(r.id) + '">삭제</button></span>' +
              '</div>';
          }).join('') : '<p class="axColEmpty">등록된 과업 없음</p>') +
          '</div></section>');
      }
      body += '<div class="axWeeks">' + weeks.join('') + '</div>';
    }
    return '<div class="axTabHead"><p class="axDesc">' + esc(desc) + '</p></div>' +
      '<div class="axToolbar">' +
      '<button class="btn sm" type="button" data-ax-csv="roadmap">⬇ CSV 내려받기</button>' +
      '<button class="btn sm primary" type="button" data-ax-add="road">+ 과업 등록</button>' +
      '</div>' +
      queryNoteHtml('roadmap') + body;
  }

  /* ---------------- 탭 그리기 ---------------- */
  function tabHtml(tab, c) {
    if (tab === 'tasks') return tasksHtml(c);
    if (tab === 'dev') return devHtml(c);
    if (tab === 'metrics') return metricsHtml(c);
    if (tab === 'roadmap') return roadmapHtml(c);
    return overviewHtml(c);
  }

  function render(root, tab) {
    if (!root) return;
    rootEl = root;
    loadState();
    var active = 'overview';
    for (var i = 0; i < TABS.length; i++) if (TABS[i].id === tab) active = TABS[i].id;
    currentTab = active;
    var c = calc();
    root.innerHTML = '<div class="axWrap" data-ax-root="1">' +
      pageHeadHtml() +
      controlBarHtml() +
      bannerHtml() +
      tabsHtml(active) +
      '<div class="axPane" id="axPane-' + active + '" role="tabpanel" aria-labelledby="axTab-' + active + '">' +
      tabHtml(active, c) +
      '</div>' +
      '</div>';
  }
  function rerender() {
    if (rootEl) render(rootEl, currentTab);
  }

  /* ---------------- 폼(등록·수정) ---------------- */
  function formDeptOptions() {
    return DEPTS.filter(availableDept).map(function (d) { return { value: d, label: d }; });
  }
  function formStageOptions() {
    return STAGES.map(function (s) { return { value: s.id, label: s.label }; });
  }
  function defaultDept() {
    var st = loadState();
    if (st.dept !== 'all' && availableDept(st.dept)) return st.dept;
    return '산학기획팀';
  }

  function openTaskForm(existing) {
    var fields = [
      { key: 'title', label: '과제명', required: true, placeholder: '예: 집행 증빙 구비 점검' },
      { key: 'desc', label: '설명', type: 'textarea', rows: 2, placeholder: '과제 목적·대상 업무를 간단히 적어 주세요' },
      { key: 'dept', label: '부서', type: 'select', required: true, options: formDeptOptions() },
      { key: 'stage', label: '단계', type: 'select', required: true, options: formStageOptions() },
      { key: 'priority', label: '우선순위 점수', type: 'number', placeholder: '0~100' },
      { key: 'hours', label: '월 절감시간 (시간/월)', type: 'number', placeholder: '예: 12.4', hint: '단계가 적용이 되면 적용 과제 절감시간 합계에 반영됩니다.' },
      { key: 'due', label: '목표일', placeholder: '예: 2027-01-15' },
      { key: 'owner', label: '담당', placeholder: '예: 산학기획팀 (선택)' }
    ];
    var vals = existing ? {
      title: existing.title, desc: existing.desc || '', dept: existing.dept, stage: existing.stage,
      priority: existing.priority == null ? '' : String(existing.priority),
      hours: existing.hours == null ? '' : String(existing.hours),
      due: existing.due || '', owner: existing.owner || ''
    } : { dept: defaultDept(), stage: 'discover' };
    U.form(existing ? '자동화 과제 수정' : '자동화 과제 등록', '입력한 과제는 현재 데이터(' + (isSim() ? '가상 데이터' : '실제 계획') + ')에 저장됩니다.',
      fields, vals, existing ? '수정' : '등록').then(function (v) {
      if (!v) return;
      var d = data();
      var rec = {
        id: existing ? existing.id : newId('axt'),
        title: v.title, desc: v.desc || '', dept: v.dept, stage: v.stage,
        priority: Math.max(0, Math.min(100, Math.round(numOrNull(v.priority) == null ? 0 : numOrNull(v.priority)))),
        hours: Math.max(0, numOrNull(v.hours) == null ? 0 : numOrNull(v.hours)),
        due: v.due || '', owner: v.owner || ''
      };
      if (existing) {
        for (var i = 0; i < d.tasks.length; i++) if (d.tasks[i].id === existing.id) d.tasks[i] = rec;
      } else {
        d.tasks.push(rec);
      }
      saveState();
      rerender();
      U.toast(existing ? '과제를 수정했습니다.' : '“' + rec.title + '” 과제를 등록했습니다.');
    });
  }

  function openSystemForm(existing) {
    var fields = [
      { key: 'name', label: '시스템명', required: true, placeholder: '예: 정산 서류 점검표 자동 생성' },
      { key: 'dept', label: '부서', type: 'select', required: true, options: formDeptOptions() },
      { key: 'scope', label: '범위', type: 'select', required: true, options: [{ value: '기본 범위', label: '기본 범위' }, { value: '확장 범위', label: '확장 범위' }] },
      { key: 'level', label: '난이도', type: 'select', required: true, options: [{ value: '하', label: '하' }, { value: '중', label: '중' }, { value: '상', label: '상' }] },
      { key: 'due', label: '목표일', placeholder: '예: 2027-03-12' },
      { key: 'desc', label: '설명', type: 'textarea', rows: 2, placeholder: '시스템 목적과 절감 효과' },
      { key: 'req', label: '요구정의(%)', type: 'number', placeholder: '0~100' },
      { key: 'design', label: '설계(%)', type: 'number', placeholder: '0~100' },
      { key: 'dev', label: '개발(%)', type: 'number', placeholder: '0~100' },
      { key: 'test', label: '시험(%)', type: 'number', placeholder: '0~100' },
      { key: 'deploy', label: '배포(%)', type: 'number', placeholder: '0~100' }
    ];
    var p = existing && existing.p ? existing.p : {};
    var vals = existing ? {
      name: existing.name, dept: existing.dept, scope: existing.scope || '기본 범위', level: existing.level || '중',
      due: existing.due || '', desc: existing.desc || '',
      req: String(Math.round(clampPct(p.req))), design: String(Math.round(clampPct(p.design))), dev: String(Math.round(clampPct(p.dev))),
      test: String(Math.round(clampPct(p.test))), deploy: String(Math.round(clampPct(p.deploy)))
    } : { dept: defaultDept(), scope: '기본 범위', level: '중', req: '0', design: '0', dev: '0', test: '0', deploy: '0' };
    U.form(existing ? '개발 시스템 수정' : '개발 시스템 등록', '단계별 진척률(0~100)을 입력하면 가중 평균과 상태 배지가 자동 계산됩니다.',
      fields, vals, existing ? '수정' : '등록').then(function (v) {
      if (!v) return;
      var d = data();
      var rec = {
        id: existing ? existing.id : newId('axs'),
        name: v.name, dept: v.dept, scope: v.scope || '기본 범위', level: v.level || '중', due: v.due || '',
        desc: v.desc || '', live: existing ? !!existing.live : false,
        p: {
          req: Math.round(clampPct(v.req)), design: Math.round(clampPct(v.design)), dev: Math.round(clampPct(v.dev)),
          test: Math.round(clampPct(v.test)), deploy: Math.round(clampPct(v.deploy))
        }
      };
      if (existing) {
        for (var i = 0; i < d.systems.length; i++) if (d.systems[i].id === existing.id) d.systems[i] = rec;
      } else {
        d.systems.push(rec);
      }
      saveState();
      rerender();
      U.toast(existing ? '시스템을 수정했습니다.' : '“' + rec.name + '” 시스템을 등록했습니다.');
    });
  }

  function openMetricForm(existing) {
    var fields = [
      { key: 'group', label: '분류', type: 'select', required: true, options: [{ value: '효율', label: '효율' }, { value: '품질', label: '품질' }, { value: '활용', label: '활용' }, { value: '기타', label: '기타' }] },
      { key: 'name', label: '성과지표명', required: true, placeholder: '예: 자동화 과제 적용 건수' },
      { key: 'desc', label: '설명', placeholder: '지표 정의·산출 기준' },
      { key: 'dept', label: '부서', type: 'select', required: true, options: formDeptOptions() },
      { key: 'base', label: '기준값', type: 'number', placeholder: '0' },
      { key: 'jan', label: '1월', type: 'number', placeholder: '미측정이면 비워 두세요' },
      { key: 'feb', label: '2월', type: 'number', placeholder: '미측정이면 비워 두세요' },
      { key: 'mar', label: '3월', type: 'number', placeholder: '미측정이면 비워 두세요' },
      { key: 'target', label: '목표(안)', type: 'number', required: true, placeholder: '예: 12' },
      { key: 'unit', label: '단위', placeholder: '예: 건, 시간, %, 점' }
    ];
    var vals = existing ? {
      group: existing.group || '효율', name: existing.name, desc: existing.desc || '', dept: existing.dept,
      base: existing.base == null ? '' : String(existing.base),
      jan: existing.jan == null ? '' : String(existing.jan),
      feb: existing.feb == null ? '' : String(existing.feb),
      mar: existing.mar == null ? '' : String(existing.mar),
      target: existing.target == null ? '' : String(existing.target), unit: existing.unit || ''
    } : { group: '효율', dept: defaultDept() };
    U.form(existing ? 'AX 성과지표 수정' : 'AX 성과지표 등록', '최근 측정값(3월 → 2월 → 1월 순)을 목표(안)과 비교해 달성률을 계산합니다.',
      fields, vals, existing ? '수정' : '등록').then(function (v) {
      if (!v) return;
      var d = data();
      var rec = {
        id: existing ? existing.id : newId('axm'),
        group: v.group || '기타', name: v.name, desc: v.desc || '', dept: v.dept,
        base: numOrNull(v.base), jan: numOrNull(v.jan), feb: numOrNull(v.feb), mar: numOrNull(v.mar),
        target: numOrNull(v.target) == null ? 0 : numOrNull(v.target), unit: v.unit || ''
      };
      if (existing) {
        for (var i = 0; i < d.metrics.length; i++) if (d.metrics[i].id === existing.id) d.metrics[i] = rec;
      } else {
        d.metrics.push(rec);
      }
      saveState();
      rerender();
      U.toast(existing ? '성과지표를 수정했습니다.' : '“' + rec.name + '” 지표를 등록했습니다.');
    });
  }

  function openRoadForm(existing) {
    var fields = [
      { key: 'week', label: '주차 (1~13)', type: 'number', required: true, placeholder: '예: 5' },
      { key: 'title', label: '과업명', required: true, placeholder: '예: 공고 분석 보드 배포' },
      { key: 'dept', label: '부서', type: 'select', required: true, options: formDeptOptions() },
      { key: 'ownerType', label: '담당 구분', type: 'select', required: true, options: [{ value: '부서', label: '부서' }, { value: '공통', label: '공통' }] },
      { key: 'due', label: '목표일', required: true, placeholder: '예: 2027-01-29' },
      { key: 'status', label: '상태', type: 'select', required: true, options: ROAD_STATUS.map(function (s) { return { value: s.id, label: s.label }; }) }
    ];
    var vals = existing ? {
      week: String(existing.week), title: existing.title, dept: existing.dept,
      ownerType: existing.ownerType || '부서', due: existing.due || '', status: existing.status || 'todo'
    } : { dept: defaultDept(), ownerType: '부서', status: 'todo' };
    U.form(existing ? '로드맵 과업 수정' : '로드맵 과업 등록', '주차와 목표일을 입력하면 13주 로드맵의 해당 주차에 표시됩니다.',
      fields, vals, existing ? '수정' : '등록').then(function (v) {
      if (!v) return;
      var d = data();
      var rec = {
        id: existing ? existing.id : newId('axr'),
        week: Math.max(1, Math.min(TOTAL_WEEKS, Math.round(n(v.week)) || 1)),
        title: v.title, dept: v.dept, ownerType: v.ownerType || '부서', due: v.due || '', status: v.status || 'todo'
      };
      if (existing) {
        for (var i = 0; i < d.roadmap.length; i++) if (d.roadmap[i].id === existing.id) d.roadmap[i] = rec;
      } else {
        d.roadmap.push(rec);
      }
      saveState();
      rerender();
      U.toast(existing ? '로드맵 과업을 수정했습니다.' : '“' + rec.title + '” 과업을 등록했습니다.');
    });
  }

  /* ---------------- 삭제 ---------------- */
  function deleteRecord(kind, id) {
    var d = data();
    var arr = kind === 'task' ? d.tasks : (kind === 'system' ? d.systems : (kind === 'metric' ? d.metrics : d.roadmap));
    var rec = findById(arr, id);
    if (!rec) return;
    var label = kind === 'task' ? '과제' : (kind === 'system' ? '시스템' : (kind === 'metric' ? '지표' : '과업'));
    var name = kind === 'system' ? rec.name : (kind === 'metric' || kind === 'task' ? rec.name || rec.title : rec.title);
    U.confirm(label + ' 삭제', '“' + name + '” ' + label + '을(를) 지웁니다. 이 브라우저에서만 되돌릴 수 없습니다.', '삭제').then(function (ok) {
      if (!ok) return;
      for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { arr.splice(i, 1); break; }
      saveState();
      rerender();
      U.toast(label + '을(를) 삭제했습니다.');
    });
  }

  /* ---------------- 값 변경 처리 ---------------- */
  function changeTaskStage(id, stage) {
    var t = findById(data().tasks, id);
    if (!t) return;
    if (t.stage === stage) return;
    t.stage = stage;
    saveState();
    rerender();
    U.toast('“' + t.title + '” → ' + stageInfo(stage).label + ' 단계로 저장했습니다.');
  }
  function changeRoadStatus(id, status) {
    var r = findById(data().roadmap, id);
    if (!r) return;
    if (r.status === status) return;
    r.status = status;
    saveState();
    rerender();
    U.toast('“' + r.title + '” → ' + roadInfo(status).label + ' 상태로 저장했습니다.');
  }
  function updateSysCardDom(sys) {
    if (!rootEl) return;
    var card = rootEl.querySelector('[data-ax-syscard="' + sys.id + '"]');
    if (!card) return;
    var score = sysScore(sys.p);
    var stt = sysStatus(score);
    var badge = card.querySelector('[data-ax-sysbadge]');
    if (badge) { badge.className = 'axBadge ' + stt.cls; badge.textContent = stt.label; }
    var val = card.querySelector('[data-ax-sysscore]');
    if (val) val.textContent = fmt1(score) + '%';
    var bar = card.querySelector('[data-ax-sysbar]');
    if (bar) bar.style.width = Math.min(100, score).toFixed(1) + '%';
    var avgEl = rootEl.querySelector('[data-ax-devavg]');
    if (avgEl) avgEl.textContent = fmt1(devAverage()) + '%';
  }
  function applySysInput(el, normalize) {
    var id = el.getAttribute('data-ax-sys'), field = el.getAttribute('data-ax-field');
    var sys = findById(data().systems, id);
    if (!sys) return;
    var raw = String(el.value == null ? '' : el.value).trim();
    var x = raw === '' ? 0 : n(raw);
    x = Math.max(0, Math.min(100, Math.round(x)));
    if (!sys.p) sys.p = {};
    if (sys.p[field] !== x) { sys.p[field] = x; saveState(); }
    if (normalize) {
      if (raw === '' || String(x) !== raw) el.value = String(x);
      updateSysCardDom(sys);
    } else {
      updateSysCardDom(sys);
    }
  }

  /* ---------------- CSV 내려받기 ---------------- */
  function downloadReport() {
    var c = calc();
    var st = loadState();
    var rows = [];
    rows.push(['구분', '항목', '값']);
    rows.push(['기본', '데이터 모드', isSim() ? '가상 데이터(내부 검토용, 실제 실적 아님)' : '실제 계획']);
    rows.push(['기본', '기준일', isSim() ? SIM_ASOF + ' (10주차 가정)' : todayStr()]);
    rows.push(['기본', '범위', scopeText()]);
    rows.push(['기본', '추진기간', PROJECT_START + ' ~ ' + PROJECT_END]);
    rows.push(['KPI', '전체 진척률(%)', fmt1(c.overall)]);
    rows.push(['KPI', '계획 진척률(%)', fmt1(c.plan)]);
    rows.push(['KPI', '개발 진행률(%)', fmt1(c.devAvg)]);
    rows.push(['KPI', '적용 과제 절감시간(시간/월)', fmt1(c.appliedHours)]);
    rows.push(['KPI', '전체 적용 시 절감시간(시간/월)', fmt1(c.totalHours)]);
    rows.push(['KPI', '성과 달성률(%)', fmt1(c.metricAvg)]);
    rows.push(['KPI', '측정 지표 수', c.measuredCount]);
    rows.push(['KPI', '지연 과업(건)', c.delayed.length]);
    rows.push([]);
    rows.push(['부서별 현황', '부서', '과제 수', '적용 수', '월 절감시간(시간)', '과제 진척률(%)', '시스템 수', '시스템 평균(%)', '지연 과업(건)']);
    var d = data();
    var depts = st.dept !== 'all' ? [st.dept] : DEPTS.filter(availableDept);
    depts.forEach(function (dept) {
      var tasks = d.tasks.filter(function (t) { return t.dept === dept && scopeOnly(t); });
      var systems = d.systems.filter(function (s) { return s.dept === dept && scopeOnly(s); });
      var road = d.roadmap.filter(function (r) { return r.dept === dept && scopeOnly(r); });
      if (!tasks.length && !systems.length && !road.length) return;
      var applied = tasks.filter(function (t) { return t.stage === 'apply'; });
      rows.push(['부서별 현황', dept, tasks.length, applied.length,
        fmt1(sum(applied.map(function (t) { return n(t.hours); }))),
        fmt1(mean(tasks.map(function (t) { return stageInfo(t.stage).w; }))),
        systems.length, fmt1(mean(systems.map(function (s) { return sysScore(s.p); }))),
        road.filter(function (r) { return r.status === 'delayed'; }).length]);
    });
    rows.push([]);
    rows.push(['지연 과업', '주차', '과업명', '부서', '담당 구분', '목표일']);
    c.delayed.forEach(function (r) {
      rows.push(['지연 과업', r.week + '주차', r.title, r.dept, r.ownerType || '부서', r.due]);
    });
    downloadCsv('AX_종합현황_보고서_' + todayStr() + '.csv', rows);
    U.toast('종합현황 CSV 보고서를 내려받았습니다.');
  }
  function downloadTasks() {
    var list = taskDisplayList();
    if (!list.length) { U.toast('내려받을 과제가 없습니다.'); return; }
    var rows = [['ID', '과제명', '설명', '부서', '단계', '우선순위 점수', '월 절감시간(시간)', '목표일', '담당']];
    list.forEach(function (t) {
      rows.push([t.id, t.title, t.desc || '', t.dept, stageInfo(t.stage).label, fmtVal(t.priority), fmt1(n(t.hours)), t.due || '', t.owner || '']);
    });
    downloadCsv('AX_자동화과제_' + todayStr() + '.csv', rows);
    U.toast('자동화 과제 CSV를 내려받았습니다.');
  }
  function downloadDev() {
    var list = sysDisplayList();
    if (!list.length) { U.toast('내려받을 시스템이 없습니다.'); return; }
    var rows = [['시스템명', '부서', '범위', '난이도', '목표일', '요구정의(%)', '설계(%)', '개발(%)', '시험(%)', '배포(%)', '종합 진행률(%)', '상태', '연계']];
    list.forEach(function (s) {
      var p = s.p || {};
      var score = sysScore(p);
      rows.push([s.name, s.dept, s.scope || '', s.level || '', s.due || '',
        Math.round(clampPct(p.req)), Math.round(clampPct(p.design)), Math.round(clampPct(p.dev)), Math.round(clampPct(p.test)), Math.round(clampPct(p.deploy)),
        fmt1(score), sysStatus(score).label, s.live ? '공모 목록 ' + projectCount() + '건 연계 운영' : '']);
    });
    downloadCsv('AX_개발진행률_' + todayStr() + '.csv', rows);
    U.toast('개발 진행률 CSV를 내려받았습니다.');
  }
  function downloadMetrics() {
    var list = metricDisplayList();
    if (!list.length) { U.toast('내려받을 성과지표가 없습니다.'); return; }
    var rows = [['분류', '성과지표명', '설명', '부서', '기준값', '1월', '2월', '3월', '목표(안)', '단위', '달성률(%)']];
    var groups = metricGroups(list);
    groups.forEach(function (g) {
      list.filter(function (m) { return (m.group || '기타') === g; }).forEach(function (m) {
        var r = metricRate(m);
        rows.push([g, m.name, m.desc || '', m.dept,
          m.base == null ? '' : fmtVal(m.base), m.jan == null ? '' : fmtVal(m.jan), m.feb == null ? '' : fmtVal(m.feb), m.mar == null ? '' : fmtVal(m.mar),
          fmtVal(m.target), m.unit || '', r == null ? '미측정' : fmt1(r)]);
      });
    });
    downloadCsv('AX_성과지표_' + todayStr() + '.csv', rows);
    U.toast('AX 성과지표 CSV를 내려받았습니다.');
  }
  function downloadRoadmap() {
    var list = roadDisplayList();
    if (!list.length) { U.toast('내려받을 로드맵 과업이 없습니다.'); return; }
    var rows = [['주차', '과업명', '부서', '담당 구분', '목표일', '상태']];
    list.slice().sort(function (a, b) { return (n(a.week) - n(b.week)) || String(a.due || '').localeCompare(String(b.due || '')); }).forEach(function (r) {
      rows.push([Math.round(n(r.week)) + '주차', r.title, r.dept, r.ownerType || '부서', r.due || '', roadInfo(r.status).label]);
    });
    downloadCsv('AX_13주로드맵_' + todayStr() + '.csv', rows);
    U.toast('13주 로드맵 CSV를 내려받았습니다.');
  }

  /* ---------------- 이벤트 ---------------- */
  function goTab(id) {
    if (!rootEl) return;
    var H = window.HubNav;
    if (id === currentTab) { rerender(); return; }
    if (H && typeof H.go === 'function') H.go(id === 'overview' ? 'ax' : 'ax-' + id);
    else rerender();
  }

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el;

    if ((el = t.closest('[data-axtab]'))) { goTab(el.getAttribute('data-axtab')); return; }

    if ((el = t.closest('[data-ax-mode]'))) {
      var mode = el.getAttribute('data-ax-mode') === 'real' ? 'real' : 'sim';
      if (state.mode !== mode) {
        state.mode = mode;
        saveState();
        rerender();
        U.toast(mode === 'real' ? '실제 계획 모드입니다. 입력 내용만 표시됩니다.' : '가상 데이터 모드입니다. 실제 실적이 아닙니다.');
      }
      return;
    }
    if ((el = t.closest('[data-ax-scope]'))) {
      var sc = el.getAttribute('data-ax-scope') === 'plan' ? 'plan' : 'all';
      if (state.scope !== sc) {
        state.scope = sc;
        if (state.dept !== 'all' && !availableDept(state.dept)) state.dept = 'all';
        saveState();
        rerender();
      }
      return;
    }
    if ((el = t.closest('[data-ax-deptchip]'))) {
      var dd = el.getAttribute('data-ax-deptchip');
      if (state.dept !== dd) { state.dept = dd; saveState(); rerender(); }
      return;
    }
    if ((el = t.closest('[data-ax-taskview]'))) {
      var tv = el.getAttribute('data-ax-taskview') === 'table' ? 'table' : 'board';
      if (state.taskView !== tv) { state.taskView = tv; saveState(); rerender(); }
      return;
    }
    if ((el = t.closest('[data-ax-add]'))) {
      var kind = el.getAttribute('data-ax-add');
      if (kind === 'task') openTaskForm(null);
      else if (kind === 'system') openSystemForm(null);
      else if (kind === 'metric') openMetricForm(null);
      else if (kind === 'road') openRoadForm(null);
      return;
    }
    if ((el = t.closest('[data-ax-edit]'))) { openTaskForm(findById(data().tasks, el.getAttribute('data-ax-edit'))); return; }
    if ((el = t.closest('[data-ax-edit-sys]'))) { openSystemForm(findById(data().systems, el.getAttribute('data-ax-edit-sys'))); return; }
    if ((el = t.closest('[data-ax-edit-metric]'))) { openMetricForm(findById(data().metrics, el.getAttribute('data-ax-edit-metric'))); return; }
    if ((el = t.closest('[data-ax-edit-road]'))) { openRoadForm(findById(data().roadmap, el.getAttribute('data-ax-edit-road'))); return; }
    if ((el = t.closest('[data-ax-del]'))) { deleteRecord('task', el.getAttribute('data-ax-del')); return; }
    if ((el = t.closest('[data-ax-del-sys]'))) { deleteRecord('system', el.getAttribute('data-ax-del-sys')); return; }
    if ((el = t.closest('[data-ax-del-metric]'))) { deleteRecord('metric', el.getAttribute('data-ax-del-metric')); return; }
    if ((el = t.closest('[data-ax-del-road]'))) { deleteRecord('road', el.getAttribute('data-ax-del-road')); return; }
    if ((el = t.closest('[data-ax-csv]'))) {
      var w = el.getAttribute('data-ax-csv');
      if (w === 'report') downloadReport();
      else if (w === 'tasks') downloadTasks();
      else if (w === 'dev') downloadDev();
      else if (w === 'metrics') downloadMetrics();
      else if (w === 'roadmap') downloadRoadmap();
      return;
    }
    if ((el = t.closest('[data-ax-clearq]'))) {
      var tab = el.getAttribute('data-ax-clearq');
      if (state.query) delete state.query[tab];
      rerender();
      return;
    }
  }

  function onChange(e) {
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('input[data-ax-sys]')) { applySysInput(t, true); return; }
    if (t.matches('select[data-ax-dept]')) {
      var v = t.value;
      if (v !== 'all' && DEPTS.indexOf(v) < 0) v = 'all';
      if (v !== 'all' && !availableDept(v)) v = 'all';
      state.dept = v; saveState(); rerender(); return;
    }
    if (t.matches('select[data-ax-stage]')) {
      changeTaskStage(t.getAttribute('data-ax-stage'), t.value); return;
    }
    if (t.matches('select[data-ax-road]')) {
      changeRoadStatus(t.getAttribute('data-ax-road'), t.value); return;
    }
  }
  function onInput(e) {
    var t = e.target;
    if (t && t.matches && t.matches('input[data-ax-sys]')) applySysInput(t, false);
  }

  function onDragStart(e) {
    var t = e.target;
    var card = t && t.closest ? t.closest('[data-ax-card]') : null;
    if (!card) return;
    draggedId = card.getAttribute('data-ax-card');
    try {
      if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', draggedId); }
    } catch (err) {}
    card.classList.add('dragging');
  }
  function onDragEnd(e) {
    var t = e.target;
    var card = t && t.closest ? t.closest('[data-ax-card]') : null;
    if (card) card.classList.remove('dragging');
    if (rootEl) {
      var over = rootEl.querySelectorAll('.axColBody.over');
      for (var i = 0; i < over.length; i++) over[i].classList.remove('over');
    }
    draggedId = null;
  }
  function onDragOver(e) {
    var t = e.target;
    var col = t && t.closest ? t.closest('[data-ax-drop]') : null;
    if (!col || !draggedId) return;
    e.preventDefault();
    try { if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; } catch (err) {}
    if (!col.classList.contains('over')) col.classList.add('over');
  }
  function onDragLeave(e) {
    var t = e.target;
    var col = t && t.closest ? t.closest('[data-ax-drop]') : null;
    if (!col) return;
    if (e.relatedTarget && col.contains(e.relatedTarget)) return;
    col.classList.remove('over');
  }
  function onDrop(e) {
    var t = e.target;
    var col = t && t.closest ? t.closest('[data-ax-drop]') : null;
    if (!col) return;
    e.preventDefault();
    var id = draggedId;
    try { if (!id && e.dataTransfer) id = e.dataTransfer.getData('text/plain'); } catch (err) {}
    col.classList.remove('over');
    draggedId = null;
    if (!id) return;
    changeTaskStage(id, col.getAttribute('data-ax-drop'));
  }

  function bind(root) {
    if (!root) return;
    rootEl = root;
    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    root.addEventListener('input', onInput);
    root.addEventListener('dragstart', onDragStart);
    root.addEventListener('dragend', onDragEnd);
    root.addEventListener('dragover', onDragOver);
    root.addEventListener('dragleave', onDragLeave);
    root.addEventListener('drop', onDrop);
  }

  /* ---------------- 통합 검색 연결 ---------------- */
  function getSearchItems() {
    loadState();
    var d = data();
    return {
      tasks: d.tasks.map(function (t) {
        return {
          id: t.id, title: t.title,
          meta: [t.dept, stageInfo(t.stage).label, '월 ' + fmt1(n(t.hours)) + '시간'].filter(Boolean).join(' · '),
          hay: [t.title, t.desc, t.dept, stageInfo(t.stage).label, t.owner, t.due].join(' ')
        };
      }),
      systems: d.systems.map(function (s) {
        return {
          id: s.id, title: s.name,
          meta: [s.dept, '진행률 ' + fmt1(sysScore(s.p)) + '%', sysStatus(sysScore(s.p)).label].filter(Boolean).join(' · '),
          hay: [s.name, s.desc, s.dept, s.scope, s.level, sysStatus(sysScore(s.p)).label].join(' ')
        };
      }),
      metrics: d.metrics.map(function (m) {
        return {
          id: m.id, title: m.name,
          meta: [m.group, m.dept, m.desc].filter(Boolean).join(' · '),
          hay: [m.name, m.desc, m.group, m.dept, m.unit].join(' ')
        };
      })
    };
  }
  function setQuery(q, tab) {
    loadState();
    if (!state.query) state.query = {};
    if (!tab || ['tasks', 'dev', 'metrics', 'roadmap'].indexOf(tab) < 0) tab = 'tasks';
    state.query[tab] = String(q || '').trim();
    /* 지금 이 화면을 보고 있지 않으면 다음 render 에서 반영됩니다 */
  }

  return {
    render: render,
    bind: bind,
    TABS: TABS,
    getSearchItems: getSearchItems,
    setQuery: setQuery,
    calc: calc
  };
})();
