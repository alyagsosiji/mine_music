# BlockFM — 마크풍 앰비언트 라디오

마인크래프트 감성의 픽셀 아트 & 아스키(ASCII) 아트 화면과 함께 즐길 수 있는 24시간 앰비언트 BGM 라디오입니다.

## 주요 기능

- **100곡의 잔잔한 마크풍 오리지널 BGM (`001` ~ `100`)**: 따뜻한 피아노, 3/4박자 오르골 왈츠, 빗소리 타이가, 깊은 동굴 명상 등 Web Audio API 기반 실시간 합성 음악
- **실시간 환경음 믹서**: 빗소리, 모닥불 장작, 밤바람·동굴 울림 개별 조절
- **픽셀 / 아스키 듀얼 뷰**: 마인크래프트 픽셀 디오라마와 레트로 아스키·점자(Braille) 스펙트럼 모드 전환
- **4가지 바이옴 & 상호작용**: 오버월드 별밤, 비 내리는 가문비 숲, 벚꽃 언덕 새벽, 네더 영혼 쉼터
- **나만의 BGM 작곡실**: 조성·악기·템포를 선택해 새로운 16마디 잔잔한 BGM을 즉석에서 생성

## GitHub Pages 배포 방법

상대 경로 빌드(`base: './'`)가 이미 설정되어 있습니다.

1. GitHub 저장소에서 **Settings → Pages**로 이동합니다.
2. **Build and deployment → Source**를 **GitHub Actions**로 선택하고 **create your own**을 누릅니다.
3. 아래 내용을 `.github/workflows/deploy.yml`로 붙여넣고 커밋하면 자동으로 배포됩니다.

```yaml
name: Deploy BlockFM to GitHub Pages

on:
  push:
    branches: ['main']
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm install
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

## 로컬 실행

```bash
npm install
npm run dev
```
