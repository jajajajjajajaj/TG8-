# 킹샷 TG 계산기 (TG 업그레이드 + 순금 진급 연구)

기준표 수치는 Supabase에 저장되고(누구나 읽기), 로그인한 관리자만 수정할 수 있습니다.
링크를 공유받은 사람은 각자 브라우저에서 보유 자원을 넣고 계산합니다(입력값은 저장되지 않음).

구조: Vite + React → GitHub → Vercel 자동 배포 / 데이터 · 인증: Supabase

---

## 1. Supabase 설정

1. https://supabase.com 에서 새 프로젝트 생성 (리전은 Northeast Asia(Seoul) 추천)
2. 왼쪽 메뉴 **SQL Editor** → `supabase/schema.sql` 내용을 통째로 붙여넣고 **Run**
   - 테이블 3개(`tg8_costs`, `tg8_box_values`, `tg8_admins`), 기준 데이터, RLS 정책이 만들어집니다.
3. **Authentication → Users → Add user** 로 관리자 계정 생성 (이메일 + 비밀번호, "Auto Confirm User" 체크)
4. 다시 **SQL Editor** 에서 아래를 본인 이메일로 바꿔 실행 (관리자 등록):
   ```sql
   insert into public.tg8_admins (user_id, note)
   select id, '관리자' from auth.users where email = 'YOUR_EMAIL@example.com'
   on conflict (user_id) do nothing;
   ```
5. **Project Settings → API** 에서 두 값을 복사해 둡니다:
   - `Project URL`
   - `anon public` 키 (service_role 키는 절대 프론트에 넣지 마세요)

> Authentication → Providers → Email 에서 "Confirm email"이 켜져 있어도, Add user 시 Auto Confirm을 체크했으면 바로 로그인됩니다.

6. 구간 추가: `add_tg1-5.sql`(Lv30→TG1~TG4→TG5), `add_tg9-10.sql`(TG8→TG9·TG9→TG10)을 SQL Editor에서 실행
   - 이미 운영 중인 DB에도 그대로 실행하면 됩니다 (있는 행은 건너뜀)

## 2. GitHub에 올리기

```bash
cd tg8-calculator
git init
git add .
git commit -m "TG8 건설 계산기"
git branch -M main
git remote add origin https://github.com/<아이디>/tg8-calculator.git
git push -u origin main
```
(`.env`는 `.gitignore`에 있어 올라가지 않습니다. 키는 Vercel에서 넣습니다.)

## 3. Vercel 배포

1. https://vercel.com → **Add New → Project** → 방금 올린 GitHub 저장소 Import
2. Framework Preset은 **Vite** 로 자동 감지됩니다 (Build: `vite build`, Output: `dist`)
3. **Environment Variables** 에 추가:
   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | Supabase Project URL |
   | `VITE_SUPABASE_ANON_KEY` | anon public 키 |
4. **Deploy** → 완료되면 `https://tg8-calculator-xxxx.vercel.app` 같은 공개 링크가 생깁니다.
   이후 GitHub `main`에 push 할 때마다 자동으로 재배포됩니다.

## 4. 순금 연구 계산기 (`#basic` 탭)

전쟁아카데미 일반 순금 연구(T11 해제 트리) 30개 연구(264레벨) 데이터를 내장. 보병·기병·궁병 3트리, 각각
대대 → 치명/체력 → 공격/방어 → 군단병 → T11 해제 → 치료/구급/훈련 순.
- 레벨별로 전쟁아카데미 TG 요구(1~5)와 선행 연구 레벨이 다르게 걸려 있어 그대로 반영
- 화면·기능은 순금 진급 연구 탭과 동일 (시뮬레이션 / 목표 계산 / 기준표)
- 데이터는 `src/research/basicData.js`

## 5. 순금 진급 연구 계산기 (`#research` 탭)

kingshotdata.com / kingshot.net 의 Advanced Truegold Research 92개 연구(1,010레벨) 데이터를 내장.
- 보유 자원(빵·목재·석재·철광·골드·순금 가루·정련 순금)과 현재 연구 레벨, 전쟁아카데미 TG 레벨을 넣으면
  선행 조건을 지키면서 **지금 자원으로 어디까지 올릴 수 있는지** 순서대로 보여줌
- 목표 연구·레벨을 고르면 선행 연구까지 포함한 총 필요 자원과 부족분 계산
- 연구 기준표 탭에서 레벨별 비용·시간 확인
- 입력값은 브라우저(localStorage)에만 저장됨. 데이터는 `src/research/` 에 하드코딩 (수정 시 GitHub에서 파일 편집 → 자동 재배포)

## 6. 정련순금 제련 계산기 (`#refine` 탭)

순금 도가니 제련 확률표(구간별 가격 20/50/100/130/160, 주 최대 100회, 하루 첫 1회 50% 할인)를 내장.
목표 정련순금과 기간(주)을 넣으면 순금이 가장 적게 드는 주차별 제련 횟수와 "1일차 X회 → 이후 하루 1회" 일정을 계산.
데이터·로직은 `src/Refine.jsx`.

## 7. 영주 장비·보석 계산기 (`#gear` 탭)

영주 장비 강화표(58레벨: 비단·금사·설계 스케치)와 영주 보석 강화표(22레벨: 보석 매뉴얼·보석 도면)를 내장.
부위별(6부위) / 보석별(6부위 × 3개) 현재 → 목표 레벨을 넣으면 필요 재료 합계와 보유 대비 부족분을 계산. 데이터·로직은 `src/Gear.jsx`.

## 8. 펫 성장 계산기 (`#pet` 탭)

등급별(하양·초록·파랑·보라·노랑) 펫 사료 / 성장 교본 / 영양제 / 진급 메달 비용표를 내장.
등급·현재 → 목표 레벨·마리 수를 넣으면 필요 재료 합계와 보유 대비 부족분을 계산 (기본: 50→60 = 50 돌파 + 51~60 사료).
데이터·로직은 `src/Pet.jsx`.

## 8. 사용법

- 공개 링크: 누구나 계산기 사용
- 관리자: 오른쪽 위 **관리자** 버튼(또는 주소 뒤에 `#admin`) → 로그인 → 수치 수정 → **변경사항 저장**
  - 저장 즉시 모든 사용자가 새로고침하면 반영됩니다.
  - 관리자 목록에 없는 계정으로 로그인하면 저장이 거부됩니다(RLS).

## 9. 로컬에서 돌려보기

```bash
npm install
cp .env.example .env    # 값 채우기
npm run dev
```
`.env`가 없으면 내장 기본 수치로 동작합니다(관리자 기능은 비활성).

## 파일 구성

```
index.html
src/main.jsx          진입점
src/App.jsx           데이터 로드 + 계산기/관리자 전환
src/Calculator.jsx    계산 로직·화면
src/Admin.jsx         관리자 로그인·기준표 편집
src/Refine.jsx        정련순금 제련 계산기 (확률표·최적 배분)
src/Gear.jsx          영주 장비·보석 강화 재료 계산기
src/Pet.jsx           펫 레벨업·돌파 재료 계산기 (등급별)
src/Research.jsx      연구 계산기 화면 (dataset prop으로 일반/진급 공용)
src/research/data.js  순금 진급 연구 92개 정의 + 레벨별 비용 함수 (ADVANCED 데이터셋)
src/research/basicData.js 일반 순금 연구 30개 정의 + 레벨별 비용표 (BASIC 데이터셋)
src/research/engine.js 시뮬레이션·목표 계산 로직 (데이터셋 공용)
src/research/costTemplates.js 티어별 비용 템플릿
src/defaultData.js    DB 미연결 시 기본값
src/lib/supabase.js   Supabase 클라이언트
src/ui.jsx            공용 스타일
supabase/schema.sql   테이블·시드·RLS
```
