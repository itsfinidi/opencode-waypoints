<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>보낸 메시지마다 번호가 붙은 사각형 하나. 클릭하면 그 메시지로 돌아갑니다.</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-waypoints/ci.yml?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode" src="https://img.shields.io/badge/OpenCode_Desktop-2.5.1-46576b?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="Node.js" src="https://img.shields.io/badge/dev-Node.js_24-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions"><img alt="CI platforms" src="https://img.shields.io/badge/CI-Linux_·_macOS_·_Windows-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/commits/main/"><img alt="Last commit" src="https://img.shields.io/github/last-commit/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/issues"><img alt="Issues" src="https://img.shields.io/github/issues/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

[English](README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Português (PT)](README.pt.md) · [Português (BR)](README.br.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

---

> [!WARNING]
> **Waypoints 0.2.1 및 이전 버전은 OpenCode Desktop 2.6에서 작동하지 않습니다.** 해당 버전의 앱은 Waypoints와 같은 방식으로 만든 플러그인을 더 이상 불러오지 않으므로 스트립이 나타나지 않습니다. OpenCode Desktop 2.5.1에서는 계속 작동합니다. 2.6용 버전을 준비하고 있습니다.

세션이 길어져서 한 시간 전에 물어본 내용이 한참 위로 올라가 버렸나요? 이 비공식 OpenCode Desktop 플러그인은 대화 옆에 번호가 붙은 사각형이 늘어선 스트립을 표시합니다. 내가 보낸 메시지 하나에 사각형이 하나씩 생깁니다. 사각형을 클릭하면 대화가 그 메시지로 이동합니다. 메시지 옆에도 같은 번호가 표시되므로 “7번”은 두 곳에서 같은 메시지를 뜻합니다. Waypoints는 세션을 읽기만 합니다. 아무것도 보내거나 되돌리거나 삭제하지 않습니다.

![왼쪽에 번호 사각형 스트립이 있는 세션. 스트립은 줄임표로 줄여져 있고, 사각형 두 개에 마크가 있으며 메시지 미리 보기가 표시된 상태](docs/screenshots/en.png)

*예시 세션. 강조된 사각형이 지금 읽고 있는 메시지이고, 색이 있는 사각형이 마크입니다.*

## 설치 · v0.2.1

### 데스크톱

다음 명령 중 **하나만** 실행하세요. `opencode.json(c)`의 전역 항목 하나로 모든 창에 플러그인이 추가됩니다. 로컬 사본에서 전환할 때는 먼저 `opencode.json(c)`에서 해당 경로를 제거하세요.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (이 릴리스에 고정)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

제거하려면 사용한 명령에서 `add`를 `remove`로 바꾸세요. npm 항목은 업데이트할 때까지 설치된 버전에 머무릅니다:

```sh
opencode plugin update opencode-waypoints
```

GitHub 항목을 새 릴리스로 바꾸려면 항목을 제거하고 새 태그를 추가하세요.

### 로컬 설치

1. [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip) 파일을 계속 사용할 폴더에 풀거나 저장소를 복제하세요. 빌드된 플러그인이 포함되어 있어 npm으로 설치할 필요가 없습니다.

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. 해당 폴더에서 설치 프로그램을 실행하세요(Node.js 24 이상). 미리 보기를 확인한 후 확정하세요.

   ```sh
   node scripts/install.mjs
   ```

   다른 플러그인과 주석은 유지되고, 사본이 중복으로 추가되지 않으며, 기존 Waypoints 항목은 교체됩니다. 변경되는 파일 옆에 `.waypoints-backup-<date>` 사본이 저장됩니다.

   **직접 설정하거나 Node.js가 없다면:** `package.json`이 들어 있는 폴더의 절대 경로를 `~/.config/opencode/opencode.json` 또는 `~/.config/opencode/opencode.jsonc`의 `plugins`에 추가하세요(`~`는 홈 디렉터리입니다). 기존 항목은 유지하고 예시 경로를 실제 경로로 바꾸세요.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. 스트립이 나타나지 않으면 OpenCode Desktop을 다시 시작하세요. 업그레이드할 때는 두 사본이 로드되지 않도록 이전 경로를 교체하세요. 플러그인 ID는 `opencode-waypoints`입니다.

## 사용법

### 스트립

내가 메시지를 두 개 이상 보낸 세션을 여세요. 스트립은 대화 왼쪽에 세로 가운데로 나타나며, 가장 오래된 메시지가 맨 위에 있습니다. 지금 읽고 있는 메시지의 사각형이 강조됩니다. 긴 세션은 표의 페이지 번호처럼 줄여서 보여 줍니다. 스트립에는 첫 메시지, 마지막 메시지, 지금 읽고 있는 메시지 주변의 메시지가 보이고, 나머지는 **…** 로 표시됩니다. **…** 를 클릭하거나 스트립 위에서 휠을 돌리면 숨은 메시지를 볼 수 있습니다. 대화를 스크롤하면 스트립이 다시 읽는 위치를 따라갑니다. **…** 는 숨긴 내용을 보여 줍니다. 점은 마크의 색을 띠고, 실선은 압축을, 점선은 날짜가 바뀐 곳을 나타냅니다. 포인터를 올려 두면 그 안에 있는 마크한 메시지와 압축의 수를 볼 수 있고, 여러 날에 걸친 세션에서는 포함된 날짜도 볼 수 있습니다.

- **이동:** 사각형을 클릭하세요. 아직 불러오지 않은 먼 과거 기록에 있는 메시지라도 대화 맨 위로 옵니다. 아직 메시지를 찾고 있는 이동은 사각형을 다시 클릭하거나 **Esc**를 눌러 취소할 수 있습니다. 휠을 돌려도 취소됩니다.
- **돌아가기:** 이동한 뒤에는 스트립 맨 위에 **↩** 사각형이 나타납니다. 이 사각형은 읽던 위치로, 같은 높이로 되돌려 줍니다. 창을 닫을 때까지 세션마다 최근 20번의 이동을 기억합니다.
- **미리 보기:** 사각형 위에 포인터를 올려 두면 메시지 번호, 시간, 내가 쓴 텍스트가 보이고, 세션의 해당 부분이 불러와져 있으면 응답의 첫 부분도 보입니다.
- **키보드:** 스트립은 탭 순서에서 하나의 정지 지점입니다. 화살표 키, **Home**, **End**로 사각형 사이를 옮겨 다니고 **Enter**로 이동하세요.

### 번호

번호는 해당 세션에서 내가 보낸 메시지 중 몇 번째인지를 나타내며 1부터 시작합니다. 이전 기록을 불러오거나 컨텍스트가 압축되어도 바뀌지 않습니다. 되돌린 뒤 다른 내용을 보내면 되돌린 메시지는 삭제되고 그 번호는 다시 사용됩니다.

첨부 파일만 있는 메시지와 `/` 명령에서 나온 메시지는 번호에 포함됩니다. 셸 명령(`!`), 아직 큐에서 대기 중인 메시지, 앱이 직접 작성한 내용은 포함되지 않습니다. 대기 중인 메시지는 전달될 때까지 번호 없는 점선 사각형으로 표시됩니다.

### 마크

사각형을 마우스 오른쪽 버튼으로 클릭하거나, 사각형에 포커스를 두고 컨텍스트 메뉴 키 또는 **Shift+F10**을 누른 다음 다섯 가지 색 중 하나를 고르세요. 사각형과 메시지의 번호가 그 색으로 바뀝니다. 지우려면 같은 메뉴에서 **마크 제거**를 선택하세요. 세션에 마크가 있으면 스트립 맨 아래에 **★** 사각형이 나타나며, 클릭하면 마크한 메시지만 보여 줍니다. 다시 클릭하면 모두 보입니다.

마크는 세션별로 보관되며 번호가 아니라 메시지를 따라갑니다. 이 컴퓨터에 OpenCode Desktop 자체 설정과 함께 저장되고, 분기한 세션으로는 복사되지 않습니다.

### 압축

두 사각형 사이의 짧은 선은 컨텍스트가 압축된 위치를 나타냅니다. 포인터를 올려 두면 자동인지 수동인지, 그리고 언제였는지 볼 수 있습니다. 압축은 번호를 절대 바꾸지 않습니다.

### 날짜

두 사각형 사이의 점선은 새 날짜가 시작되는 위치를 이 컴퓨터의 시계 기준으로 나타냅니다. 포인터를 올려 두면 날짜를 볼 수 있습니다. 하루 안에 들어가는 세션에는 점선이 없습니다.

## 설정 및 명령

**설정 → 환경 설정**의 **Waypoints** 아래:

- **메시지 스트립 표시**
- **각 메시지에 번호 표시**

명령 팔레트:

- **Waypoints: 스트립 표시 또는 숨기기**
- **Waypoints: 돌아가기**
- **Waypoints: 진단**은 플러그인이 앱의 어느 부분을 찾았는지 보여 줍니다. 버그를 신고할 때 이 텍스트를 포함하세요.

단축키가 지정된 명령은 없습니다. **설정 → 단축키**에서 지정하세요.

## Waypoints가 하지 않는 일

- 세션을 절대 변경하지 않습니다. 아무것도 보내거나 되돌리거나 분기하거나 삭제하지 않습니다.
- 자체적으로 네트워크 요청을 보내지 않습니다. 세션이 속한 OpenCode 서버에서 메시지를 읽을 뿐, 그 밖에는 아무것도 읽지 않습니다.
- 서브에이전트 세션, 너비가 768 px보다 좁은 창, 내 메시지가 두 개 미만인 세션에서는 스트립을 표시하지 않습니다.
- 터미널에서는 작동하지 않습니다.

## 호환성 및 제한 사항

Linux에서 OpenCode Desktop 2.5.1과 일회용 프로필로 확인했습니다. 보조 플러그인이 실제 앱 안에서 일련의 검사를 실행했고, 예시 세션에는 가짜 모델이 응답했습니다. 검사 범위는 불러온 메시지와 불러오지 않은 메시지로 이동, 같은 메시지로 두 번 이동, 돌아가기, 다시 불러온 뒤에도 유지되는 마크, 압축, 되돌린 뒤 다시 보내기, 대기 중인 메시지, 서브에이전트 세션, 사이드 패널, 좁은 창, 두 가지 설정, **새 타임라인** 실험 기능, 플러그인 끄기입니다. 동작은 사람 손이 아니라 모의 이벤트로 수행했습니다. 나머지는 모두 앱을 모의 실행하는 자동 테스트로 확인합니다.

확인하지 않은 것: 날짜 구분선과 **…** 가 보여 주는 내용(자동 테스트로만 확인), 실제 프로필에서의 일상적인 사용, 실제 모델이 응답한 세션, Windows, macOS, 밝은 테마, 오른쪽에서 왼쪽으로 쓰는 언어, 원격 서버, 분기한 세션, 2.5.1이 아닌 OpenCode 버전. Windows와 macOS에서는 자동 테스트만 실행됩니다.

OpenCode에는 특정 메시지로 스크롤하거나 대화 옆에 무언가를 그리는 공개된 방법이 없습니다. Waypoints는 스트립, 번호, 이동을 앱의 내부 구조에 의존합니다. OpenCode가 업데이트되면 일부가 작동을 멈출 수 있습니다. 그 부분은 숨겨지고 나머지는 계속 작동하며, **Waypoints: 진단**이 어느 부분인지 알려 줍니다. 플러그인 인터페이스는 영어, 스페인어, 프랑스어, 독일어, 이탈리아어, 포르투갈어(브라질), 중국어 간체, 일본어, 한국어로 제공되며 앱의 언어를 따릅니다.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## 프로젝트 활동

[변경 기록](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## 기여자

[![기여자](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
