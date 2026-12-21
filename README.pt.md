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
> **O Waypoints 0.4 precisa do OpenCode Desktop 2.6.1 ou posterior.** O OpenCode Desktop 2.6 já não carrega o Waypoints 0.2.1 nem as versões anteriores. Se continuar no OpenCode Desktop 2.5.1, mantenha o Waypoints 0.2.1: a última parte da instalação, mais abaixo, explica como.

Sessão longa, e aquilo que pediu há uma hora ficou algures lá muito em cima? Este plugin não oficial para o OpenCode Desktop acrescenta uma coluna de quadrados numerados na margem direita da janela, um por cada mensagem que enviou. Clique num quadrado e a conversa salta para essa mensagem. Por baixo de cada resposta, **↑ #7 · 16:37** indica o número da mensagem a que ela responde e a hora a que a enviou, pelo que “o 7” significa o mesmo nos dois sítios. O Waypoints limita-se a ler a sua sessão: nunca envia, desfaz nem elimina nada. Se lho pedir, também pode voltar a pôr uma das suas mensagens na caixa onde escreve.

![Uma sessão de exemplo com o tema escuro e a faixa de quadrados numerados na margem direita da janela: o quadrado ↩ em cima, três quadrados marcados, reticências no lugar de duas mensagens, o quadrado ★ e ↑ #4 por baixo de uma resposta](docs/screenshots/en.png)

*Sessão de exemplo. O quadrado realçado é a mensagem que está a ser lida; os quadrados coloridos são marcas.*

## Instalação · v0.4.0

### Desktop

Escolha **um único comando**. Uma entrada global em `opencode.json(c)` adiciona o plugin a todas as janelas. Se usava uma cópia local, retire primeiro o caminho dela de `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (fixado nesta versão)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

O OpenCode Desktop pergunta se quer ativar o plugin da primeira vez que o carrega, e pode voltar a perguntar depois de uma atualização. O Waypoints não pede nenhuma permissão especial: a janela indica apenas a interface e o acesso só de leitura que qualquer plugin tem.

Para desinstalar, substitua `add` por `remove` no comando utilizado. A entrada npm mantém-se na versão que instalou até a atualizar:

```sh
opencode plugin update opencode-waypoints
```

Para passar uma entrada do GitHub para uma versão mais recente, retire-a e adicione a nova etiqueta.

### Alternativa local

1. Extraia o [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip) para uma pasta permanente ou clone o repositório. O plugin compilado está incluído; não precisa de instalar nada com npm.

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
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

3. Reinicie o OpenCode Desktop se a faixa não aparecer e ative o plugin quando lhe for perguntado. Uma segunda pasta com os mesmos ficheiros foi carregada sem voltar a perguntar; se os ficheiros mudarem, o OpenCode Desktop pode voltar a perguntar. Para atualizar, substitua o caminho antigo em vez de carregar duas cópias. O ID do plugin é `opencode-waypoints`.

### OpenCode Desktop 2.5.1

O Waypoints 0.4 não carrega no OpenCode Desktop 2.5.1. Aí, remova qualquer outra entrada do Waypoints, fixe a versão 0.2.1 com **um** destes comandos e não atualize essa entrada:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## Utilização

### A faixa

Abra uma sessão em que tenha enviado pelo menos duas mensagens. A faixa é uma coluna estreita na margem direita da janela, com a mensagem mais antiga em cima. Tem uma coluna própria, por isso nunca tapa a conversa, o painel lateral nem as configurações. O quadrado da mensagem que está a ler fica realçado. Uma sessão longa é cortada como os números de página de uma tabela: a faixa mostra a primeira mensagem, a última e as que rodeiam a que está a ler, com **…** no lugar das restantes. Clique num **…** para ver as mensagens que ele esconde; a roda do rato não move a faixa. A faixa volta a acompanhar a sua leitura quando desloca a conversa. Um **…** mostra o que esconde: os seus pontos ficam com as cores das marcas, uma linha contínua indica uma compactação e uma pontilhada uma mudança de dia. Deixe o ponteiro sobre ele para ver quantas mensagens marcadas e compactações há lá dentro e, numa sessão de vários dias, as datas que abrange.

- **Saltar:** clique num quadrado. A conversa vai para essa mensagem, mesmo quando está muito para trás, numa parte do histórico ainda não carregada. O quadrado pisca enquanto o Waypoints procura a mensagem; se não a conseguir alcançar em poucos segundos, um aviso breve di-lo.
- **Voltar:** depois de um salto, aparece um quadrado **↩** no topo da faixa. Leva-o de volta ao início da mensagem que estava a ler, não ao ponto exato do ecrã. Guarda os últimos 20 saltos de cada sessão até fechar a janela.
- **Pré-visualização:** passe o ponteiro sobre um quadrado para ver o número, a hora, o início da sua mensagem e o número de anexos. O cartão também mostra o início da resposta se o OpenCode a tiver carregado ou se o Waypoints ainda guardar o excerto em memória. Nas mensagens mais antigas, poderá ter de ir primeiro à mensagem.
- **Teclado:** execute **Waypoints: ir para a faixa** na paleta de comandos. Depois use as teclas de seta, **Home** e **End** para passar de um quadrado a outro e **Enter** para saltar. O Waypoints desenha o seu próprio anel à volta do quadrado em que está o teclado.

### Números

O número é a posição da mensagem entre as suas nessa sessão, a começar em 1. Não muda quando o histórico mais antigo é carregado nem quando o contexto é compactado. Se desfizer mensagens e enviar outra coisa, as mensagens desfeitas são eliminadas e os números delas voltam a ser usados.

Por baixo de cada resposta, **↑ #7 · 16:37** diz a qual das suas mensagens ela responde e a que horas a enviou; noutro dia mostra também a data e, noutro ano, o ano. Clique com o botão direito numa das suas mensagens e o menu dela mostra o seu número, **Mensagem #7**. Uma mensagem só com anexos conta. Uma mensagem ainda em fila de espera não conta: aparece como um quadrado esbatido sem número até ser entregue.

### Marcas

Clique com o botão direito num quadrado e escolha uma das cinco cores em **Marcar**. Na conversa, clique com o botão direito numa das suas mensagens e escolha uma linha como **Marcar de vermelho**. O quadrado fica com essa cor. Escolha **Remover marca** em qualquer um dos menus para a retirar. Quando uma sessão tem marcas, um quadrado **★** no fundo da faixa mostra apenas as mensagens marcadas; volte a clicar nele para as ver todas.

As marcas são guardadas por sessão e acompanham a mensagem, não o número dela. O OpenCode Desktop guarda-as neste computador para todas as suas janelas, e não são copiadas para uma sessão bifurcada. As marcas feitas com o Waypoints 0.2 não passam para a 0.4.

O menu de um quadrado e o das suas mensagens na conversa têm também **Usar de novo**: põe o texto dessa mensagem onde está o cursor, na caixa onde escreve, e passa-lhe o teclado, para que o possa alterar antes de o enviar. Nunca envia nada nem apaga o que já tinha escrito. Os anexos não são copiados; numa mensagem que os tinha, a linha diz **Usar de novo (sem anexos)**. Num comando, recebe o que escreveu. Só funciona na sessão que está a ver: no menu de um quadrado, a linha fica desativada quando não pode ser usada, por exemplo com as configurações abertas. Uma mensagem só com anexos não tem texto para usar de novo. Se a mensagem não puder ser lida, um aviso breve di-lo.

### Compactação

Uma linha curta entre dois quadrados mostra onde o contexto foi compactado. Deixe o ponteiro sobre ela para ver se a compactação foi automática ou manual, e quando. Enquanto uma compactação está a decorrer, a sua linha fica esbatida. A compactação nunca altera um número.

### Dias

Uma linha pontilhada entre dois quadrados mostra onde começa um novo dia, segundo o relógio deste computador. Deixe o ponteiro sobre ela para ver o dia. Uma sessão que cabe num só dia não tem nenhuma.

## Definições e comandos

Abra **Configurações › Waypoints**: **Ctrl+,** abre as configurações em Linux (no OpenCode Desktop 2.6.1, a roda dentada na barra superior da janela também), e **Waypoints** é uma página da coluna da esquerda. Tem dois interruptores:

- **Mostrar a faixa de mensagens**
- **Mostrar o número em cada mensagem** liga e desliga **↑ #7 · 16:37** por baixo das respostas.

Na paleta de comandos (**Ctrl+K** em Linux):

- **Waypoints: mostrar ou ocultar a faixa**
- **Waypoints: voltar**
- **Waypoints: ir para a faixa** leva o teclado para a faixa.
- **Waypoints: diagnóstico** mostra que partes da aplicação o plugin encontrou. Inclua o texto num relatório de erro.

Nenhum comando tem atalho. Atribua um em **Configurações › Atalhos**.

## O que o Waypoints não faz

- Nunca altera uma sessão. Não envia, não desfaz, não bifurca e não elimina nada.
- Não faz pedidos de rede próprios. Lê as mensagens do servidor OpenCode a que a sessão pertence e mais nada.
- Não mostra a faixa nem números em sessões de subagentes, nem a faixa em sessões com menos de duas mensagens suas.
- Não funciona no terminal.

## Compatibilidade e limites

Verificado em Linux com o OpenCode Desktop 2.6.1 e um perfil descartável, com sessões de exemplo respondidas por um modelo falso: um plugin auxiliar e a interface de inspeção da própria aplicação executaram um conjunto de verificações dentro da aplicação real. Abrangem a faixa ao lado do painel lateral e das configurações, saltar para mensagens carregadas e não carregadas, saltar duas vezes para a mesma mensagem, voltar, o teclado, marcas a partir dos dois menus e depois de um reinício, o filtro **★**, **↑ #7** por baixo das respostas, a compactação, desfazer e voltar a enviar, mensagens em fila de espera, uma mensagem só com um anexo, sessões de subagentes, dois dias numa sessão, mudar de sessão depressa, os dois interruptores, os quatro comandos, todos listados na paleta de comandos e um deles escolhido a partir dela, os temas claro e escuro, o deslocamento fluido em sessões de 230 e 3000 mensagens, instalar o pacote a partir de um registo npm local descartável com a sua janela de consentimento, e carregar uma pasta local indicada no `opencode.json`, adicionada à mão e com o instalador. Pela linha de comandos, também se experimentaram `opencode plugin update` e `opencode plugin remove` com esse registo. Os gestos foram simulados, não a mão de uma pessoa. Para tudo o resto, testes automáticos simulam a aplicação. As verificações dentro da aplicação voltaram a correr com o OpenCode Desktop 2.6.4 e 2.6.6.

Não verificado: o uso diário num perfil real, sessões respondidas por um modelo real, Windows, macOS, vários servidores, idiomas escritos da direita para a esquerda, sessões bifurcadas, a instalação a partir do GitHub, a aplicação a executar uma cópia atualizada, e temas que não sejam o claro e o escuro da própria aplicação. Em Windows e macOS só correm os testes automáticos.

A interface de plugins do OpenCode Desktop ainda é experimental, e o Waypoints lê as mensagens através da API do próprio servidor, que não faz parte dela. Depois de uma atualização do OpenCode, uma parte pode deixar de funcionar: essa parte oculta-se, o resto continua a funcionar e **Waypoints: diagnóstico** indica qual. A interface do plugin está em inglês, espanhol, francês, alemão, italiano, português (Brasil), chinês simplificado, japonês e coreano, e segue o idioma da aplicação.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Atividade do projeto

[Histórico de alterações](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Contribuidores

[![Contribuidores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
