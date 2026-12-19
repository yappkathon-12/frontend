# YAPP 해커톤 프론트엔드

Next.js + TypeScript. API는 별도 [`backend`](https://github.com/yappkathon-12/backend)에서 제공하며, 계약이 확정되기 전에는 샘플 데이터로 화면을 작업합니다.

## 둘이 동시에 작업할 때

1. `main`에서 기능별 브랜치를 따고, 완료하면 `main`으로 PR을 엽니다. `develop`은 두지 않습니다.
2. 진입·초대·일정 작성은 `src/features/onboarding/`, 트리 홈·기록·상세는 `src/features/tree/`에 둡니다. `src/app/`의 각 라우트는 담당 화면만 수정합니다.
3. 루트 레이아웃, 공통 스타일, 패키지/락파일은 초기 세팅 담당 한 명이 먼저 올립니다. 이후 공통 파일 변경은 작업을 시작하기 전에 맞춥니다.
4. PR 전 최신 `main`을 반영하고, 360px에서 핵심 기능이 모두 보이고 동작하는지 직접 확인합니다. PC에만 있는 필수 조작은 두지 않습니다.

`.env.local`과 비밀키는 커밋하지 않습니다.
