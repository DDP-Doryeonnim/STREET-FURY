# STREET FURY 외부 에셋 교체 가이드

이 폴더는 추후 고해상도 WebP 캐릭터 원화, 스테이지 배경, Suno BGM 파일을 추가·교체하기 위한 확장 경로입니다.
외부 파일이 등록되지 않은 기본 상태에서는 `src/assets.js`의 2.5D 파츠 분리형 일러스트 렌더러와 `src/audio.js`의 Web Audio API 합성 사운드가 자동으로 동작합니다.

## 1. 파일명 규칙 (모두 상대 경로 `./assets/...` 기준)

### 캐릭터 원화 및 레이지 아츠 컷인 (`assets/characters/`)
- 캐릭터 스탠딩/스프라이트 원화: `{characterId}_{costumeId}.webp`
  - 예: `ayeong_street.webp`, `ayeong_dobok.webp`, `ayeong_suit.webp`, `ayeong_cyber.webp`
  - 예: `taemin_street.webp`, `taemin_dobok.webp`, `taemin_suit.webp`, `taemin_cyber.webp`
- 레이지 아츠 풀스크린 컷인: `{characterId}_{costumeId}_cutin.webp`
  - 예: `ayeong_street_cutin.webp`, `taemin_cyber_cutin.webp`

### 스테이지 배경 (`assets/stages/`)
- 네온 밤거리: `neon_street.webp` (권장 해상도 1280x720, 300KB 이하 고압축 WebP)
- 전통 무술 도장: `dojo.webp` (권장 해상도 1280x720, 300KB 이하 고압축 WebP)

### 배경 음악 (`assets/audio/`)
- 타이틀/선택 화면 BGM: `bgm_menu.mp3` (또는 `.ogg`)
- 네온 밤거리 전투 BGM: `bgm_neon_street.mp3`
- 전통 무술 도장 전투 BGM: `bgm_dojo.mp3`

## 2. 매니페스트 등록 (`assets/manifest.json`)
외부 파일을 배치한 뒤 `assets/manifest.json`에 파일명을 등록하면 게임 시작 시 해당 리소스를 자동으로 프리로딩합니다.

```json
{
  "characters": {
    "ayeong_street": "./assets/characters/ayeong_street.webp"
  },
  "cutins": {
    "ayeong_street": "./assets/characters/ayeong_street_cutin.webp"
  },
  "stages": {
    "neon_street": "./assets/stages/neon_street.webp"
  },
  "audio": {
    "neon_street": "./assets/audio/bgm_neon_street.mp3"
  }
}
```
