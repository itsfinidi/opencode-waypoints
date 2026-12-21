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
  <a href="https://opencode.ai"><img alt="OpenCode" src="https://img.shields.io/badge/OpenCode_Desktop-2.6.1-46576b?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="Node.js" src="https://img.shields.io/badge/dev-Node.js_24-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions"><img alt="CI platforms" src="https://img.shields.io/badge/CI-Linux_·_macOS_·_Windows-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/commits/main/"><img alt="Last commit" src="https://img.shields.io/github/last-commit/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/issues"><img alt="Issues" src="https://img.shields.io/github/issues/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

[English](README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Português (PT)](README.pt.md) · [Português (BR)](README.br.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

---

> [!WARNING]
> **Waypoints 0.4에는 OpenCode Desktop 2.6.1 이상이 필요합니다.** OpenCode Desktop 2.6은 Waypoints 0.2.1 및 이전 버전을 더 이상 불러오지 않습니다. OpenCode Desktop 2.5.1을 계속 쓴다면 Waypoints 0.2.1을 유지하세요. 방법은 아래 설치의 마지막 부분에 있습니다.

세션이 길어져서 한 시간 전에 물어본 내용이 한참 위로 올라가 버렸나요? 이 비공식 OpenCode Desktop 플러그인은 창 오른쪽 가장자리에 번호가 붙은 사각형이 늘어선 열을 추가합니다. 내가 보낸 메시지 하나에 사각형이 하나씩 생깁니다. 사각형을 클릭하면 대화가 그 메시지로 이동합니다. 각 응답 아래의 **↑ #7 · 오후 4:37**은 그 응답이 답하는 메시지의 번호와 그 메시지를 보낸 시각입니다. 번호가 사각형과 같으므로 “7번”은 두 곳에서 같은 메시지를 뜻합니다. Waypoints는 세션을 읽기만 합니다. 아무것도 보내거나 되돌리거나 삭제하지 않습니다. 요청하면 내 메시지 하나를 입력창에 다시 넣어 줄 수도 있습니다.

![어두운 테마의 예시 세션. 창 오른쪽 가장자리에 번호가 붙은 사각형 스트립이 있고, 맨 위의 ↩ 사각형, 마크한 사각형 세 개, 메시지 두 개를 대신하는 줄임표, ★ 사각형, 응답 아래의 ↑ #4가 보인다](docs/screenshots/en.png)

*예시 세션입니다. 강조된 사각형은 지금 읽고 있는 메시지이고, 색이 칠해진 사각형은 마크입니다.*

## 설치 · v0.4.0

### 데스크톱

다음 명령 중 **하나만** 실행하세요. `opencode.json(c)`의 전역 항목 하나로 모든 창에 플러그인이 추가됩니다. 로컬 사본에서 전환할 때는 먼저 `opencode.json(c)`에서 해당 경로를 제거하세요.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (이 릴리스에 고정)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

OpenCode Desktop은 플러그인을 처음 불러올 때 플러그인을 사용할지 묻고, 업데이트한 뒤에 다시 물을 수도 있습니다. Waypoints는 특별한 권한을 요청하지 않습니다. 대화 상자에는 모든 플러그인이 가진 인터페이스와 읽기 전용 접근만 나옵니다.

제거하려면 사용한 명령에서 `add`를 `remove`로 바꾸세요. npm 항목은 업데이트할 때까지 설치된 버전에 머무릅니다:

```sh
opencode plugin update opencode-waypoints
```

GitHub 항목을 새 릴리스로 바꾸려면 항목을 제거하고 새 태그를 추가하세요.

### 로컬 설치

1. [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip) 파일을 계속 사용할 폴더에 풀거나 저장소를 복제하세요. 빌드된 플러그인이 포함되어 있어 npm으로 설치할 필요가 없습니다.

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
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

3. 스트립이 나타나지 않으면 OpenCode Desktop을 다시 시작하고, 묻는 창이 뜨면 플러그인을 사용하도록 하세요. 같은 파일이 든 다른 폴더는 다시 묻지 않고 불러왔습니다. 파일이 바뀌면 OpenCode Desktop이 다시 물을 수도 있습니다. 업그레이드할 때는 두 개의 사본을 불러오지 말고 이전 경로를 바꾸세요. 플러그인 ID는 `opencode-waypoints`입니다.

### OpenCode Desktop 2.5.1

Waypoints 0.4는 OpenCode Desktop 2.5.1에서 불러와지지 않습니다. 2.5.1에서는 다른 Waypoints 항목을 모두 지우고, 아래 명령 중 **하나**로 버전 0.2.1을 고정한 뒤 그 항목은 업데이트하지 마세요.

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## 사용법

### 스트립

내가 메시지를 두 개 이상 보낸 세션을 여세요. 스트립은 창 오른쪽 가장자리의 좁은 열이며, 가장 오래된 메시지가 맨 위에 있습니다. 자기만의 열이 있어서 대화, 사이드 패널, 설정을 가리지 않습니다. 지금 읽고 있는 메시지의 사각형이 강조됩니다. 긴 세션은 표의 페이지 번호처럼 줄여서 보여 줍니다. 스트립에는 첫 메시지, 마지막 메시지, 지금 읽고 있는 메시지 주변의 메시지가 보이고, 나머지는 **…** 로 표시됩니다. **…** 를 클릭하면 숨은 메시지를 볼 수 있습니다. 마우스 휠로는 스트립이 움직이지 않습니다. 대화를 스크롤하면 스트립이 다시 읽는 위치를 따라갑니다. **…** 는 숨긴 내용을 보여 줍니다. 점은 마크의 색을 띠고, 실선은 압축을, 점선은 날짜가 바뀐 곳을 나타냅니다. 포인터를 올려 두면 그 안에 있는 마크한 메시지와 압축의 수를 볼 수 있고, 여러 날에 걸친 세션에서는 포함된 날짜도 볼 수 있습니다.

- **이동:** 사각형을 클릭하세요. 아직 불러오지 않은 먼 과거 기록에 있는 메시지라도 대화가 그 메시지로 이동합니다. Waypoints가 메시지를 찾는 동안 사각형이 깜박이며, 몇 초 안에 닿지 못하면 짧은 알림이 알려 줍니다.
- **돌아가기:** 이동한 뒤에는 스트립 맨 위에 **↩** 사각형이 나타납니다. 읽고 있던 메시지의 처음으로 되돌려 주며, 화면의 정확한 위치로 돌아가지는 않습니다. 창을 닫을 때까지 세션마다 최근 20번의 이동을 기억합니다.
- **미리 보기:** 사각형 위에 포인터를 올리면 메시지 번호, 시간, 내 메시지의 첫 부분과 첨부 파일 수가 표시됩니다. OpenCode가 답변을 불러왔거나 Waypoints 메모리에 발췌문이 남아 있으면 카드에 답변의 첫 부분도 표시됩니다. 오래된 메시지는 먼저 해당 메시지로 이동해야 할 수도 있습니다.
- **키보드:** 명령 팔레트에서 **Waypoints: 스트립으로 이동**을 실행하세요. 그런 다음 화살표 키, **Home**, **End**로 사각형 사이를 옮겨 다니고 **Enter**로 이동하세요. 키보드가 있는 사각형에는 Waypoints가 직접 테두리를 그립니다.

### 번호

번호는 그 세션에서 내가 보낸 메시지 가운데 해당 메시지의 위치이며 1부터 시작합니다. 이전 기록을 불러오거나 컨텍스트를 압축해도 바뀌지 않습니다. 되돌린 뒤 다른 내용을 보내면 되돌린 메시지는 삭제되고 그 번호는 다시 쓰입니다.

각 응답 아래의 **↑ #7 · 오후 4:37**은 그 응답이 내 메시지 중 어느 것에 답하는지와 그 메시지를 보낸 시각을 알려 줍니다. 다른 날이면 날짜도, 다른 해이면 연도도 함께 보입니다. 내 메시지를 마우스 오른쪽 버튼으로 클릭하면 메뉴에 그 번호 **메시지 #7**이 나옵니다. 첨부 파일만 있는 메시지도 셉니다. 아직 대기열에서 기다리는 메시지는 세지 않습니다. 전달될 때까지 번호 없는 흐린 사각형으로 보입니다.

### 마크

사각형을 마우스 오른쪽 버튼으로 클릭하고 **마크**에서 다섯 가지 색 중 하나를 고르세요. 대화에서는 내 메시지를 마우스 오른쪽 버튼으로 클릭하고 **빨강으로 마크** 같은 줄을 고르세요. 사각형이 그 색으로 바뀝니다. 지우려면 두 메뉴 중 하나에서 **마크 제거**를 선택하세요. 세션에 마크가 있으면 스트립 맨 아래에 **★** 사각형이 나타나며, 클릭하면 마크한 메시지만 보여 줍니다. 다시 클릭하면 모두 보입니다.

마크는 세션별로 보관되며 번호가 아니라 메시지를 따라갑니다. OpenCode Desktop이 이 컴퓨터에 모든 창이 함께 쓰도록 저장하며, 분기한 세션으로는 복사되지 않습니다. Waypoints 0.2에서 만든 마크는 0.4로 넘어오지 않습니다.

사각형 메뉴와 대화 속 내 메시지 메뉴에는 **다시 사용**도 있습니다. 그 메시지의 텍스트를 입력창의 커서 위치에 넣고 키보드 포커스를 입력창으로 옮기므로, 보내기 전에 고칠 수 있습니다. 아무것도 보내지 않으며, 이미 써 둔 내용을 지우지도 않습니다. 첨부 파일은 복사되지 않습니다. 첨부 파일이 있던 메시지에서는 줄 이름이 **다시 사용(첨부 파일 제외)** 로 표시됩니다. 명령이었던 메시지는 입력했던 그대로 들어갑니다. 지금 보고 있는 세션에서만 동작합니다. 사각형 메뉴에서는 설정이 열려 있을 때처럼 쓸 수 없으면 줄이 비활성화됩니다. 첨부 파일만 있는 메시지에는 다시 사용할 텍스트가 없습니다. 메시지를 읽을 수 없으면 짧은 알림이 알려 줍니다.

### 압축

두 사각형 사이의 짧은 선은 컨텍스트가 압축된 곳을 나타냅니다. 포인터를 올려 두면 자동인지 수동인지, 언제 압축되었는지 볼 수 있습니다. 압축이 진행 중일 때는 선이 흐리게 보입니다. 압축 때문에 번호가 바뀌는 일은 없습니다.

### 날짜

두 사각형 사이의 점선은 이 컴퓨터 시계를 기준으로 새 날이 시작되는 곳을 나타냅니다. 포인터를 올려 두면 날짜를 볼 수 있습니다. 하루 안에 끝나는 세션에는 점선이 없습니다.

## 설정과 명령

**설정 › Waypoints**를 여세요. Linux에서는 **Ctrl+,**로 설정이 열리고(OpenCode Desktop 2.6.1에서는 창 위쪽 막대의 톱니바퀴로도 열립니다), **Waypoints**는 왼쪽 열에 있는 페이지입니다. 스위치가 두 개 있습니다.

- **메시지 스트립 표시**
- **각 메시지에 번호 표시** 는 응답 아래의 **↑ #7 · 오후 4:37**을 켜고 끕니다.

명령 팔레트(Linux에서는 **Ctrl+K**):

- **Waypoints: 스트립 표시 또는 숨기기**
- **Waypoints: 돌아가기**
- **Waypoints: 스트립으로 이동** 은 키보드를 스트립으로 옮깁니다.
- **Waypoints: 진단** 은 플러그인이 찾은 앱의 부분을 보여 줍니다. 버그를 보고할 때 그 내용을 함께 보내 주세요.

단축키가 지정된 명령은 없습니다. **설정 › 단축키**에서 지정하세요.

## Waypoints가 하지 않는 일

- 세션을 절대 변경하지 않습니다. 아무것도 보내거나 되돌리거나 분기하거나 삭제하지 않습니다.
- 자체적으로 네트워크 요청을 보내지 않습니다. 세션이 속한 OpenCode 서버에서 메시지를 읽을 뿐, 그 밖에는 아무것도 읽지 않습니다.
- 서브에이전트 세션에서는 스트립도 번호도 표시하지 않고, 내 메시지가 두 개 미만인 세션에서는 스트립을 표시하지 않습니다.
- 터미널에서는 작동하지 않습니다.

## 호환성과 한계

Linux의 OpenCode Desktop 2.6.1과 일회용 프로필에서, 가짜 모델이 응답하는 예시 세션으로 확인했습니다. 보조 플러그인과 앱 자체의 검사 인터페이스가 실제 앱 안에서 여러 검사를 실행했습니다. 검사 대상은 사이드 패널과 설정 옆의 스트립, 불러온 메시지와 불러오지 않은 메시지로의 이동, 같은 메시지로 두 번 이동하기, 돌아가기, 키보드, 두 메뉴로 붙인 마크와 다시 시작한 뒤의 마크, **★** 필터, 응답 아래의 **↑ #7**, 압축, 되돌린 뒤 다시 보내기, 대기열의 메시지, 첨부 파일 하나만 있는 메시지, 서브에이전트 세션, 이틀에 걸친 세션, 세션을 빠르게 바꾸기, 두 스위치, 네 가지 명령(모두 명령 팔레트에 표시되고, 그중 하나는 팔레트에서 골라 실행), 밝은 테마와 어두운 테마, 메시지 230개와 3000개인 세션에서의 부드러운 스크롤, 일회용 로컬 npm 레지스트리에서 패키지를 설치할 때의 동의 대화 상자, `opencode.json`에 적은 로컬 폴더 불러오기(직접 추가와 설치 프로그램 모두)입니다. 또한 명령줄에서 그 레지스트리를 대상으로 `opencode plugin update`와 `opencode plugin remove`를 시험했습니다. 조작은 시뮬레이션이었고 사람이 직접 한 것이 아닙니다. 그 밖의 모든 것은 앱을 시뮬레이션하는 자동 테스트로 확인합니다. 앱 안의 검사는 OpenCode Desktop 2.6.4와 2.6.6에서도 다시 실행했습니다.

확인하지 않은 것: 실제 프로필에서의 일상적인 사용, 실제 모델이 응답하는 세션, Windows, macOS, 여러 서버, 오른쪽에서 왼쪽으로 쓰는 언어, 분기한 세션, GitHub에서 설치하기, 업데이트한 사본을 앱에서 실행하기, 앱 기본 밝은 테마와 어두운 테마 이외의 테마. Windows와 macOS에서는 자동 테스트만 실행합니다.

OpenCode Desktop의 플러그인 인터페이스는 아직 실험 단계이며, Waypoints는 서버 자체의 API로 메시지를 읽는데 이 API는 플러그인 인터페이스에 속하지 않습니다. OpenCode를 업데이트한 뒤 일부가 작동하지 않을 수 있습니다. 그 부분은 숨겨지고 나머지는 계속 작동하며, **Waypoints: 진단**이 어느 부분인지 알려 줍니다. 플러그인 인터페이스는 영어, 스페인어, 프랑스어, 독일어, 이탈리아어, 포르투갈어(브라질), 중국어 간체, 일본어, 한국어로 제공되며 앱의 언어를 따릅니다.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## 프로젝트 활동

[변경 기록](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## 기여자

[![기여자](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
