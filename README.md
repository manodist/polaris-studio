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
