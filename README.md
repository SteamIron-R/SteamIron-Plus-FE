[README.md](https://github.com/user-attachments/files/35870422/README.md)
<p align="center">
  <img src="./docs/images/logo.png" width="280" alt="SteamIron" />
</p>

<h3 align="center">스팀다리미 Frontend — 찜한 Steam 게임의 가격을 추적하고 목표가 알림을 설정하는 웹</h3>
<p align="center"><sub>Track prices of your wishlisted Steam games and set target-price alerts.</sub></p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-0B5CAD?style=flat-square&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-6-0B5CAD?style=flat-square&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/React%20Router-7-0B5CAD?style=flat-square&logo=reactrouter&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4-0B2E59?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img src="https://img.shields.io/badge/Axios-0B2E59?style=flat-square&logo=axios&logoColor=white" />
  <img src="https://img.shields.io/badge/Recharts-0B2E59?style=flat-square" />
  <img src="https://img.shields.io/badge/GitHub%20Actions-3C8DE0?style=flat-square&logo=githubactions&logoColor=white" />
</p>

<p align="center">
  LG U+ 유레카 백엔드 4기 미니 프로젝트 · 2026.07.01 – 07.28 (4주) · 5인<br>
  <a href="https://github.com/Ureca-SteamIron/SteamIron-BE">Backend 저장소</a> — 기획, 아키텍처, 문제 해결은 백엔드 README에 정리되어 있습니다.
</p>

<br>

## 화면 <sub>Screenshots</sub>

<p align="center">
  <img src="./docs/images/main.png" width="100%" alt="메인 · Top 100 · 필터" />
  <br><sub>메인 — 전체 게임 · Top 100 · 내 찜, 장르 · 가격 · 할인율 필터</sub>
</p>

<table>
  <tr>
    <td align="center" width="55%"><img src="./docs/images/detail.png" alt="게임 상세" /></td>
    <td align="center" width="45%"><img src="./docs/images/dm.png" alt="Discord DM 알림" /></td>
  </tr>
  <tr>
    <td align="center"><sub>게임 상세 — 가격 변동 차트, AI 요약, 찜 · 알림 설정, 댓글</sub></td>
    <td align="center"><sub>Discord DM — 찜한 게임의 할인 시작 알림</sub></td>
  </tr>
</table>

<br>

## 페이지 <sub>Pages</sub>

| 경로 | 화면 | 내용 |
| --- | --- | --- |
| `/` | 메인 | 전체 게임 · Top 100 · 내 찜 탭, 정렬, 장르 · 가격 · 할인율 필터 |
| `/search` | 검색 결과 | 게임 이름 검색, 비슷한 게임 추천 |
| `/games/:gameId` | 게임 상세 | 가격 변동 차트, Gemini AI 요약, 찜 · 목표가 알림 설정, 댓글 · 대댓글 |
| `/login` | 로그인 | Discord 로그인, 자체 로그인 |
| `/auth/callback` · `/auth/account-setup` | 인증 | Discord OAuth 콜백, 첫 로그인 계정 설정 |
| `/notifications` | 알림 내역 | 받은 가격 알림 목록, Discord DM 알림 켜기 · 끄기 |
| `/me` | 마이페이지 | 내 정보, 찜한 게임, 등록한 가격 알림 관리 |

<br>

## 구현 포인트 <sub>Highlights</sub>

### 토큰 만료 시 자동 재발급
- Axios 인터셉터가 401 응답을 받으면 Refresh Token으로 Access Token을 재발급하고, **원래 요청을 다시 보냅니다.** 사용자는 로그인이 풀린 걸 느끼지 못합니다.
- 여러 요청이 동시에 401을 받아도 재발급 요청은 **한 번만** 보내고, 나머지 요청은 그 결과를 함께 기다립니다.
- 재시도한 요청이 또 401이면 무한 반복하지 않고 로그아웃 처리합니다.

### 접속한 주소에 맞춰 API 주소 자동 계산
- 개발 서버는 Tailscale 내부망에 있었고, **팀원마다 Tailscale IP가 달랐습니다.** API 주소를 환경변수로 고정하면 다른 IP로 접속한 팀원은 서버에 붙지 못했습니다.
- 그래서 API 주소와 Discord OAuth 리다이렉트 주소를 **지금 브라우저가 접속한 주소**(`window.location`) 기준으로 만들게 했습니다.

### 검색 자동완성
- 입력할 때마다 요청하지 않도록 **디바운스**를 걸었습니다.
- 늦게 도착한 이전 검색어의 응답이 최신 결과를 덮어쓰지 않도록, 요청마다 번호를 붙여 **마지막 요청의 응답만** 반영합니다.

### 그 밖에
- **가격 변동 차트**: Recharts로 게임별 가격 · 할인율 이력을 그립니다.
- **다크 / 라이트 테마**: 선택한 테마를 저장해 다음 방문에도 유지합니다.

<br>

## 배포 <sub>Deploy</sub>

```
develop 머지 → GitHub Actions (self-hosted 러너) → npm ci · build → Nginx가 dist 서빙 (:8080) → 팀원은 Tailscale 내부망으로 접속
```

백엔드와 같은 러너를 써서, 머지만 하면 프론트와 백엔드가 함께 최신 버전으로 반영됩니다. PR이 머지되면 Gemini가 변경 사항을 요약해 팀 Notion에 기록합니다.

<br>

## 폴더 구조 <sub>Structure</sub>

백엔드의 도메인 구조와 맞춰 **feature 기반**으로 구성했습니다.

```
src/
├─ pages/       라우트 단위 화면. 여러 feature를 조합만 하고 로직은 feature에 위임
├─ features/    도메인 기능 (BE 도메인과 1:1) — 기능별 컴포넌트 · API · 훅
│  ├─ auth/  game/  wishlist/  alert/  notification/  comment/  user/
├─ shared/      공용 코드 (BE global/* 에 대응)
│  ├─ api/          axios 인스턴스 · 인터셉터
│  ├─ components/   검색바, 필터, 정렬, 찜 버튼 등 공용 UI
│  ├─ hooks/  utils/  constants/  styles/
└─ assets/      정적 리소스
```

<br>

## 팀 <sub>Team</sub>

| 이름 | 역할 |
| --- | --- |
| **김재우** <sub>프로젝트 리더</sub> | Discord OAuth · Bot · 알림 히스토리 로직, 할인 목록 배치, CI/CD 디버깅 |
| **김어진** | 엔티티 · ERD 설계, 크롤링 스크립트, 내 찜 화면, Top 100 배치 로직, AI 요약 기능 |
| **김현정** | 회원 · Discord 계정 연동, MongoDB 알림 로그, Discord DM 연동, 웹 알림 내역 |
| **설진우** | 인증(Refresh Token), 메인 화면, CI/CD, 상세 페이지 구성 |
| **소서아** | 도커 환경 설정, ERD 세부 수정, 검색 기능, Kafka 구축 |

<br>

## 실행 방법 <sub>Getting Started</sub>

```bash
# 1. 예시 환경변수 복사
cp .env.example .env

# 2. 의존성 설치 후 실행 (http://localhost:5173)
npm install
npm run dev
```

> `.env`는 커밋되지 않습니다. `VITE_` 접두사 변수는 빌드 결과물에 그대로 노출되므로 비밀 값을 넣지 마세요.

<details>
<summary><b>브랜치 · 커밋 컨벤션</b></summary>

```
main         배포/시연 가능한 안정 버전 (직접 push 금지)
 └ develop   개발 통합 브랜치 ← feat/* 브랜치는 여기서 분기, 여기로 PR
```

```
feat: 로그인 페이지 UI 구현
fix: 검색 결과 무한스크롤 중복 로드 수정
```

자세한 규칙은 [CONVENTIONS.md](CONVENTIONS.md)를 참고하세요.

</details>
