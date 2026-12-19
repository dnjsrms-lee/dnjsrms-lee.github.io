# 이원근 포트폴리오

빌드 과정이 없는 정적 웹사이트입니다. `index.html`을 더블 클릭하면 바로 볼 수 있습니다.

## 내용 수정

`index.html`에서 `내용 수정 구역`을 검색하세요. 프로젝트, 경력, 연락처가 모두 모여 있습니다.
`TODO`를 검색하면 직접 확인하거나 보완할 곳이 나옵니다. 색은 파일 맨 위 `디자인 토큰`에서 바꿉니다.

프로젝트 체험 화면은 `demo` 폴더에 있습니다. `kit.js`는 공통 부품, `rtk.js`는 RTK 관제 화면, `qos.js`는 품질측정 화면, `coupon.js`는 쿠폰 백오피스, `onm.js`는 LBS 백오피스, `police.js`는 수사기관 요청 백오피스 화면입니다.

## 처음 배포하기

### 1. 저장소 만들기

1. GitHub에 로그인하고 <https://github.com/new>로 이동합니다.
2. Repository name에 `dnjsrms-lee.github.io`를 입력합니다. 앞부분은 GitHub 아이디와 같아야 합니다.
3. Public을 선택합니다. 무료 요금제에서는 공개 저장소여야 Pages를 쓸 수 있습니다.
4. README, .gitignore, license는 추가하지 않고 Create repository를 누릅니다.

### 2. 파일 올리기

**방법 A: 터미널**

```bash
cd dnjsrms-lee.github.io
git init -b main
git add .
git commit -m "포트폴리오 첫 배포"
git remote add origin https://github.com/dnjsrms-lee/dnjsrms-lee.github.io.git
git push -u origin main
```

로그인을 요구하면 GitHub CLI로 `gh auth login`과 `gh auth setup-git`을 실행한 뒤 다시 push하세요.

**방법 B: 브라우저**

1. 새 저장소 화면에서 uploading an existing file을 누릅니다.
2. `index.html`과 `demo` 폴더를 함께 끌어다 놓고 Commit changes를 누릅니다.

### 3. Pages 켜기

1. 저장소의 Settings → Pages로 이동합니다.
2. Source는 Deploy from a branch를 선택합니다.
3. Branch는 `main`, 폴더는 `/ (root)`로 두고 Save를 누릅니다.

### 4. 확인하기

1. Actions 탭에서 `pages build and deployment`가 초록색 체크로 바뀌는지 봅니다.
2. <https://dnjsrms-lee.github.io>에 접속합니다. 첫 배포는 몇 분 걸릴 수 있습니다.

## 다시 배포하기

```bash
git add .
git commit -m "내용 수정"
git push
```

push하면 자동으로 다시 배포됩니다.

## 문제가 생기면

| 증상 | 확인할 것 |
| --- | --- |
| 404가 나옴 | 저장소 이름, 공개 여부, `index.html`이 최상위 폴더에 있는지 |
| 수정한 내용이 안 보임 | Actions 완료 여부, 강력 새로고침(Mac `Cmd+Shift+R`, Windows `Ctrl+Shift+R`) |

이 사이트는 빌드가 필요 없어 별도의 GitHub Actions 설정 파일이 없습니다.
