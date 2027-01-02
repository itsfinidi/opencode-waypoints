<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>보낸 메시지마다 번호가 붙은 사각형 하나. 클릭하면 그 메시지로 돌아갑니다.</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-waypoints/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-waypoints/ci.yml?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode Desktop ≥ 2.6.1" src="https://img.shields.io/badge/OpenCode_Desktop-%E2%89%A5_2.6.1-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a> · <a href="README.pt.md">Português (PT)</a> · <a href="README.br.md">Português (BR)</a> · <a href="README.zh.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

---

> [!IMPORTANT]
> **Waypoints 0.10에는 OpenCode Desktop 2.6.1 이상이, 터미널에서는 OpenCode 2.6.6 이상이 필요합니다.** OpenCode Desktop 2.5.1을 쓴다면 [Waypoints 0.2.1을 유지하세요](#desktop-2-5-1).

OpenCode Desktop용 비공식 플러그인이며, 터미널의 OpenCode에서도 쓸 수 있습니다. 내가 보낸 메시지마다 번호가 붙은 사각형이 하나씩 생겨서, 한 시간 전에 한 질문도 클릭 한 번이면 다시 찾을 수 있습니다. 세션을 읽기만 할 뿐, 아무것도 보내거나 되돌리거나 삭제하지 않습니다.

<img width="100%" src=".github/assets/waypoints.gif" alt="4번 메시지로 이동한 뒤 읽던 위치로 돌아와 7번 메시지를 미리 보고 표시한 메시지만 골라 봅니다.">

<details>
<summary>한국어 화면 캡처 보기</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/ko/hero-dark.png">
  <img width="100%" alt="OpenCode Desktop의 예시 세션. 세션 헤더의 가운데에 번호가 붙은 사각형 스트립이 있다. 맨 앞에 ↩, 초록과 보라로 마크한 5번과 7번 사각형, 컨텍스트가 압축된 5번 뒤의 짧은 선, 8번과 9번 자리의 줄임표, 그리고 10과 맨 끝의 ★이 보인다. 각 응답 아래의 ↑ #4 · 오전 10:42는 그 응답이 답하는 메시지와 그 메시지를 보낸 시각이다" src="docs/screenshots/ko/hero-light.png">
</picture>

</details>

<table>
<tr>
<td width="50%">

<img width="400" alt="이동한 뒤의 스트립. 첫 사각형 앞에 ↩가 있다" src="docs/screenshots/ko/jump.png">

**이동하고 돌아오기**<br>
사각형을 클릭하면 그 메시지로 가고, ↩ 사각형을 누르면 돌아옵니다.

</td>
<td width="50%">

<img width="400" alt="7번 메시지의 미리 보기 카드. 마크 이름과 질문, 어시스턴트 답변의 첫 부분이 보인다" src="docs/screenshots/ko/preview.png">

**미리 보기**<br>
읽던 자리를 떠나지 않고 내 메시지와 답변의 첫 부분을 봅니다.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="★ 필터를 켠 스트립. 마크한 5, 7, 8번 사각형만 남아 있다" src="docs/screenshots/ko/marks.png">

**마크와 ★**<br>
다섯 가지 색으로 메시지를 마크하고, 원하면 이름도 붙입니다. ★ 사각형은 마크한 메시지만 보여 줍니다.

</td>
<td width="50%">

<img width="400" alt="답변 아래의 ↑ #2 · 10:42" src="docs/screenshots/ko/time.png">

**번호와 시각**<br>
각 응답 아래에 어느 메시지에 대한 답인지, 그 메시지를 언제 보냈는지 나옵니다.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="7번 사각형의 메뉴: 메시지 #7, 마크, 이름 붙이기…, 마크 제거, 다시 사용" src="docs/screenshots/ko/reuse.png">

**다시 사용**<br>
내 메시지를 입력창에 다시 넣어 줍니다. 보내지는 않습니다.

</td>
<td width="50%">

<img width="400" alt="2번 사각형 뒤의 짧은 선은 압축, 3번 뒤의 두 점은 오늘이 시작되는 곳이다" src="docs/screenshots/ko/days.png">

**날짜와 압축**<br>
두 점은 날짜가 바뀐 곳, 짧은 선은 압축된 곳입니다.

</td>
</tr>
<tr>
<td colspan="2">

<img width="400" alt="컨텍스트가 압축된 사각형 5 뒤 짧은 선의 메뉴: 마크한 내용 다시 알리기 (1)" src="docs/screenshots/ko/remember.png">

**마크한 내용 다시 알리기**<br>
압축 뒤에 마크한 메시지를 입력창에 다시 넣습니다. 아무것도 보내지 않습니다.

</td>
</tr>
</table>

## 설치 · v0.10.1

**이미 Waypoints를 쓰고 있나요?** npm으로 설치했다면 대신 `opencode plugin update opencode-waypoints`를 실행하세요. GitHub 태그나 로컬 사본이라면 먼저 제거하세요. 사용한 명령에서 `add`를 `remove`로 바꿔 실행하거나, `opencode.json(c)`에서 그 경로를 지우면 됩니다.

```sh
opencode plugin add opencode-waypoints
```

OpenCode Desktop이 물으면 플러그인을 활성화하세요. 어떤 권한도 요청하지 않습니다. 또는 이 릴리스로 고정하려면:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.10.1
```

<details>
<summary><strong>로컬 폴더, ZIP 또는 직접 설정</strong></summary>

1. [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.10.1.zip) 파일을 계속 사용할 폴더에 풀거나 저장소를 복제하세요. 빌드된 플러그인이 포함되어 있어 `npm install`을 실행할 필요가 없습니다.

   ```sh
   git clone --branch v0.10.1 https://github.com/itsfinidi/opencode-waypoints.git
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

3. 스트립이 나타나지 않으면 OpenCode Desktop을 다시 시작하고, 묻는 창이 뜨면 플러그인을 활성화하세요. 같은 파일이 든 다른 폴더는 다시 묻지 않고 불러왔습니다. 파일이 바뀌면 OpenCode Desktop이 다시 물을 수도 있습니다. 업그레이드할 때는 두 개의 사본을 불러오지 말고 이전 경로를 새 경로로 바꾸세요. 플러그인 ID는 `opencode-waypoints`입니다.

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

OpenCode Desktop 2.6은 Waypoints 0.2.1 및 이전 버전을 더 이상 불러오지 않고, Waypoints 0.10은 OpenCode Desktop 2.5.1에서 불러와지지 않습니다. 2.5.1에서는 다른 Waypoints 항목을 모두 지우고, 아래 명령 중 **하나**로 버전 0.2.1을 고정한 뒤 그 항목은 업데이트하지 마세요.

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>업데이트와 제거</strong></summary>

전역 항목 하나로 모든 창에 플러그인이 추가됩니다. 제거하려면 사용한 명령에서 `add`를 `remove`로 바꾸세요. 로컬 사본이라면 `opencode.json(c)`에서 그 경로를 지우세요.

GitHub 항목은 해당 태그에 고정됩니다. 새 릴리스로 옮기려면 항목을 제거하고 새 태그를 추가하세요.

npm 항목은 다음 명령으로 업데이트할 때까지 설치된 버전으로 유지됩니다.

```sh
opencode plugin update opencode-waypoints
```

로컬 사본에서 전환할 때는 먼저 `opencode.json(c)`에서 그 경로를 지우세요. 업데이트한 뒤 OpenCode Desktop이 플러그인을 사용할지 다시 물을 수도 있습니다. 대화 상자에는 모든 플러그인이 가진 인터페이스와 읽기 전용 접근만 나옵니다.

</details>

## 사용법

- 사각형을 **클릭**하면 그 메시지로 이동합니다.
- **↩** 사각형을 누르면 읽던 위치로 돌아갑니다.
- 사각형 위에 **포인터를 올려 두면** 미리 보기가 나옵니다.
- 사각형이나 내 메시지를 **마우스 오른쪽 버튼으로 클릭**하면 마크하거나 다시 사용할 수 있습니다. 응답을 마우스 오른쪽 버튼으로 클릭하면 그 응답이 답하는 메시지를 마크할 수 있습니다.
- **명령 팔레트**에 Waypoints 명령 여섯 개가 있습니다.

<details>
<summary><strong>자세한 안내: 스트립, 번호, 마크, 다시 사용, 다시 알리기, 찾기, 압축, 날짜</strong></summary>

#### 스트립

내가 메시지를 두 개 이상 보낸 세션을 여세요. 스트립은 세션 헤더의 가운데에 있는 사각형 줄이며, 가장 오래된 메시지가 맨 앞에 있습니다. 그 자리에 들어가지 않으면(제목이 길 때, 작은 창에서 사이드 패널을 열었을 때, 탭이 왼쪽에 있을 때) 헤더의 버튼 옆으로 가고, 필요하면 사각형 수가 줄어듭니다. 좁은 창에서는 창 오른쪽 가장자리에 세로 열로 표시됩니다. 지금 읽고 있는 메시지의 사각형이 강조되고, 색이 칠해진 사각형은 마크입니다. 긴 세션은 목록의 페이지 번호처럼 줄여서 보여 줍니다. 스트립에는 첫 메시지, 마지막 메시지, 지금 읽고 있는 메시지 주변의 메시지가 보이고, 나머지는 줄임표(**…**)로 표시됩니다. 줄임표를 클릭하면 숨은 메시지를 볼 수 있습니다. 마우스 휠로는 스트립이 움직이지 않으며, 포인터가 사각형 위에 있는 동안에는 대화도 스크롤되지 않습니다. 대화를 스크롤하면 스트립이 다시 지금 읽는 위치를 따라갑니다. 줄임표의 점은 숨긴 마크의 색을 띱니다. 포인터를 올려 두면 그 안에 있는 마크한 메시지와 압축의 수를 볼 수 있고, 여러 날에 걸친 세션에서는 포함된 날짜도 볼 수 있습니다.

- **이동:** 사각형을 클릭하세요. 아직 불러오지 않은 먼 과거 기록에 있는 메시지라도 대화가 그 메시지로 이동합니다. Waypoints가 메시지를 찾는 동안 사각형이 깜박이며, 몇 초 안에 찾지 못하면 짧은 알림이 표시됩니다.
- **돌아가기:** 이동한 뒤에는 스트립 맨 앞에 **↩**가 나타납니다. 읽고 있던 메시지의 처음으로 되돌려 주며, 화면의 정확한 위치로 돌아가지는 않습니다. 창을 닫을 때까지 세션마다 최근 20번의 이동을 기억합니다.
- **미리 보기:** 사각형 위에 포인터를 올리면 메시지 번호, 시각, 내 메시지의 첫 부분과 첨부 파일 수가 표시됩니다. OpenCode가 답변을 불러왔거나 Waypoints 메모리에 발췌문이 남아 있으면 카드에 답변의 첫 부분도 표시됩니다. 오래된 메시지는 먼저 해당 메시지로 이동해야 할 수도 있습니다. 마크에 이름이 있으면 맨 먼저 표시됩니다.
- **키보드:** 명령 팔레트에서 **Waypoints: 스트립으로 이동**을 실행하세요. 그런 다음 화살표 키, **Home**, **End**로 사각형 사이를 옮겨 다니고 **Enter**로 이동하세요. 키보드 포커스가 있는 사각형에는 Waypoints가 직접 테두리를 그립니다.

#### 번호와 시각

번호는 그 세션에서 내가 보낸 메시지 가운데 해당 메시지의 위치이며 1부터 시작합니다. 이전 기록을 불러오거나 컨텍스트를 압축해도 바뀌지 않습니다. 되돌린 뒤 다른 내용을 보내면 되돌린 메시지는 삭제되고 그 번호는 다시 쓰입니다.

각 응답 아래의 **↑ #7 · 오후 4:37**은 그 응답이 내 메시지 중 어느 것에 답하는지와 그 메시지를 보낸 시각을 이 컴퓨터 시계 기준으로 알려 줍니다. 다른 날이면 날짜도, 다른 해라면 연도도 함께 보입니다. 내 메시지를 마우스 오른쪽 버튼으로 클릭하면 메뉴에 그 번호 **메시지 #7**이 나옵니다. 첨부 파일만 있는 메시지에도 번호가 붙습니다. 아직 대기열에서 기다리는 메시지에는 번호가 붙지 않습니다. 전달될 때까지 번호 없는 흐린 사각형으로 보입니다.

#### 마크

사각형을 마우스 오른쪽 버튼으로 클릭하고 **마크**에서 다섯 가지 색 중 하나를 고르세요. 대화에서는 내 메시지를 마우스 오른쪽 버튼으로 클릭하고 **빨강으로 마크** 같은 항목을 고르세요. 사각형이 그 색으로 바뀝니다. 지우려면 두 메뉴 중 하나에서 **마크 제거**를 선택하세요. 세션에 마크가 있으면 스트립 맨 끝에 **★**가 나타나며, 클릭하면 마크한 메시지만 보여 줍니다. 다시 클릭하면 모두 보입니다. 스크린 리더에는 색도 전달됩니다: **메시지 7, 빨강으로 마크됨**.

응답을 마우스 오른쪽 버튼으로 클릭하면 그 응답이 답하는 메시지를 마크할 수 있습니다. 같은 사각형에 붙는 같은 마크입니다. 메뉴 항목은 OpenCode가 둘 다 불러왔을 때 나타납니다. 무엇을 위한 마크인지 적어 두려면 그 사각형을 마우스 오른쪽 버튼으로 클릭하고 **이름 붙이기…**를 선택하세요. ‘결정: 캐시 사용’처럼 최대 60자입니다. 이름은 미리 보기 카드의 맨 위에 표시되고, 스크린 리더에는 색 다음에 전달됩니다. **이름 바꾸기…**로 바꿀 수 있고, 비운 채 저장하면 이름이 지워집니다. 색을 바꿔도 이름은 남고, **마크 제거**를 선택하면 둘 다 지워집니다. 이름은 마크와 함께 이 컴퓨터에 저장됩니다.

마크는 세션별로 보관되며 번호가 아니라 메시지를 따라갑니다. OpenCode Desktop이 이 컴퓨터에 모든 창이 함께 쓰도록 저장하며, 분기한 세션으로는 복사되지 않습니다. Waypoints 0.2에서 만든 마크는 이후 버전으로 넘어오지 않습니다.

#### 다시 사용

사각형 메뉴와 대화 속 내 메시지 메뉴에는 **다시 사용**도 있습니다. 그 메시지의 텍스트를 입력창의 커서 위치에 넣고 키보드 포커스를 입력창으로 옮기므로, 보내기 전에 고칠 수 있습니다. 이미 써 둔 내용이 공백이나 줄바꿈으로 끝나지 않으면 텍스트 앞에 줄바꿈이 들어갑니다. Waypoints는 아무것도 보내지 않으며, 써 둔 내용을 바꾸거나 지우지도 않습니다. 첨부 파일은 복사되지 않으며, 첨부 파일이 있던 메시지에서는 **다시 사용(첨부 파일 제외)** 항목이 대신 나옵니다. 명령이었던 메시지는 입력했던 그대로 들어갑니다. 메시지를 읽을 수 없으면 짧은 알림이 표시됩니다.

지금 보고 있는 세션에서만 동작하며, 쓸 수 없을 때는 사각형 메뉴의 항목이 비활성화됩니다. 첨부 파일만 있는 메시지에는 다시 사용할 텍스트가 없으므로 대화 속 메뉴에는 이 항목이 없고, 사각형 메뉴에서는 비활성화됩니다. 설정이 열려 있으면 헤더의 스트립은 표시되지 않습니다. 스트립이 창 가장자리에 있는 경우, 설정을 닫을 때까지 사각형 메뉴의 이 항목은 아무 동작도 하지 않습니다.

#### 마크한 내용 다시 알리기

압축 뒤에 에이전트에게는 요약만 남으며, 결정한 내용이 거기에 없을 수 있습니다. 컨텍스트가 압축된 짧은 선을 마우스 오른쪽 버튼으로 클릭하고 **마크한 내용 다시 알리기 (2)**를 고르세요. 그 앞에서 마크한 메시지가 “내가 전에 보낸 다음 메시지를 기억해 줘:”라는 줄 다음에 입력창으로 들어가며, 각각 번호, 마크 이름(있으면), 텍스트가 붙습니다. 괄호 안의 숫자는 메시지 수입니다. 보내기 전에 텍스트를 고칠 수 있습니다. Waypoints는 아무것도 보내지 않고, 써 둔 내용을 바꾸거나 지우지 않습니다. 이 항목은 그 선 앞에 마크한 메시지가 있을 때만 나타납니다. 명령 팔레트의 **Waypoints: 마크한 내용 다시 알리기**는 세션에서 마크한 메시지를 모두 가져옵니다.

첨부 파일은 복사되지 않으며, 첨부 파일만 있는 메시지는 마크 이름으로 들어갑니다. 마크한 메시지 중 마지막 20개까지, 각각 2,000자까지 들어가고, 빠진 부분이 있으면 짧은 알림으로 알려 줍니다. 읽을 수 없는 메시지가 하나라도 있으면 아무것도 들어가지 않습니다.

#### 메시지 찾기

명령 팔레트에서 **Waypoints: 메시지 찾기…**를 실행하고 단어나 번호를 입력하세요. 목록에는 그것이 들어 있는 메시지만 남습니다. 하나를 고르면 그 메시지로 이동합니다. Waypoints는 마크 이름과 각 메시지의 처음 280자를 찾으며, 응답은 찾지 않습니다.

#### 압축

두 사각형 사이의 짧은 선은 컨텍스트가 압축된 곳을 나타냅니다. 포인터를 올려 두면 자동인지 수동인지, 언제 압축되었는지 볼 수 있습니다. 압축이 진행 중일 때는 선이 흐리게 보입니다. 압축 때문에 번호가 바뀌는 일은 없습니다.

#### 날짜

두 사각형 사이의 두 점(좁은 창에서는 점선)은 이 컴퓨터 시계를 기준으로 새 날이 시작되는 곳을 나타냅니다. 포인터를 올려 두면 날짜를 볼 수 있습니다. 하루 안에 끝나는 세션에는 나타나지 않습니다.

</details>

<details>
<summary><strong>설정과 명령</strong></summary>

**설정 › Waypoints**를 여세요. Linux에서는 **Ctrl+,** 키로 설정이 열리고(OpenCode Desktop 2.6.1에서는 창 위쪽 막대의 톱니바퀴로도 열립니다), **Waypoints**는 왼쪽 열에 있는 페이지입니다. 스위치가 두 개 있습니다.

- **메시지 스트립 표시**
- **각 메시지에 번호 표시**는 응답 아래의 **↑ #7 · 오후 4:37**을 켜고 끕니다.

명령 팔레트(Linux에서는 **Ctrl+K**):

- **Waypoints: 스트립 표시 또는 숨기기**
- **Waypoints: 돌아가기**
- **Waypoints: 스트립으로 이동**은 키보드 포커스를 스트립으로 옮깁니다.
- **Waypoints: 메시지 찾기…**는 메시지를 찾아 이동할 수 있는 목록을 엽니다.
- **Waypoints: 마크한 내용 다시 알리기**는 마크한 메시지를 입력창에 넣습니다.
- **Waypoints: 진단**은 플러그인이 앱의 어떤 부분을 찾았는지 보여 줍니다. 버그를 보고할 때 그 내용을 함께 보내 주세요.

단축키가 지정된 명령은 없습니다. **설정 › 단축키**에서 지정하세요.

</details>

<details>
<summary><strong>Waypoints가 하지 않는 일</strong></summary>

- 세션을 절대 변경하지 않습니다. 아무것도 보내거나 되돌리거나 분기하거나 삭제하지 않습니다. **다시 사용**과 **Waypoints: 마크한 내용 다시 알리기**는 입력창에 텍스트를 넣기만 하며, 보낼지는 직접 정합니다.
- 자체적으로 네트워크 요청을 보내지 않습니다. 세션이 속한 OpenCode 서버에서 메시지를 읽을 뿐, 그 밖에는 아무것도 읽지 않습니다.
- 서브에이전트 세션에서는 스트립도 번호도 표시하지 않고, 내 메시지가 두 개 미만인 세션에서는 스트립을 표시하지 않습니다.
- 터미널에서는 미리 보기, 마크 이름, **다시 사용**, 마크한 내용 다시 알리기, 응답 아래의 번호와 시각이 없습니다.

</details>

<details>
<summary><strong>호환성, 한계, 확인한 내용</strong></summary>

Linux에서 일회용 프로필과, 가짜 모델이 응답하는 예시 세션으로 확인했습니다. 보조 플러그인과 앱 자체의 검사 인터페이스가 실제 앱 안에서 여러 검사를 실행했습니다. 처음에는 OpenCode Desktop 2.6.1에서, 이어서 2.6.4, 2.6.6, 2.6.7, 2.7.0에서 다시 실행했습니다. 이번 버전의 검사는 2.7.0에서 실행했고, 스트립의 위치에 관한 검사는 2.6.1과 2.6.7에서도 실행했습니다. 검사 대상은 세션 헤더의 스트립(제목이 길 때, 사이드 패널을 열었을 때, 탭이 왼쪽에 있을 때, 초안이 길 때, 에이전트가 질문할 때, 창이 좁아졌다가 다시 넓어질 때), 위에 아무것도 겹치지 않는 설정, 불러온 메시지와 불러오지 않은 메시지로의 이동, 같은 메시지로 두 번 이동하기, 돌아가기, 키보드, 두 메뉴로 붙인 마크와 다시 시작한 뒤의 마크, 응답에서 붙이는 마크, 마크 이름(입력, 붙여넣기, 변경, 삭제, 다시 시작한 뒤), **★** 필터, 응답 아래에 답하는 메시지의 시각과 함께 나오는 **↑ #7**(오늘인 경우와 날짜가 붙는 다른 날의 경우, 영어와 스페인어), 두 메뉴에서 실행한 **다시 사용**(써 둔 내용 유지, 텍스트가 별도 줄에 들어감, 아무것도 보내지 않음, 첨부 파일이 있는 메시지의 항목), 설정이 열린 상태에서의 **다시 사용**, 압축 선과 명령 팔레트에서 마크한 내용 다시 알리기(써 둔 내용 유지, 아무것도 보내지 않음), 메시지 230개인 세션에서 메시지 찾기, 압축, 되돌린 뒤 다시 보내기, 대기열의 메시지, 첨부 파일 하나만 있는 메시지, 서브에이전트 세션, 이틀에 걸친 세션, 세션을 빠르게 바꾸기, 두 스위치, 여섯 가지 명령(모두 명령 팔레트에 표시되고, 그중 하나는 팔레트에서 골라 실행), 밝은 테마와 어두운 테마, 메시지 230개와 3000개인 세션에서의 부드러운 스크롤, 일회용 로컬 npm 레지스트리에서의 패키지 설치와 그 동의 대화 상자, `opencode.json`에 적은 로컬 폴더 불러오기(직접 추가와 설치 프로그램 모두)입니다. 또한 명령줄에서 그 레지스트리를 대상으로 `opencode plugin update`와 `opencode plugin remove`를 시험했습니다. 0.6.0 버전은 일회용 프로필에 npm과 GitHub 태그로도 설치해 동의 대화 상자와 스트립을 확인했습니다. 조작은 시뮬레이션이었고 사람이 직접 한 것이 아닙니다. 그 밖의 모든 것은 앱을 시뮬레이션하는 자동 테스트로 확인합니다.

확인하지 않은 것: 실제 프로필에서의 일상적인 사용, 실제 모델이 응답하는 세션, Windows, macOS, 여러 서버, 오른쪽에서 왼쪽으로 쓰는 언어, 스크린 리더, 분기한 세션, 업데이트한 사본을 앱에서 실행하기, 앱 기본 밝은 테마와 어두운 테마 이외의 테마. Windows와 macOS에서는 자동 테스트만 실행합니다.

OpenCode Desktop의 플러그인 인터페이스는 아직 실험 단계이며, Waypoints는 서버 자체의 API로 메시지를 읽는데 이 API는 플러그인 인터페이스에 속하지 않습니다. OpenCode를 업데이트한 뒤 일부가 작동하지 않을 수 있습니다. 그 부분은 숨겨지고 나머지는 계속 작동하며, **Waypoints: 진단**이 어느 부분인지 알려 줍니다. 플러그인 화면은 영어, 스페인어, 프랑스어, 독일어, 이탈리아어, 포르투갈어(브라질), 중국어 간체, 일본어, 한국어로 제공되며 앱의 언어를 따릅니다. 영어가 아닌 언어의 안내서는 원어민 검토 없이 번역했습니다. 수정 제안을 환영합니다.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## 터미널에서

OpenCode 터미널(OpenCode 2.6.6 이상)에서는 Waypoints가 같은 번호를 사이드바에 그리드로 보여 줍니다. 위의 설치만으로 함께 쓸 수 있습니다.

<img width="100%" alt="OpenCode 터미널에서 연 예시 세션. 오른쪽 사이드바의 Context 아래에 Waypoints 그리드가 있습니다. '어제' 아래에 1~3, '오늘' 아래에 4~10이 있고, 5는 초록, 7은 보라로 칠해져 있으며, 5 뒤의 가는 세로선은 컨텍스트가 압축된 곳입니다" src="docs/screenshots/ko/terminal.png">

- 번호를 **클릭**하거나 `/wp 7`을 입력하면 메시지 7로 이동합니다.
- 번호를 **마우스 오른쪽 버튼으로 클릭**하거나 `/wp-mark 7`을 입력하면 마크할 수 있습니다.
- **★**는 마크한 번호만 보여 주고, **↩**를 누르면 읽던 위치로 돌아갑니다.

<details>
<summary><strong>터미널: 설치, 사용법, 한계</strong></summary>

#### 설치

위의 어느 방법이든 Waypoints를 `opencode.json`에 넣으며, OpenCode Desktop과 그 OpenCode 서버에 연결된 모든 터미널이 거기서 불러옵니다. 터미널에서만 쓰려면 대신 로컬 사본의 경로(**로컬 폴더, ZIP 또는 직접 설정** 참고)를 `~/.config/opencode/cli.json`의 `plugins`에 넣으세요.

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### 사용법

그리드는 사이드바의 **Context** 아래에 있으며, 오래된 메시지부터 OpenCode Desktop과 같은 번호로 나열됩니다. 세션의 메시지 목록이 모두 확인되면 머리글에 **Waypoints · 230**이 표시됩니다. 마크한 번호는 그 마크의 색으로 칠해집니다. 여러 날에 걸친 세션에서는 각 날의 이름이 그날의 번호 위에 나옵니다. 두 번호 사이의 가는 세로선은 컨텍스트가 압축된 곳을 나타냅니다. 포인터를 올려 두면 자동인지 수동인지, 언제 압축되었는지 볼 수 있습니다. 첨부 파일만 있는 메시지는 회색이고, 대기열에서 기다리는 메시지는 번호 없는 회색 점입니다. 번호가 다 들어가지 않으면 그리드는 페이지로 나누어 보여 주며, 첫 메시지와 마지막 메시지는 항상 보입니다. 이전 메시지는 **‹**, 다음 메시지는 **›**를 클릭하세요. 화살표에 포인터를 올려 두면 어떤 메시지를 보여 주는지 알 수 있습니다. 서브에이전트 세션에는 그리드가 없습니다.

- **이동:** 번호를 클릭하거나 입력창에 `/wp 7`을 입력하세요. `/wp 캐시`처럼 단어를 입력해도 됩니다. 첫머리에 그 단어가 있는 메시지로 이동하고, 여러 개면 목록을 보여 줍니다.
- **마크:** 번호를 마우스 오른쪽 버튼으로 클릭하거나 `/wp-mark 7`을 입력하세요. 대화 상자에 메시지의 시각과 앞부분, 다섯 가지 색, **마크 제거**가 나옵니다.
- 머리글의 **★**는 마크한 번호만 보여 줍니다. 다시 클릭하면 모두 보입니다.
- 머리글의 **↩**는 직전에 이동했던 번호로 돌아가고, 첫 이동 뒤에는 대화의 끝으로 갑니다.
- **Ctrl+P**를 누르면 터미널 명령 목록이 나옵니다. **Waypoints: 메시지로 이동…**과 **Waypoints: 메시지 마크…**는 번호를 묻고(앞의 명령은 단어도 받습니다), **Waypoints: 돌아가기**, **Waypoints: 그리드 표시 또는 숨기기**, **Waypoints: 진단**은 입력이 필요 없습니다.

문구는 시스템에 설정된 언어(`LC_ALL`, `LC_MESSAGES` 또는 `LANG`)를 따릅니다. **Jump to message** 같은 터미널 자체의 문구는 영어입니다.

#### 한계

- 120열 이하에서는 터미널이 사이드바를 숨기고, 그리드도 함께 숨겨집니다. **Ctrl+X**를 누른 다음 **B**를 누르면 보입니다. 터미널은 이 선택을 `cli.json`에 저장하고, 더 넓은 창에서도 모든 세션에 그대로 적용합니다. 바꾸려면 같은 키를 누르세요. 사이드바가 숨겨져 있어도 `/wp 7`과 `/wp-mark 7`은 작동합니다.
- 첨부 파일만 있는 메시지로는 이동할 수 없습니다. 그 번호를 클릭하면 대신 터미널의 **Jump to message**가 열리고 짧은 알림이 표시됩니다. 올바른 메시지로 간다고 확신할 수 없을 때마다 Waypoints는 이렇게 합니다.
- **↩**는 Waypoints로 한 이동만 알고, 직접 스크롤한 위치는 모릅니다.
- 터미널에서 한 마크는 터미널이 실행되는 컴퓨터에 저장되며, OpenCode Desktop의 마크와 따로 관리됩니다. 한쪽에서 마크한 번호가 다른 쪽에서는 마크되어 있지 않습니다.
- 미리 보기, 마크 이름, **다시 사용**, 마크한 내용 다시 알리기, 응답 아래의 번호와 시각, 읽고 있는 메시지 강조 표시는 없습니다.
- 터미널에서는 OpenCode 2.6.6 이상이 필요합니다.
- Waypoints가 `opencode.json`에 있으면 터미널도 불러옵니다. 업데이트로 터미널 부분이 추가될 때도 마찬가지이며, 미리 묻지 않습니다. 터미널에는 플러그인 동의 대화 상자가 없기 때문입니다. **Waypoints: 그리드 표시 또는 숨기기**로 그리드를 숨길 수 있습니다.

Linux의 OpenCode 2.7.0 터미널에서 확인했습니다. 터미널은 일회용 프로필에서 화면 없이 실행했고, 예시 세션에는 가짜 모델이 응답했습니다. 확인한 것은 메시지가 2개, 30개, 230개인 세션의 그리드, 처음 근처·중간·끝에서의 클릭과 `/wp`, 방금 연 터미널에서의 첫 이동(markdown 응답과 압축 요약이 있는 세션), 이동 직후에 연 명령 팔레트(열린 채 유지), 명령 팔레트에서 고른 이동, 첨부 파일 하나만 있는 메시지, 마우스 오른쪽 클릭과 `/wp-mark`로 붙이고 다시 시작한 뒤에도 남는 마크, **★**, **↩**, 압축 세로선과 그 설명, 날의 이름, 화살표와 그 설명, 폭이 좁은 터미널과 높이가 낮은 터미널, 서브에이전트 세션, 대기열의 메시지, `opencode.json`과 `cli.json`에 넣은 Waypoints와 일회용 로컬 npm 레지스트리에서의 설치, 두 파일 중 어느 쪽에든 넣은 로컬 사본(ZIP 또는 복제한 저장소), 스페인어 문구, 단어를 넣은 `/wp`(한 개, 여러 개, 없음), 그리고 어떤 세션도 바뀌지 않는다는 점입니다. 0.6.0 버전은 npm과 GitHub 태그로도 설치해 그리드, 클릭으로 하는 이동, **Waypoints: 진단**을 확인했고, npm으로 설치한 것은 `opencode plugin remove`도 시험했습니다. 클릭과 키 입력은 시뮬레이션했습니다. 확인하지 않은 것: Windows, macOS, 실제 모델, 다른 컴퓨터의 서버, 기본 테마 이외의 테마.

</details>

## 프로젝트

[변경 기록](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [기여 방법](CONTRIBUTING.md) · [보안](SECURITY.md) · [MIT 라이선스](LICENSE)

[![기여자](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>활동</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>
