<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Um quadrado numerado para cada mensagem que você enviou. Clique em um quadrado para voltar a ela.</strong></p>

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
> **O Waypoints 0.2.1 e as versões anteriores não funcionam no OpenCode Desktop 2.6.** Essa versão do app não carrega mais plugins feitos como o Waypoints, então a faixa não aparece. Eles continuam funcionando no OpenCode Desktop 2.5.1. Uma versão para a 2.6 está sendo preparada.

Sessão longa, e aquilo que você pediu uma hora atrás ficou em algum lugar lá em cima? Este plugin não oficial para o OpenCode Desktop coloca uma faixa de quadrados numerados ao lado da conversa, um para cada mensagem que você enviou. Clique em um quadrado e a conversa salta para essa mensagem. O mesmo número aparece ao lado da própria mensagem, então “o 7” quer dizer a mesma coisa nos dois lugares. O Waypoints só lê a sua sessão: nunca envia, desfaz nem exclui nada.

![Uma sessão com a faixa de quadrados numerados à esquerda, cortada com reticências, dois quadrados marcados e a prévia de uma mensagem](docs/screenshots/en.png)

*Sessão de exemplo. O quadrado destacado é a mensagem que está sendo lida; os quadrados coloridos são marcas.*

## Instalação · v0.2.1

### Desktop

Escolha **um único comando**. Uma entrada global em `opencode.json(c)` adiciona o plugin a todas as janelas. Se você usava uma cópia local, remova primeiro o caminho dela de `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (fixado nesta versão)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

Para desinstalar, troque `add` por `remove` no comando usado. A entrada do npm continua na versão que instalou até você atualizá-la:

```sh
opencode plugin update opencode-waypoints
```

Para mudar uma entrada do GitHub para uma versão mais nova, remova-a e adicione a nova tag.

### Alternativa local

1. Extraia o [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip) em uma pasta permanente ou clone o repositório. O plugin compilado está incluído; não é preciso instalar nada com npm.

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. Nessa pasta, execute o instalador (Node.js 24 ou mais recente). Revise a prévia e confirme.

   ```sh
   node scripts/install.mjs
   ```

   Ele mantém seus outros plugins e comentários, nunca adiciona uma segunda cópia, substitui outra entrada do Waypoints e salva uma cópia `.waypoints-backup-<date>` ao lado do arquivo que altera.

   **Manualmente, ou sem Node.js:** adicione o caminho absoluto da pasta que contém `package.json` a `plugins` em `~/.config/opencode/opencode.json` ou `~/.config/opencode/opencode.jsonc` (`~` representa a sua pasta pessoal). Mantenha as entradas existentes. Troque o caminho de exemplo pelo seu.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Reinicie o OpenCode Desktop se a faixa não aparecer. Para atualizar, substitua o caminho anterior em vez de carregar duas cópias. O ID do plugin é `opencode-waypoints`.

## Uso

### A faixa

Abra uma sessão em que você enviou pelo menos duas mensagens. A faixa aparece à esquerda da conversa, centralizada, com a mensagem mais antiga no topo. O quadrado da mensagem que você está lendo fica destacado. Uma sessão longa é cortada como os números de página de uma tabela: a faixa mostra a primeira mensagem, a última e as que estão em volta da que você está lendo, com **…** no lugar das demais. Clique em um **…**, ou gire a roda do mouse sobre a faixa, para ver as mensagens que ele esconde; a faixa volta a acompanhar sua leitura quando você rola a conversa. Um **…** mostra o que esconde: seus pontos ficam com as cores das marcas, uma linha contínua indica uma compactação e uma pontilhada uma mudança de dia. Deixe o ponteiro sobre ele para ver quantas mensagens marcadas e compactações há dentro dele e, em uma sessão de vários dias, as datas que ele abrange.

- **Saltar:** clique em um quadrado. A mensagem vai para o topo da conversa, mesmo quando está bem para trás, em um trecho do histórico que ainda não foi carregado. Clique no quadrado de novo, ou pressione **Esc**, para cancelar um salto que ainda está procurando a mensagem. Girar a roda do mouse também cancela.
- **Voltar:** depois de um salto, um quadrado **↩** aparece no topo da faixa. Ele leva você de volta ao ponto em que estava lendo, na mesma altura. Ele guarda os últimos 20 saltos de cada sessão até você fechar a janela.
- **Prévia:** deixe o ponteiro sobre um quadrado para ver o número da mensagem, o horário, o seu texto e, quando essa parte da sessão está carregada, o começo da resposta.
- **Teclado:** a faixa é uma única parada na ordem de tabulação. Use as teclas de seta, **Home** e **End** para ir de um quadrado a outro e **Enter** para saltar.

### Números

O número é a posição da mensagem entre as suas naquela sessão, começando em 1. Ele não muda quando o histórico mais antigo é carregado nem quando o contexto é compactado. Se você desfizer mensagens e enviar outra coisa, as mensagens desfeitas são excluídas e os números delas são usados de novo.

Mensagens só com anexos e mensagens que vieram de um comando `/` contam. Comandos de shell (`!`), mensagens ainda na fila e tudo o que o próprio aplicativo escreveu não contam. Uma mensagem na fila aparece como um quadrado tracejado sem número até ser entregue.

### Marcas

Clique com o botão direito em um quadrado, ou coloque o foco nele e pressione a tecla de menu de contexto ou **Shift+F10**, e escolha uma das cinco cores. O quadrado e o número na mensagem ficam com essa cor. Escolha **Remover marca** no mesmo menu para tirá-la. Quando uma sessão tem marcas, um quadrado **★** na parte de baixo da faixa mostra só as mensagens marcadas; clique nele de novo para ver todas.

As marcas são guardadas por sessão e acompanham a mensagem, não o número dela. Elas ficam salvas com as configurações do próprio OpenCode Desktop neste computador e não são copiadas para uma sessão bifurcada.

### Compactação

Uma linha curta entre dois quadrados mostra onde o contexto foi compactado. Deixe o ponteiro sobre ela para ver se a compactação foi automática ou manual, e quando. A compactação nunca muda um número.

### Dias

Uma linha pontilhada entre dois quadrados mostra onde começa um novo dia, de acordo com o relógio deste computador. Deixe o ponteiro sobre ela para ver a data. Uma sessão que cabe em um só dia não tem nenhuma.

## Configurações e comandos

Em **Configurações → Preferências**, em **Waypoints**:

- **Mostrar a faixa de mensagens**
- **Mostrar o número em cada mensagem**

Na paleta de comandos:

- **Waypoints: mostrar ou ocultar a faixa**
- **Waypoints: voltar**
- **Waypoints: diagnóstico** mostra quais partes do aplicativo o plugin encontrou. Inclua o texto dele em um relato de bug.

Nenhum comando tem atalho. Atribua um em **Configurações → Atalhos**.

## O que o Waypoints não faz

- Ele nunca altera uma sessão. Não envia, não desfaz, não bifurca e não exclui nada.
- Ele não faz requisições de rede próprias. Lê as mensagens do servidor OpenCode ao qual a sessão pertence e nada mais.
- Ele não mostra a faixa em sessões de subagentes, em janelas com menos de 768 px de largura nem em sessões com menos de duas mensagens suas.
- Ele não funciona no terminal.

## Compatibilidade e limitações

Verificado no Linux com o OpenCode Desktop 2.5.1 e um perfil descartável: um plugin auxiliar executou um conjunto de verificações dentro do aplicativo real, com sessões de exemplo respondidas por um modelo falso. Elas cobrem saltar para mensagens carregadas e não carregadas, saltar duas vezes para a mesma mensagem, voltar, marcas que sobrevivem a um recarregamento, compactação, desfazer e enviar de novo, mensagens na fila, sessões de subagentes, o painel lateral, uma janela estreita, as duas configurações, o experimento **Nova linha do tempo** e desativar o plugin. Os gestos eram eventos simulados, não a mão de uma pessoa. Testes automatizados simulam o aplicativo para todo o resto.

Não verificado: as linhas de mudança de dia e o que um **…** mostra (que só os testes automatizados cobrem), o uso diário em um perfil real, sessões respondidas por um modelo real, Windows, macOS, temas claros, idiomas escritos da direita para a esquerda, servidores remotos, sessões bifurcadas e qualquer versão do OpenCode diferente da 2.5.1. No Windows e no macOS só rodam os testes automatizados.

O OpenCode não tem uma forma pública de rolar até uma mensagem nem de desenhar ao lado da conversa. O Waypoints depende da estrutura interna do aplicativo para a faixa, os números e o salto. Depois de uma atualização do OpenCode, uma parte pode parar de funcionar: essa parte se oculta, o restante continua funcionando e **Waypoints: diagnóstico** diz qual foi. A interface do plugin está em inglês, espanhol, francês, alemão, italiano, português (Brasil), chinês simplificado, japonês e coreano, e segue o idioma do aplicativo.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Atividade do projeto

[Histórico de alterações](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Colaboradores

[![Colaboradores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
