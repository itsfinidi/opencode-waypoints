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
> **O Waypoints 0.4 precisa do OpenCode Desktop 2.6.1 ou posterior.** O OpenCode Desktop 2.6 não carrega mais o Waypoints 0.2.1 nem as versões anteriores. Se você continuar no OpenCode Desktop 2.5.1, fique no Waypoints 0.2.1: a última parte da instalação, mais abaixo, explica como.

Sessão longa, e aquilo que você pediu uma hora atrás ficou em algum lugar lá em cima? Este plugin não oficial para o OpenCode Desktop adiciona uma coluna de quadrados numerados na borda direita da janela, um para cada mensagem que você enviou. Clique em um quadrado e a conversa salta para essa mensagem. Embaixo de cada resposta, **↑ #7 · 16:37** mostra o número da mensagem que ela responde e a hora em que você a enviou, então “o 7” quer dizer a mesma coisa nos dois lugares. O Waypoints só lê a sua sessão: nunca envia, desfaz nem exclui nada. Se você pedir, ele também pode colocar de volta uma das suas mensagens na caixa onde você digita.

![Uma sessão de exemplo com o tema escuro e a faixa de quadrados numerados na borda direita da janela: o quadrado ↩ no topo, três quadrados marcados, reticências no lugar de duas mensagens, o quadrado ★ e ↑ #4 embaixo de uma resposta](docs/screenshots/en.png)

*Sessão de exemplo. O quadrado destacado é a mensagem que está sendo lida; os quadrados coloridos são marcas.*

## Instalação · v0.4.0

### Desktop

Escolha **um único comando**. Uma entrada global em `opencode.json(c)` adiciona o plugin a todas as janelas. Se você usava uma cópia local, remova primeiro o caminho dela de `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (fixado nesta versão)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

O OpenCode Desktop pergunta se você quer ativar o plugin na primeira vez que o carrega, e pode perguntar de novo depois de uma atualização. O Waypoints não pede nenhuma permissão especial: a janela lista só a interface e o acesso somente leitura que qualquer plugin tem.

Para desinstalar, troque `add` por `remove` no comando usado. A entrada do npm continua na versão que instalou até você atualizá-la:

```sh
opencode plugin update opencode-waypoints
```

Para mudar uma entrada do GitHub para uma versão mais nova, remova-a e adicione a nova tag.

### Alternativa local

1. Extraia o [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip) em uma pasta permanente ou clone o repositório. O plugin compilado está incluído; não é preciso instalar nada com npm.

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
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

3. Reinicie o OpenCode Desktop se a faixa não aparecer e ative o plugin quando ele perguntar. Uma segunda pasta com os mesmos arquivos foi carregada sem perguntar de novo; se os arquivos mudarem, o OpenCode Desktop pode perguntar de novo. Para atualizar, substitua o caminho antigo em vez de carregar duas cópias. O ID do plugin é `opencode-waypoints`.

### OpenCode Desktop 2.5.1

O Waypoints 0.4 não carrega no OpenCode Desktop 2.5.1. Nele, remova qualquer outra entrada do Waypoints, fixe a versão 0.2.1 com **um** destes comandos e não atualize essa entrada:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## Uso

### A faixa

Abra uma sessão em que você enviou pelo menos duas mensagens. A faixa é uma coluna estreita na borda direita da janela, com a mensagem mais antiga no topo. Ela tem uma coluna própria, então nunca cobre a conversa, o painel lateral nem as configurações. O quadrado da mensagem que você está lendo fica destacado. Uma sessão longa é cortada como os números de página de uma tabela: a faixa mostra a primeira mensagem, a última e as que estão em volta da que você está lendo, com **…** no lugar das demais. Clique em um **…** para ver as mensagens que ele esconde; a roda do mouse não move a faixa. A faixa volta a acompanhar sua leitura quando você rola a conversa. Um **…** mostra o que esconde: seus pontos ficam com as cores das marcas, uma linha contínua indica uma compactação e uma pontilhada uma mudança de dia. Deixe o ponteiro sobre ele para ver quantas mensagens marcadas e compactações há dentro dele e, em uma sessão de vários dias, as datas que ele abrange.

- **Saltar:** clique em um quadrado. A conversa vai para essa mensagem, mesmo quando ela está bem para trás, em um trecho do histórico que ainda não foi carregado. O quadrado pisca enquanto o Waypoints procura a mensagem; se ela não puder ser alcançada em alguns segundos, um aviso curto informa isso.
- **Voltar:** depois de um salto, um quadrado **↩** aparece no topo da faixa. Ele leva você de volta ao começo da mensagem que estava lendo, não ao ponto exato da tela. Ele guarda os últimos 20 saltos de cada sessão até você fechar a janela.
- **Prévia:** passe o ponteiro sobre um quadrado para ver o número, o horário, o início da sua mensagem e a quantidade de anexos. O cartão também mostra o início da resposta se o OpenCode a tiver carregado ou se o Waypoints ainda guardar o trecho na memória. Para mensagens antigas, talvez você precise ir até a mensagem primeiro.
- **Teclado:** execute **Waypoints: ir para a faixa** na paleta de comandos. Depois use as teclas de seta, **Home** e **End** para ir de um quadrado a outro e **Enter** para saltar. O Waypoints desenha seu próprio anel em volta do quadrado em que o teclado está.

### Números

O número é a posição da mensagem entre as suas nessa sessão, começando em 1. Ele não muda quando o histórico mais antigo é carregado nem quando o contexto é compactado. Se você desfizer mensagens e enviar outra coisa, as mensagens desfeitas são excluídas e os números delas são usados de novo.

Embaixo de cada resposta, **↑ #7 · 16:37** diz qual das suas mensagens ela responde e a que horas você a enviou; em outro dia mostra também a data e, em outro ano, o ano. Clique com o botão direito em uma das suas mensagens e o menu dela mostra o número, **Mensagem #7**. Uma mensagem só com anexos conta. Uma mensagem ainda na fila não conta: ela aparece como um quadrado esmaecido sem número até ser entregue.

### Marcas

Clique com o botão direito em um quadrado e escolha uma das cinco cores em **Marcar**. Na conversa, clique com o botão direito em uma das suas mensagens e escolha uma linha como **Marcar de vermelho**. O quadrado fica com essa cor. Escolha **Remover marca** em qualquer um dos menus para tirá-la. Quando uma sessão tem marcas, um quadrado **★** na parte de baixo da faixa mostra só as mensagens marcadas; clique nele de novo para ver todas.

As marcas são guardadas por sessão e acompanham a mensagem, não o número dela. O OpenCode Desktop as salva neste computador para todas as suas janelas, e elas não são copiadas para uma sessão bifurcada. As marcas feitas com o Waypoints 0.2 não passam para a 0.4.

O menu de um quadrado e o das suas mensagens na conversa também têm **Usar de novo**: ele coloca o texto dessa mensagem onde está o cursor, na caixa onde você digita, e leva o teclado para lá, para você poder alterá-lo antes de enviar. Ele nunca envia nada nem apaga o que você já tinha escrito. Os anexos não são copiados; em uma mensagem que tinha anexos, a linha diz **Usar de novo (sem anexos)**. Em um comando, você recebe o que digitou. Só funciona na sessão que você está vendo: no menu de um quadrado, a linha fica desativada quando não pode ser usada, por exemplo com as configurações abertas. Uma mensagem só com anexos não tem texto para usar de novo. Se a mensagem não puder ser lida, um aviso curto informa isso.

### Compactação

Uma linha curta entre dois quadrados mostra onde o contexto foi compactado. Deixe o ponteiro sobre ela para ver se a compactação foi automática ou manual, e quando. Enquanto uma compactação está em andamento, a linha dela fica esmaecida. A compactação nunca muda um número.

### Dias

Uma linha pontilhada entre dois quadrados mostra onde começa um novo dia, pelo relógio deste computador. Deixe o ponteiro sobre ela para ver o dia. Uma sessão que cabe em um só dia não tem nenhuma.

## Configurações e comandos

Abra **Configurações › Waypoints**: **Ctrl+,** abre as configurações no Linux (no OpenCode Desktop 2.6.1, a engrenagem na barra superior da janela também), e **Waypoints** é uma página da coluna da esquerda. Ela tem duas chaves:

- **Mostrar a faixa de mensagens**
- **Mostrar o número em cada mensagem** liga e desliga **↑ #7 · 16:37** embaixo das respostas.

Na paleta de comandos (**Ctrl+K** no Linux):

- **Waypoints: mostrar ou ocultar a faixa**
- **Waypoints: voltar**
- **Waypoints: ir para a faixa** leva o teclado para a faixa.
- **Waypoints: diagnóstico** mostra quais partes do app o plugin encontrou. Inclua o texto dele em um relatório de bug.

Nenhum comando tem atalho. Atribua um em **Configurações › Atalhos**.

## O que o Waypoints não faz

- Ele nunca altera uma sessão. Não envia, não desfaz, não bifurca e não exclui nada.
- Ele não faz requisições de rede próprias. Lê as mensagens do servidor OpenCode ao qual a sessão pertence e nada mais.
- Ele não mostra a faixa nem números em sessões de subagentes, nem a faixa em sessões com menos de duas mensagens suas.
- Ele não funciona no terminal.

## Compatibilidade e limites

Verificado no Linux com o OpenCode Desktop 2.6.1 e um perfil descartável, com sessões de exemplo respondidas por um modelo falso: um plugin auxiliar e a interface de inspeção do próprio app executaram um conjunto de verificações dentro do app real. Elas cobrem a faixa ao lado do painel lateral e das configurações, saltar para mensagens carregadas e não carregadas, saltar duas vezes para a mesma mensagem, voltar, o teclado, marcas pelos dois menus e depois de reiniciar, o filtro **★**, **↑ #7** embaixo das respostas, a compactação, desfazer e enviar de novo, mensagens na fila, uma mensagem só com um anexo, sessões de subagentes, dois dias em uma sessão, trocar de sessão rapidamente, as duas chaves, os quatro comandos, todos listados na paleta de comandos e um deles escolhido nela, os temas claro e escuro, a rolagem fluida em sessões de 230 e 3000 mensagens, instalar o pacote por um registro npm local descartável com a janela de consentimento, e carregar uma pasta local indicada no `opencode.json`, adicionada à mão e com o instalador. Pela linha de comando, também foram testados `opencode plugin update` e `opencode plugin remove` com esse registro. Os gestos foram simulados, não a mão de uma pessoa. Para todo o resto, testes automatizados simulam o app. As verificações dentro do app foram executadas de novo com o OpenCode Desktop 2.6.4 e 2.6.6.

Não verificado: o uso diário em um perfil real, sessões respondidas por um modelo real, Windows, macOS, vários servidores, idiomas escritos da direita para a esquerda, sessões bifurcadas, a instalação pelo GitHub, o app rodando uma cópia atualizada, e temas diferentes do claro e do escuro do próprio app. No Windows e no macOS só rodam os testes automatizados.

A interface de plugins do OpenCode Desktop ainda é experimental, e o Waypoints lê as mensagens pela API do próprio servidor, que não faz parte dela. Depois de uma atualização do OpenCode, uma parte pode parar de funcionar: essa parte se oculta, o resto continua funcionando e **Waypoints: diagnóstico** diz qual. A interface do plugin está em inglês, espanhol, francês, alemão, italiano, português (Brasil), chinês simplificado, japonês e coreano, e segue o idioma do app.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Atividade do projeto

[Histórico de alterações](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Colaboradores

[![Colaboradores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
