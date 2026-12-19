# Merry Us · YAPP 프론트엔드

**[화면별 작업 지침과 담당별 에이전트 프롬프트](docs/frontend-handoff.md)** · [9개 경로 대조표](docs/frontend-handoff.md#routes) · [장식 규격](docs/frontend-handoff.md#ornaments) · [복사용 프롬프트](docs/frontend-handoff.md#prompts)

각자 보낸 크리스마스 하루를 기록하고 친구들과 한 그루에 모읍니다. 팀이 선택한 한 열 시안을 Next.js App Router에서 실행합니다. PC는 최대 616px, 모바일은 폭 360px부터 같은 트리와 기록 버튼을 씁니다.

## 지금 실행하기

```sh
git clone --branch chore/merry-us-baseline https://github.com/yappkathon-12/frontend.git
cd frontend
npm ci
npm run dev
```

이미 복제했다면 작업을 보존하고 `git fetch origin` 후 기준 브랜치를 확인합니다. 기준본 병합 후에는 `main`에서 시작합니다. Node.js 22에서 확인했습니다. 시안에는 환경 변수나 계정이 필요 없습니다.

- [트리 홈](http://localhost:3000/#home)에서 인원 버튼 → 친구 → 타임테이블, 또는 기록 남기기 → 트리에 걸기 → 새 장식 → 댓글을 확인합니다.
- [처음 방문](http://localhost:3000/#landing) · [초대](http://localhost:3000/#invite) · [마지막 기록](http://localhost:3000/#last) · [회고](http://localhost:3000/#closed) · [전체 31장면](http://localhost:3000/#board)
- 개발 서버가 다른 포트를 출력하면 위 주소의 포트를 바꿉니다. 검사 명령은 `npm run typecheck`와 `npm run build`입니다.

**현재 Next.js 화면 경로는 `/` 하나입니다.** 기본 진입은 트리 홈입니다. `#` 뒤는 시연 상태입니다. 이름과 기록은 예시이고 입력·사진은 이 브라우저에 남을 수 있습니다. 테스트 자료만 사용하세요. 실제 초대, 익명 인증, 서버 저장·권한, 사진 업로드, 실시간 동기화와 자정 자동 전환은 미연결입니다. [NestJS 백엔드](https://github.com/yappkathon-12/backend)의 확인된 액션부터 연결합니다.

## 독립 개발 범위

각 담당자가 자기 화면의 UI·UX, 상태, 검증, API 연결을 결정합니다. 아래 10칸은 작업 단위이며 기획 화면은 9개입니다.

| 작업 | 서윤 · [feat/onboarding](https://github.com/yappkathon-12/frontend/tree/feat/onboarding) · `src/features/onboarding/` | 명기 · [feat/tree](https://github.com/yappkathon-12/frontend/tree/feat/tree) · `src/features/tree/` |
| --- | --- | --- |
| 1 | 랜딩·세션 판별·내 트리 | 트리 홈·친구 목록 |
| 2 | 닉네임과 초대 복귀 | 멤버별 타임테이블 조회 |
| 3 | 트리 생성·초대 링크 발급 | 기록 작성·수정·삭제·건너뜀 |
| 4 | 초대 미리보기·참여·만석·재진입 | 오너먼트 상세·댓글 |
| 5 | 장식 배정 화면·내 일정 작성·수정·확정 | 완주·별·읽기 전용 회고·공용 장식 에셋·모션 |

| 화면 | 단일 담당 | 편집 경로 · `src/app/` 아래 진입 파일과 기능 폴더 |
| --- | --- | --- |
| 랜딩·내 트리 | 서윤 | `page.tsx` · `onboarding/Landing.tsx` |
| 닉네임 | 서윤 | `start/page.tsx` · `onboarding/Nickname.tsx` |
| 트리 만들기 | 서윤 | `new/page.tsx` · `onboarding/CreateTree.tsx` |
| 초대 | 서윤 | `t/[code]/page.tsx` · `onboarding/Invite.tsx` |
| 내 장식 배정 | 서윤 | `trees/[id]/ornament/page.tsx` · `onboarding/Ornament.tsx` |
| 일정 작성·확정 | 서윤 | `trees/[id]/plan/page.tsx` · `onboarding/Plan.tsx` |
| 홈·조회·완주·회고 | 명기 | `trees/[id]/page.tsx` · `tree/Room.tsx` 외 홈 하위 컴포넌트 |
| 기록 작성·수정 | 명기 | `trees/[id]/items/[itemId]/record/page.tsx` · `tree/RecordForm.tsx` |
| 장식 상세·댓글 | 명기 | `trees/[id]/records/[recordId]/page.tsx` · `tree/RecordDetail.tsx` |

표의 기능 폴더는 `src/features/` 기준입니다. 경로는 앞으로 작성할 파일을 포함합니다. 진입 쪽이 랜딩을 연결할 때 현재 해시 시안은 별도 미리보기로 보존합니다.

- `src/features/onboarding/`은 진입과 **일정 편집**을, `src/features/tree/`는 **일정 조회**와 기록을 맡습니다. 각자 담당 라우트와 기능 폴더에서 구현합니다. 공동 승인이나 같은 파일 동시 편집은 필요 없습니다.
- 진입 쪽이 세션·공통 호출·공유 데이터 형식의 단일 담당입니다. 생성·참여 후 `roomId`, `memberId`를 유지하고 확정 후 홈으로 넘깁니다. 일정은 서버가 부여한 `itemId`로 식별합니다. 트리 쪽은 장식 원본과 매핑을 관리합니다. 양쪽 모두 인증, 소유권, 마감 시각과 입력 검증을 지킵니다.
- 기준본의 공통 틀과 스타일은 `src/app/layout.tsx`, `src/app/story.css`, 시안 진입은 `src/app/page.tsx`입니다. `public/preview/`에는 시안 스크립트·이미지·글꼴과 OFL 문서가 있습니다. 실제 기능은 시안 전역 스크립트를 함께 수정하지 않고 담당 폴더에서 교체합니다.

## 합치는 순서

1. [초기화 PR #1](https://github.com/yappkathon-12/frontend/pull/1)을 먼저 `main`에 병합합니다.
2. 기준본은 #1의 `chore/next-typescript-bootstrap`을 바탕으로 합니다. #1 병합 후 기준본 PR의 대상이 `main`인지 확인하고 필요하면 변경한 뒤 기준본만 병합합니다. 초기화 브랜치로 먼저 병합하지 않습니다.
3. 같은 기준본 병합 커밋에서 시작합니다. 미커밋 작업을 보존하고 각자 기존 기능 브랜치에서 `git fetch origin`과 `git merge origin/main`으로 반영합니다. 각자 자기 브랜치에서만 커밋·푸시합니다. 공통 API·세션 변경 때만 합의합니다.
4. 함께 합치기로 하면 각각 `main` 대상 PR을 엽니다. 별도 필수 리뷰 단계는 없습니다. 명기님의 병합 지시가 오면 Astra가 두 PR의 빌드와 일정 확정 → 트리 홈 인계를 검증합니다. 첫 PR 병합 후 두 번째 브랜치에 최신 `main`을 반영하고 충돌·빌드·인계 동작을 다시 확인한 뒤 두 번째 PR을 병합합니다. 강제 푸시는 하지 않습니다.

PR 검수 시 360×800, 360×600, 넓은 화면에서 담당 흐름과 실패 후 재시도를 확인합니다. 샘플 검증과 실제 두 기기 검증 결과를 구분합니다. 키·토큰·환경 파일·개인 사진·검수 로그는 저장소에 올리지 않습니다.
