# 마감노트 DueNote

흩어진 과제·시험 마감을 한곳에 모아 **D-day 순으로** 보여 주는 정적 웹앱입니다.
2026-2학기 프로젝트관리 과제(소프트웨어 프로젝트 기획 및 MVP 개발) 제출물입니다.

- 웹앱 실행 URL: https://doyun-202003793.github.io/202003793_Hwang-Doyun/
- 기술: HTML / CSS / JavaScript (서버·로그인 없음, 데이터는 브라우저 localStorage에 저장)

## 주요 기능 (MVP R01~R10)
- 마감 등록(시각을 비우면 23:59), 수정, 2단계 삭제
- 마감 임박 순 정렬, D-day 표시
- 3일(72시간) 이내 '임박', 마감 지난 항목 '지남' 강조
- 완료 처리 및 완료 영역 분리
- 과목별 필터, 남은 일·임박·지남 요약

## 프로젝트 문서
| 문서 | 내용 |
|---|---|
| [01_charter.md](docs/01_charter.md) | 프로젝트 헌장 |
| [02_user.md](docs/02_user.md) | 사용자 분석 |
| [03_requirements.md](docs/03_requirements.md) | 요구사항 후보 |
| [04_requirements_mvp.md](docs/04_requirements_mvp.md) | MVP 범위 확정 |
| [05_plan.md](docs/05_plan.md) | 작업 계획 |
| [06_design.md](docs/06_design.md) | 설계 |
| [07_check.md](docs/07_check.md) | 검증 결과 |

## 로컬 실행
`index.html`을 브라우저로 열면 됩니다.
