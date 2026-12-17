<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Um quadrado numerado para cada mensagem que enviou. Clique num quadrado para voltar a ela.</strong></p>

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
> **O Waypoints 0.2.1 e as versões anteriores não funcionam no OpenCode Desktop 2.6.** Essa versão da aplicação já não carrega plugins feitos como o Waypoints, pelo que a faixa não aparece. Continuam a funcionar no OpenCode Desktop 2.5.1. Está a ser preparada uma versão para a 2.6.

Sessão longa, e aquilo que pediu há uma hora ficou algures lá muito em cima? Este plugin não oficial para o OpenCode Desktop coloca uma faixa de quadrados numerados ao lado da conversa, um por cada mensagem que enviou. Clique num quadrado e a conversa salta para essa mensagem. O mesmo número aparece junto da própria mensagem, pelo que “o 7” significa o mesmo nos dois sítios. O Waypoints limita-se a ler a sua sessão: nunca envia, desfaz nem elimina nada.

![Uma sessão com a faixa de quadrados numerados à esquerda, cortada com reticências, dois quadrados marcados e a pré-visualização de uma mensagem](docs/screenshots/en.png)

*Sessão de exemplo. O quadrado realçado é a mensagem que está a ser lida; os quadrados coloridos são marcas.*

## Instalação · v0.2.1

### Desktop

Escolha **um único comando**. Uma entrada global em `opencode.json(c)` adiciona o plugin a todas as janelas. Se usava uma cópia local, retire primeiro o caminho dela de `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (fixado nesta versão)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

Para desinstalar, substitua `add` por `remove` no comando utilizado. A entrada npm mantém-se na versão que instalou até a atualizar:

```sh
opencode plugin update opencode-waypoints
```

Para passar uma entrada do GitHub para uma versão mais recente, retire-a e adicione a nova etiqueta.

### Alternativa local

1. Extraia o [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip) para uma pasta permanente ou clone o repositório. O plugin compilado está incluído; não precisa de instalar nada com npm.

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. Nessa pasta, execute o instalador (Node.js 24 ou mais recente). Reveja a pré-visualização e confirme.

   ```sh
   node scripts/install.mjs
   ```

   Mantém os seus outros plugins e comentários, nunca adiciona uma segunda cópia, substitui outra entrada do Waypoints e guarda uma cópia `.waypoints-backup-<date>` junto do ficheiro que altera.

   **Manualmente, ou sem Node.js:** adicione o caminho absoluto da pasta que contém `package.json` a `plugins` em `~/.config/opencode/opencode.json` ou `~/.config/opencode/opencode.jsonc` (`~` representa a sua pasta pessoal). Mantenha as entradas existentes. Substitua o caminho de exemplo pelo seu.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Reinicie o OpenCode Desktop se a faixa não aparecer. Para atualizar, substitua o caminho antigo em vez de carregar duas cópias. O ID do plugin é `opencode-waypoints`.

## Utilização

### A faixa

Abra uma sessão em que tenha enviado pelo menos duas mensagens. A faixa aparece à esquerda da conversa, centrada, com a mensagem mais antiga em cima. O quadrado da mensagem que está a ler fica realçado. Uma sessão longa é cortada como os números de página de uma tabela: a faixa mostra a primeira mensagem, a última e as que rodeiam a que está a ler, com **…** no lugar das restantes. Clique num **…**, ou rode a roda do rato sobre a faixa, para ver as mensagens que ele esconde; a faixa volta a acompanhar a sua leitura quando desloca a conversa. Um **…** mostra o que esconde: os seus pontos ficam com as cores das marcas, uma linha contínua indica uma compactação e uma pontilhada uma mudança de dia. Deixe o ponteiro sobre ele para ver quantas mensagens marcadas e compactações há lá dentro e, numa sessão de vários dias, as datas que abrange.

- **Saltar:** clique num quadrado. A mensagem vai para o topo da conversa, mesmo quando está muito para trás, numa parte do histórico ainda não carregada. Volte a clicar no quadrado, ou prima **Esc**, para cancelar um salto que ainda está à procura da mensagem. Rodar a roda do rato também o cancela.
- **Voltar:** depois de um salto, aparece um quadrado **↩** no topo da faixa. Leva-o de volta ao ponto onde estava a ler, à mesma altura. Guarda os últimos 20 saltos de cada sessão até fechar a janela.
- **Pré-visualização:** deixe o ponteiro sobre um quadrado para ver o número da mensagem, a hora, o seu texto e, quando essa parte da sessão está carregada, o início da resposta.
- **Teclado:** a faixa é uma única paragem na ordem de tabulação. Use as teclas de seta, **Home** e **End** para passar de um quadrado a outro e **Enter** para saltar.

### Números

O número é a posição da mensagem entre as suas nessa sessão, a começar em 1. Não muda quando o histórico mais antigo é carregado nem quando o contexto é compactado. Se desfizer mensagens e enviar outra coisa, as mensagens desfeitas são eliminadas e os números delas voltam a ser usados.

As mensagens só com anexos e as que vieram de um comando `/` contam. Os comandos de shell (`!`), as mensagens ainda em fila de espera e tudo o que a própria aplicação escreveu não contam. Uma mensagem em fila de espera aparece como um quadrado tracejado sem número até ser entregue.

### Marcas

Clique com o botão direito num quadrado, ou coloque o foco nele e prima a tecla do menu de contexto ou **Shift+F10**, e escolha uma das cinco cores. O quadrado e o número na mensagem ficam com essa cor. Escolha **Remover marca** no mesmo menu para a retirar. Quando uma sessão tem marcas, um quadrado **★** no fundo da faixa mostra apenas as mensagens marcadas; volte a clicar nele para as ver todas.

As marcas são guardadas por sessão e acompanham a mensagem, não o número dela. Ficam guardadas com as definições do próprio OpenCode Desktop neste computador e não são copiadas para uma sessão bifurcada.

### Compactação

Uma linha curta entre dois quadrados mostra onde o contexto foi compactado. Deixe o ponteiro sobre ela para ver se a compactação foi automática ou manual, e quando. A compactação nunca altera um número.

### Dias

Uma linha pontilhada entre dois quadrados mostra onde começa um novo dia, segundo o relógio deste computador. Deixe o ponteiro sobre ela para ver a data. Uma sessão que cabe num só dia não tem nenhuma.

## Definições e comandos

Em **Configurações → Preferências**, em **Waypoints**:

- **Mostrar a faixa de mensagens**
- **Mostrar o número em cada mensagem**

Na paleta de comandos:

- **Waypoints: mostrar ou ocultar a faixa**
- **Waypoints: voltar**
- **Waypoints: diagnóstico** mostra que partes da aplicação o plugin encontrou. Inclua o texto num relatório de erro.

Nenhum comando tem atalho. Atribua um em **Configurações → Atalhos**.

## O que o Waypoints não faz

- Nunca altera uma sessão. Não envia, não desfaz, não bifurca e não elimina nada.
- Não faz pedidos de rede próprios. Lê as mensagens do servidor OpenCode a que a sessão pertence e mais nada.
- Não mostra a faixa em sessões de subagentes, em janelas com menos de 768 px de largura nem em sessões com menos de duas mensagens suas.
- Não funciona no terminal.

## Compatibilidade e limites

Verificado em Linux com o OpenCode Desktop 2.5.1 e um perfil descartável: um plugin auxiliar executou um conjunto de verificações dentro da aplicação real, com sessões de exemplo respondidas por um modelo falso. Abrangem saltar para mensagens carregadas e não carregadas, saltar duas vezes para a mesma mensagem, voltar, marcas que sobrevivem a um recarregamento, a compactação, desfazer e voltar a enviar, mensagens em fila de espera, sessões de subagentes, o painel lateral, uma janela estreita, as duas definições, a funcionalidade experimental **Nova linha do tempo** e desativar o plugin. Os gestos foram eventos simulados, não a mão de uma pessoa. Para tudo o resto, testes automáticos simulam a aplicação.

Não verificado: as linhas de mudança de dia e o que um **…** mostra (que só os testes automáticos cobrem), o uso diário num perfil real, sessões respondidas por um modelo real, Windows, macOS, temas claros, idiomas escritos da direita para a esquerda, servidores remotos, sessões bifurcadas e qualquer versão do OpenCode que não a 2.5.1. Em Windows e macOS só correm os testes automáticos.

O OpenCode não tem uma forma pública de deslocar a conversa até uma mensagem nem de desenhar ao lado dela. O Waypoints depende da estrutura interna da aplicação para a faixa, os números e o salto. Depois de uma atualização do OpenCode, uma parte pode deixar de funcionar: essa parte oculta-se, o resto continua a funcionar e **Waypoints: diagnóstico** indica qual. A interface do plugin está em inglês, espanhol, francês, alemão, italiano, português (Brasil), chinês simplificado, japonês e coreano, e segue o idioma da aplicação.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Atividade do projeto

[Histórico de alterações](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Contribuidores

[![Contribuidores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
