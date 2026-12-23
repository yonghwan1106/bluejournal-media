import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { mock } from "node:test";
import type { SourceItem } from "../src/lib/daily-gyeonggi-news";

// The importer is server-only. Mock the marker in this isolated Node test,
// without changing runtime conditions for React or Next.js.
mock.module("server-only", { defaultExport: {} });
const importer = import("../src/lib/daily-gyeonggi-news");

const date = "2026-12-22";
const cityUrl = "https://www.yongin.go.kr/user/bbs/BD_selectBbs.do?q_bbsCode=1020&q_bbscttSn=";
function item(id: string, title: string, type: SourceItem["type"] = "yongin"): SourceItem {
  return {
    key: id, type, source: "용인특례시", sourceLabel: "용인시 보도자료",
    sourceUrl: cityUrl + id, listedTitle: title, listedDate: date,
    fallbackImageUrl: "https://example.test/test.jpg",
  };
}

// Test the actual production extractor, including HTML building, without
// hitting the network or mirroring assets / writing to the article database.
const extract = async (html: string, source: SourceItem) => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(String(url), source.sourceUrl);
    return new Response(html);
  };
  try {
    return await (await importer).extractArticle(source, date, { mirrorAssets: false });
  } finally {
    globalThis.fetch = original;
  }
};

function cityHtml(title: string, paragraphs: string[]) {
  return `<!doctype html><html><body><nav>사이트 메뉴</nav>
<table id="contentsTable"><tbody>
<tr><th>제목</th> <td class="title">${title}</td></tr>
<tr><th>부서명</th> <td>공보관</td> <th>등록일자</th> <td>2026-12-22 08:02:00</td></tr>
<tr><th>파일</th><td>첨부자료.hwp</td></tr>
<tr><td class="tview_desc"><div class="image"><img src="/webcontent/upload/bbs/test.jpg"></div>
<div class="txt">${paragraphs.map(p => `<p>${p}</p>`).join("\n")}</div>
<div>본 저작물은 "공공누리" 출처표시 조건에 따라 이용할 수 있습니다.</div></td></tr>
</tbody></table><div>이전글 다음글 목록 만족도 조사</div></body></html>`;
}

// Reconstructed article text from the city press release as observed in the live browser.
// The fixture's table shape matches the actual separately captured reading-marathon table.
const football = [
  "- 이상일 시장, 내년 관람권 구매…“내년에도 시민과 함께 용인FC의 활약을 응원할 것” -",
  "용인특례시(시장 이상일)는 2027년 K리그2에 참가하는 (재)용인시시민프로축구단(용인FC)의 연간 홈경기 관람권(시즌권) 판매가 21일부터 시작된다고 밝혔다.",
  "구단주인 이 시장은 지난달 28일 용인FC의 올 시즌 마지막 홈경기를 직접 관람하며 한 해 동안 애쓴 선수단을 격려하고 성원해 준 시민에게 감사 인사를 전한 데 이어 내년에도 용인FC가 시민들에게 희망을 전해주길 바라는 마음으로 2027년 프리미엄 좌석 관람권을 구매했다.",
  "이 시장은 “구단주이기 이전에 시민의 한 사람으로서 바쁜 일정을 소화하면서도 가능한 한 직접 미르스타디움을 찾아 경기를 관람하고 시민과 소통하기 위해 연간 관람권을 구매했다”며 “경기장에서 시민과 함께 용인FC를 응원하는 것은 단순한 스포츠 관람에서 벗어나 용인이라는 생활공동체의 일원으로서 애향심을 다지는 것”이라며 시민과 함께하는 구단 문화를 강조했다.",
  "이 시장은 “용인FC가 창단 첫 해 시민 여러분의 관심과 응원 속에 안정적으로 시즌을 마무리했다”며 “내년에도 시민들과 함께 경기장에서 응원하면서 선수들에게 힘을 보태겠다”고 애정을 나타냈다.",
  "이 시장은 올 1월에도 용인FC가 K리그2 첫 시즌에서 맹활약하길 바라며 2026년 관람권을 구매한 바 있다.",
  "프리미엄석은 19만9000원, W석은 성인 17만 3000원(티켓북형)부터 18만 3000원(카드형), 청소년은 11만 2500원(티켓북형)부터 12만 2500원(카드형)이다.",
  "E/N석은 성인 12만 6000원(티켓북형)부터 13만 6000원(카드형), 청소년은 7만 5400원(티켓북형)부터 8만 5400원(카드형)이다.",
  "내년엔 용인미르스타디움에서 총 18경기가 열린다.",
  "시즌권은 용인FC 공식 누리집(https://yonginfc.co.kr/)과 티켓링크 누리집(https://www.ticketlink.co.kr/sports)에서 구매할 수 있다.",
  "올 1월 4일 창단한 용인FC는 ‘2030년 K리그1 승격’을 목표로 올해 ‘하나은행 K리그2 2026’에 참가해 최종 14위로 시즌을 마쳤다.",
];
const setup = Array.from({ length: 7 }, (_, i) =>
  `보도자료의 ${i + 1}번째 일반 설명입니다. 시민들에게 중요한 행정서비스 안내는 이후에 이어집니다.`);
const parking = [
  "- 빈집 공공활용사업으로 354㎡ 부지에 주차 공간 12면 확보…2029년 7월 24일까지 무료 개방 -",
  "용인특례시는 빈집 공공활용사업으로 처인구 마평동에 주민과 인근 상가 이용객을 위한 무료 주차장을 조성했다.",
  "장기간 방치된 빈집으로 인한 안전사고와 범죄를 예방하고 도시미관과 주민 생활환경을 개선하기 위해 추진한다.",
  "처인구 마평동 740-29번지 일대에 빈집을 철거하고 차량 12대를 주차할 수 있는 임시주차장을 조성했다.",
  "주차장은 2029년 7월 24일까지 시민 누구나 무료로 이용할 수 있다.",
];

test("용인FC: 실제 원문 뒤쪽 E/N 가격, 경기 수, 구매처 보존", async () => {
  const title = "용인특례시, 용인FC 2027년 경기 관람권 21일부터 판매";
  const result = await extract(cityHtml(title, football), item("20261222080200656", title));
  for (const term of ["E/N석", "18경기", "티켓링크", "ticketlink.co.kr/sports", "최종 14위"]) assert.ok(result.bodyHtml.includes(term), term);
  assert.ok(result.bodyText.length <= 400, "목록 요약 길이 유지");
  assert.ok(!result.bodyHtml.includes("첨부자료.hwp"));
  assert.ok(!result.bodyHtml.includes("이전글 다음글 목록"));
  assert.ok(!result.bodyHtml.includes("공공누리"));
});

test("독서마라톤: 실제 공식 HTML에서 정회원, 접수 마감, 완주 기준 보존", async () => {
  const title = "용인특례시, 내달 2일 ‘2027년 독서마라톤 대회’ 시작";
  const html = readFileSync(new URL("./fixtures/daily-yongin-reading-20261222.html", import.meta.url), "utf8");
  const result = await extract(html, item("20261222080141730", title));
  for (const term of ["정회원", "9월 30일", "lib.yongin.go.kr", "80권 이상", "50편 이상", "완주 인증서"]) assert.ok(result.bodyHtml.includes(term), term);
  assert.ok(!result.bodyHtml.includes("공공누리"));
});

test("반려동물: QR·등록 대행기관·현장 장치 등록 구분을 보존하는 합성 회귀 입력", async () => {
  const title = "반려동물 등록절차 행정 서비스";
  const lines = [...setup, "지정 등록대행기관 또는 안내 포스터에서 QR코드를 확인할 수 있다.",
    "장치 삽입이나 부착이 필요한 경우 등록대행기관에서 진행하고, 신청은 본인 인증 후 완료한다."];
  const result = await extract(cityHtml(title, lines), item("20261222080107922", title));
  for (const term of ["QR코드", "등록대행기관", "장치 삽입", "본인 인증"]) assert.ok(result.bodyHtml.includes(term), term);
});

test("마평동 주차장: 기존 게시 기사 핵심 사실 보존", async () => {
  const title = "용인특례시, 처인구 마평동 방치 빈집 철거해 무료 주차장 조성";
  const result = await extract(cityHtml(title, parking), item("20261222080126330", title));
  for (const term of ["740-29", "12대", "2029년 7월 24일", "무료"]) assert.ok(result.bodyHtml.includes(term), term);
});

test("목록 단어 및 18자 미만의 실용 안내를 지우지 않음", async () => {
  const title = "새로운 안내 자료";
  const lines = [...setup, "목록에서 신청 대상을 확인할 수 있다.", "신청은 무료.", "아래 내용은 첨부 PDF 안내입니다: https://example.test/guide.pdf"];
  const result = await extract(cityHtml(title, lines), item("synthetic", title));
  for (const term of ["목록에서 신청 대상", "신청은 무료.", "guide.pdf"]) assert.ok(result.bodyHtml.includes(term), term);
  assert.ok(!result.bodyHtml.includes("사이트 메뉴"));
});

test("용인시 본문 영역이 없으면 탐색 메뉴를 기사로 발행하지 않음", async () => {
  const title = "새로운 안내 자료";
  const html = cityHtml(title, setup).replace('class="txt"', 'class="changed"');
  await assert.rejects(extract(html, item("bad-layout", title)), /용인 본문 영역/);
});

test("인천 전용 본문 영역도 일곱 문단 이후의 안내를 보존", async () => {
  const title = "인천시 사업 안내";
  const lines = [...setup, "시민은 신청 마감일인 12월 31일까지 온라인으로 접수할 수 있다."];
  const html = `<div class="board-view-title-wrap"><h3 class="board-view-title">${title}</h3></div><div class="board-view-meta">2026-12-22</div><div class="board-view-contents">${lines.map(p=>`<p>${p}</p>`).join("")}</div><nav>이전글 다음글 지도</nav>`;
  const result = await extract(html, item("incheon", title, "incheon"));
  assert.ok(result.bodyHtml.includes("12월 31일까지"));
  assert.ok(!result.bodyHtml.includes("이전글 다음글 지도"));
});

test("본문 경계가 불명확한 기존 fallback은 과다 노출 방지용 7개 제한 유지", async () => {
  const title = "인천시 사업 안내";
  const lines = [...setup, "탐색 메뉴에서 유래한 긴 문장으로 기사 본문이 아닐 수 있는 내용입니다."];
  const html = `<title>${title}</title><div class="board-view-meta">2026-12-22</div>\n${lines.join("\n")}\n`;
  const result = await extract(html, item("fallback", title, "incheon"));
  assert.ok(!result.bodyHtml.includes("탐색 메뉴에서 유래한"));
});

test("단일 긴 본문도 일곱 개 분할 조각을 넘는 마지막 문장을 보존", async () => {
  const title = "긴 공지의 안전한 추출";
  const long = Array.from({length: 30}, (_, i) => `이것은 ${i + 1}번째 문장으로 긴 보도자료에서 발생할 수 있는 여러 조건을 충분히 설명하며 안내 내용을 유지하는지 검증하기 위한 문장이다.`).join(" ");
  const result = await extract(cityHtml(title, [long + " 최종 신청은 2027년 1월 8일까지 온라인으로 접수한다."]), item("long", title));
  assert.ok(result.bodyHtml.includes("2027년 1월 8일까지"));
  assert.ok(result.bodyHtml.includes("30번째 문장"));
});

test("용인 본문에 포함된 인라인 스크립트는 게시하지 않음", async () => {
  const title = "안전한 행정서비스 안내";
  const lines = [...setup, "정상 본문 <script>window.fakeInternalScript = 'secret-test-marker'</script> 마지막 신청 안내"];
  const result = await extract(cityHtml(title, lines), item("sanitized", title));
  assert.ok(!result.bodyHtml.includes("secret-test-marker"));
  assert.ok(result.bodyHtml.includes("마지막 신청 안내"));
});
