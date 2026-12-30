# 🌟 북극성 AI Studio 2.0 — 공개 입장 포털 (Polaris Studio)

> 실장님을 위한 AI 통합 업무 관제실(디지털 집무실)의 **PWA 공개 입장 포털** 저장소입니다.

🌐 **포털 접속**: https://manodist.github.io/polaris-studio/ (GitHub Pages 자동 배포)

---

## ✨ 주요 특징

- **PWA(Progressive Web App) 홈 화면 설치 지원**: `manifest.webmanifest`, `apple-touch-icon.png`, `192×192` / `512×512` 마스커블 아이콘을 통해 모바일·데스크톱 앱처럼 바로 실행할 수 있습니다.
- **프라이버시 중심 보안 메타 적용**: 검색 엔진 수집 차단(`noindex, nofollow`)과 `no-referrer` 정책이 적용되어 있습니다.
- **경량 단일 정적 페이지**: 외부 번들러 없이 빠르고 안정적인 GitHub Pages 정적 호스팅으로 동작합니다.

---

## 📁 파일 구성

```text
polaris-studio/
├── index.html               # 북극성 AI Studio 2.0 입장 포털 HTML
├── manifest.webmanifest     # PWA 앱 이름, 테마 컬러(#0d1628), 아이콘 정의
├── favicon.svg              # 벡터 파비콘
├── favicon.ico              # 레거시 파비콘
├── apple-touch-icon.png     # iOS 홈 화면 아이콘 (180×180)
├── icon-192.png             # Android/PWA 아이콘 (192×192)
└── icon-512.png             # 고해상도 스플래시 아이콘 (512×512)
```

---

## 🐳 작업공간별 환경 (Orca + 로컬 Docker)

Orca에서 작업공간을 만들 때 "Run on"에서 **로컬 Docker (Codex)** 를 고르면, 작업공간마다 독립된 컨테이너가 만들어집니다. (Windows 전용)

**처음 한 번만 준비합니다.** Docker Desktop을 켜고 `gh auth login`을 마친 뒤 실행하세요.

```bash
node scripts/orca-vm/docker.mjs build   # 기본 이미지 생성
node scripts/orca-vm/docker.mjs auth    # 화면의 주소와 코드로 Codex 로그인
```

- **로그인 만료 시**: `auth`를 다시 실행합니다. 새로 만드는 작업공간부터 적용됩니다.
- **로그인 이미지 주의**: `polaris-studio-orca:auth` 이미지에는 Codex 로그인 정보가 들어 있으니 외부 레지스트리에 올리지 마세요.
- **GitHub 접근**: 이 PC의 `gh` 토큰(또는 `GH_TOKEN`)을 컨테이너 메모리에만 전달합니다. 토큰이 허용하는 모든 저장소에 접근할 수 있으므로, 범위를 줄이려면 세분화된 토큰을 `GH_TOKEN`으로 지정하세요.
- **점검**: `orca vm recipe doctor local-docker --provision --json`
