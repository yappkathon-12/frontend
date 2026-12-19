# Merry Us · YAPP 프론트엔드

친구들과 크리스마스 일정을 만들고, 기록을 오너먼트로 걸어 함께 트리를 꾸미는 원페이지 웹앱입니다. Next.js + TypeScript를 사용하며 API는 [NestJS 백엔드](https://github.com/yappkathon-12/backend)에서 제공합니다.

## 팀원 빠른 시작

- 진입·닉네임·초대·트리 생성·일정 작성: [feat/onboarding](../../tree/feat/onboarding), `src/features/onboarding/`
- 트리 홈·타임테이블 보기·기록·장식 상세/댓글: [feat/tree](../../tree/feat/tree), `src/features/tree/`
- 공통 헤더·레이아웃·전역 CSS·패키지와 락파일은 먼저 한 사람이 정리합니다. 각 기능 브랜치에서는 담당 화면 폴더와 라우트만 수정하세요. 공통 파일을 바꿔야 하면 먼저 팀에서 맞춥니다.

### 처음 시작할 때

```sh
git clone https://github.com/yappkathon-12/frontend.git
cd frontend
git fetch origin
git switch --track origin/feat/onboarding  # 트리/기록 담당은 origin/feat/tree
```

Next.js 초기 PR이 `main`에 합쳐져 `package-lock.json`이 보이면, 기능 브랜치에서 `git fetch origin && git merge origin/main` 후 `npm ci`, `npm run dev` 순서로 실행합니다. 합쳐지기 전엔 각자 Next.js를 새로 초기화하지 마세요. 첫 PR과 기능 PR의 대상은 모두 `main`입니다. `develop` 없이 작업하고, 기능 브랜치를 강제로 덮어쓰지 않습니다.

### 화면·연동 기준

1. 현재 승인 방향은 중앙 한 열 원페이지입니다. 360px부터 동작하고 PC에서는 약 616px까지 넓어집니다. 트리와 타임테이블은 같은 화면의 탭, 기록·장식 상세는 오버레이로 열려 닫으면 이전 탭과 위치로 돌아옵니다. 공유 초대 주소는 직접 진입과 새로고침을 지원합니다.
2. API 연결 전 샘플 데이터에는 샘플 표시를 붙이고, 실제 엔드포인트·요청/응답·인증 계약은 백엔드팀과 확인 후 공용 래퍼에 모읍니다. 토큰이나 `.env.local`은 커밋하지 않습니다.
3. PR 전 360px에서 일정 → 기록 → 새 장식이 열리는 흐름, 넓은 화면에서 같은 흐름, 짧은 모바일 화면에서 저장 버튼과 시트가 잘리지 않는지 확인하세요. 팀원에게 전달할 때는 PR에 확인한 화면이나 캡처 한 장을 붙입니다.
