# 로봇 운행 적합지역 분석 (서울) — 데모

로봇 도입 전에 도시 보행 공간의 물리적 운행조건(폭·경사·단차·장애물)을 분석해
실증 후보지, 현장 확인 대상, 시설 개선 구간을 미리 파악하는 서비스 데모입니다.

- 보고 화면(조작 없음): `https://<계정>.github.io/seoul-robot-env/`
- 오프라인 보고용 파일(서울 전체 데이터 내장): `https://<계정>.github.io/seoul-robot-env/seoul-report.html`
- 작업 화면: 위 주소 뒤에 `#/sites` (보고 화면에서 Esc 또는 하단 '상세 분석 화면')

## 폴더
| 경로 | 내용 |
|---|---|
| `src/` | 화면 원본. 여기만 고치면 됨 (`shell.html`, `*.js`, `style.css`, 개념도 데이터 `data.json`) |
| `data/` | 서울 25개 구 보행 선형 (데이터 갱신 워크플로가 커밋) |
| `tools/build-app.mjs` | `src/` → `index.html` 한 파일로 묶기 |
| `tools/build-seoul-data.mjs` | OpenStreetMap + 고도 API로 `data/` 생성 |
| `tools/make-offline.mjs` | 데이터 내장 오프라인 HTML 생성 |
| `tests/` | 회귀 검증 스크립트(Playwright, 로컬 실행용) |

## 고치는 흐름
- **화면 수정** → `src/` 수정 후 main 에 푸시 → '앱 배포'가 1~2분 안에 반영 (데이터는 다시 받지 않음)
- **데이터 갱신** → Actions → '서울 보행 데이터 갱신' → Run workflow (특정 구만 다시 받기 가능). 매주 월 03:17 자동
- 로컬 확인: `node tools/build-app.mjs && python3 -m http.server` (데이터는 `data/` 가 있어야 서울 전체 모드)

## 처음 한 번
Settings → Pages → Source 를 **GitHub Actions** 로 바꾸고, Actions 에서 '서울 보행 데이터 갱신' 을 한 번 실행합니다.

## 데이터와 한계
- 보행 선형·폭 태그·공간 유형: © OpenStreetMap contributors (ODbL). 경사: Open-Meteo 고도 API 기반 평균 경사 추정
- 단차·장애물: 공개 데이터 없음 → 시연 모드 가상값 / 실데이터 모드 미확인
- 물리적 공간조건 기반 사전 적합성 분석이며, 최종 운행 여부는 안전성·법적 요건과 현장 실증으로 결정
