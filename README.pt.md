<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Um quadrado numerado para cada mensagem que enviou. Clique num deles para voltar a essa mensagem.</strong></p>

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
> **O Waypoints 0.5 precisa do OpenCode Desktop 2.6.1 ou posterior.** Se usa o OpenCode Desktop 2.5.1, [mantenha o Waypoints 0.2.1](#desktop-2-5-1).

Um plugin não oficial para o OpenCode Desktop: um quadrado numerado por cada mensagem que enviou, para que aquela pergunta de há uma hora fique à distância de um clique. Limita-se a ler a sua sessão; nunca envia, desfaz nem elimina nada. O OpenCode não tem interface em português europeu, por isso as imagens e os nomes citados neste guia são os da interface em português do Brasil.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/br/hero-dark.png">
  <img width="100%" alt="Uma sessão de exemplo no OpenCode Desktop com a faixa de quadrados numerados na margem direita da janela: ↩ em cima, os quadrados 5 e 7 marcados a verde e a roxo, uma linha depois do 5 onde o contexto foi compactado, reticências no lugar do 8 e do 9, e depois o 10 e o ★. Por baixo de cada resposta, ↑ #4 · 10:42 indica a mensagem a que responde e quando foi enviada" src="docs/screenshots/br/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="A faixa depois de um salto, com o quadrado ↩ no topo" src="docs/screenshots/br/jump.png">

**Saltar e voltar**<br>
Clique num quadrado para ir para essa mensagem; o ↩ leva-o de volta.

</td>
<td width="50%">

<img width="400" alt="O cartão de pré-visualização da mensagem 7: a pergunta e o início da resposta do assistente" src="docs/screenshots/br/preview.png">

**Pré-visualização**<br>
A sua mensagem e o início da resposta, sem sair do sítio onde está.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="O filtro ★ ativo: na faixa ficam só os quadrados marcados 5, 7 e 8" src="docs/screenshots/br/marks.png">

**Marcas e ★**<br>
Cinco cores para marcar uma mensagem. O ★ mostra só as marcadas.

</td>
<td width="50%">

<img width="400" alt="Por baixo de duas respostas, ↑ #2 · 10:42 e ↑ #3 · 10:42" src="docs/screenshots/br/time.png">

**Número e hora**<br>
Por baixo de cada resposta: a que mensagem responde e quando a enviou.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="O menu do quadrado 7: Mensagem #7, Marcar, Remover marca e Usar de novo" src="docs/screenshots/br/reuse.png">

**Usar de novo**<br>
A sua mensagem de volta na caixa onde escreve. Nada é enviado.

</td>
<td width="50%">

<img width="400" alt="Uma linha contínua depois do quadrado 2, de uma compactação, e uma linha pontilhada depois do 3, onde começa o dia de hoje" src="docs/screenshots/br/days.png">

**Dias e compactações**<br>
Uma linha pontilhada para um novo dia, uma contínua para uma compactação.

</td>
</tr>
</table>

## Instalação · v0.5.0

**Já tem o Waypoints?** Remova-o primeiro: `opencode plugin remove opencode-waypoints` se o instalou pelo npm, ou o caminho dele em `opencode.json(c)` se usa uma cópia local. Depois:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.5.0
```

Ative-o quando o OpenCode Desktop perguntar; não pede nenhuma permissão especial. **npm:** brevemente (o npm ainda tem a 0.4.0).

<details>
<summary><strong>Pasta local, ZIP ou à mão</strong></summary>

1. Extraia o [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.5.0.zip) para uma pasta permanente ou clone o repositório. O plugin compilado está incluído; não precisa de instalar nada com npm.

   ```sh
   git clone --branch v0.5.0 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. Nessa pasta, execute o instalador (Node.js 24 ou mais recente). Reveja a pré-visualização e confirme.

   ```sh
   node scripts/install.mjs
   ```

   Mantém os seus outros plugins e comentários, nunca adiciona uma segunda cópia, substitui outra entrada do Waypoints e guarda uma cópia `.waypoints-backup-<date>` junto do ficheiro que altera.

   **À mão, ou sem Node.js:** adicione o caminho absoluto da pasta que contém `package.json` a `plugins` em `~/.config/opencode/opencode.json` ou `~/.config/opencode/opencode.jsonc` (`~` representa a sua pasta pessoal). Mantenha as entradas existentes. Substitua o caminho de exemplo pelo seu.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Reinicie o OpenCode Desktop se a faixa não aparecer e ative o plugin quando lhe for perguntado. Uma segunda pasta com os mesmos ficheiros foi carregada sem voltar a perguntar; se os ficheiros mudarem, o OpenCode Desktop pode voltar a perguntar. Para atualizar, substitua o caminho antigo em vez de carregar duas cópias. O ID do plugin é `opencode-waypoints`.

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

O OpenCode Desktop 2.6 já não carrega o Waypoints 0.2.1 nem as versões anteriores, e o Waypoints 0.5 não carrega no OpenCode Desktop 2.5.1. Aí, remova qualquer outra entrada do Waypoints, fixe a versão 0.2.1 com **um** destes comandos e não atualize essa entrada:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Atualizar ou desinstalar</strong></summary>

Uma entrada global adiciona o plugin a todas as janelas. Para desinstalar, substitua `add` por `remove` no comando que usou; numa cópia local, retire o caminho dela de `opencode.json(c)`.

Uma entrada do GitHub fica presa à sua etiqueta. Para a passar para uma versão mais recente, retire-a e adicione a nova etiqueta.

Uma entrada npm mantém-se na versão que instalou até a atualizar. A versão 0.5.0 ainda não está no npm: por agora, este comando mantém a 0.4.0, e passa a entrada para a 0.5.0 quando esta for lá publicada.

```sh
opencode plugin update opencode-waypoints
```

Para ter já a 0.5.0, retire a entrada npm e adicione a do GitHub:

```sh
opencode plugin remove opencode-waypoints
opencode plugin add github:itsfinidi/opencode-waypoints#v0.5.0
```

Se está a passar de uma cópia local, retire primeiro o caminho dela de `opencode.json(c)`. Depois de uma atualização, o OpenCode Desktop pode voltar a perguntar se quer ativar o plugin; a janela indica apenas a interface e o acesso só de leitura que qualquer plugin tem.

</details>

## Utilização

- **Clique** num quadrado para saltar para a mensagem dele.
- **↩** leva-o de volta.
- **Deixe o ponteiro** sobre um quadrado para ver uma pré-visualização.
- **Clique com o botão direito** num quadrado ou numa das suas mensagens para a marcar ou usar de novo.
- **A paleta de comandos** lista os quatro comandos do Waypoints.

<details>
<summary><strong>Guia completo: faixa, números, marcas, Usar de novo, compactação, dias</strong></summary>

#### A faixa

Abra uma sessão em que tenha enviado pelo menos duas mensagens. A faixa é uma coluna estreita na margem direita da janela, com a mensagem mais antiga em cima. Tem uma coluna própria, por isso nunca tapa a conversa, o painel lateral nem as Configurações. O quadrado da mensagem que está a ler fica realçado; os quadrados coloridos são marcas. Uma sessão longa é cortada como os números de página de uma tabela: a faixa mostra a primeira mensagem, a última e as que rodeiam a que está a ler, com **…** no lugar das restantes. Clique num **…** para ver as mensagens que ele esconde; a roda do rato não move a faixa. A faixa volta a acompanhar a sua leitura quando desloca a conversa. Um **…** mostra o que esconde: os seus pontos ficam com as cores das marcas, uma linha contínua indica uma compactação e uma pontilhada uma mudança de dia. Deixe o ponteiro sobre ele para ver quantas mensagens marcadas e compactações há lá dentro e, numa sessão de vários dias, as datas que abrange.

- **Saltar:** clique num quadrado. A conversa vai para essa mensagem, mesmo quando está muito para trás, numa parte do histórico ainda não carregada. O quadrado pisca enquanto o Waypoints procura a mensagem; se não a conseguir alcançar em poucos segundos, um aviso breve di-lo.
- **Voltar:** depois de um salto, aparece um quadrado **↩** no topo da faixa. Leva-o de volta ao início da mensagem que estava a ler, não ao ponto exato do ecrã. Guarda os últimos 20 saltos de cada sessão até fechar a janela.
- **Pré-visualização:** deixe o ponteiro sobre um quadrado para ver o número, a hora, o início da sua mensagem e o número de anexos. O cartão também mostra o início da resposta se o OpenCode a tiver carregado ou se o Waypoints ainda guardar o excerto em memória. Nas mensagens mais antigas, poderá ter de saltar primeiro para lá.
- **Teclado:** execute **Waypoints: ir para a faixa** na paleta de comandos. Depois use as teclas de seta, **Home** e **End** para passar de um quadrado a outro e **Enter** para saltar. O Waypoints desenha o seu próprio anel à volta do quadrado em que está o teclado.

#### Números e hora

O número é a posição da mensagem entre as suas nessa sessão, a começar em 1. Não muda quando o histórico mais antigo é carregado nem quando o contexto é compactado. Se desfizer mensagens e enviar outra coisa, as mensagens desfeitas são eliminadas e os números delas voltam a ser usados.

Por baixo de cada resposta, **↑ #7 · 16:37** diz a qual das suas mensagens ela responde e a que horas a enviou, segundo o relógio deste computador; noutro dia mostra também a data e, noutro ano, o ano. Clique com o botão direito numa das suas mensagens e o menu dela mostra o seu número, **Mensagem #7**. Uma mensagem só com anexos conta. Uma mensagem ainda em fila de espera não conta: aparece como um quadrado esbatido sem número até ser entregue.

#### Marcas

Clique com o botão direito num quadrado e escolha uma das cinco cores em **Marcar**. Na conversa, clique com o botão direito numa das suas mensagens e escolha uma linha como **Marcar de vermelho**. O quadrado fica com essa cor. Escolha **Remover marca** em qualquer um dos menus para a retirar. Quando uma sessão tem marcas, um quadrado **★** no fundo da faixa mostra apenas as mensagens marcadas; volte a clicar nele para as ver todas.

As marcas são guardadas por sessão e acompanham a mensagem, não o número dela. O OpenCode Desktop guarda-as neste computador para todas as suas janelas, e não são copiadas para uma sessão bifurcada. As marcas feitas com o Waypoints 0.2 não passam para as versões seguintes.

#### Usar de novo

O menu de um quadrado e o das suas mensagens na conversa têm também **Usar de novo**. Põe o texto dessa mensagem na caixa onde escreve, onde está o cursor, e passa-lhe o teclado, para que o possa alterar antes de o enviar. Se o que já tinha escrito não terminar num espaço ou numa mudança de linha, o texto entra numa linha nova. O Waypoints nunca envia nada e nunca substitui nem apaga o que já tinha escrito. Os anexos não são copiados; numa mensagem que os tinha, a linha diz **Usar de novo (sem anexos)**. Num comando, recebe o que escreveu. Se a mensagem não puder ser lida, um aviso breve di-lo.

Só funciona na sessão que está a ver: no menu de um quadrado, a linha fica desativada quando não pode ser usada. Uma mensagem só com anexos não tem texto para usar de novo: o menu dela na conversa não tem essa linha e, no menu do seu quadrado, a linha fica desativada. Com as Configurações abertas, a linha no menu de um quadrado não faz nada; feche-as primeiro.

#### Compactação

Uma linha curta entre dois quadrados mostra onde o contexto foi compactado. Deixe o ponteiro sobre ela para ver se a compactação foi automática ou manual, e quando. Enquanto uma compactação está a decorrer, a sua linha fica esbatida. A compactação nunca altera um número.

#### Dias

Uma linha pontilhada entre dois quadrados mostra onde começa um novo dia, segundo o relógio deste computador. Deixe o ponteiro sobre ela para ver o dia. Uma sessão que cabe num só dia não tem nenhuma.

</details>

<details>
<summary><strong>Configurações e comandos</strong></summary>

Abra **Configurações › Waypoints**: **Ctrl+,** abre as Configurações em Linux (no OpenCode Desktop 2.6.1, a roda dentada na barra superior da janela também), e **Waypoints** é uma página da coluna da esquerda. Tem dois interruptores:

- **Mostrar a faixa de mensagens**
- **Mostrar o número em cada mensagem** liga e desliga **↑ #7 · 16:37** por baixo das respostas.

Na paleta de comandos (**Ctrl+K** em Linux):

- **Waypoints: mostrar ou ocultar a faixa**
- **Waypoints: voltar**
- **Waypoints: ir para a faixa** leva o teclado para a faixa.
- **Waypoints: diagnóstico** mostra que partes da aplicação o plugin encontrou. Inclua o texto num relatório de erro.

Nenhum comando tem atalho. Atribua um em **Configurações › Atalhos**.

</details>

<details>
<summary><strong>O que o Waypoints não faz</strong></summary>

- Nunca altera uma sessão. Não envia, não desfaz, não bifurca e não elimina nada. **Usar de novo** só põe texto na caixa onde escreve; enviá-lo fica a seu cargo.
- Não faz pedidos de rede próprios. Lê as mensagens do servidor OpenCode a que a sessão pertence e mais nada.
- Não mostra a faixa nem números em sessões de subagentes, nem a faixa em sessões com menos de duas mensagens suas.
- Não funciona no terminal.

</details>

<details>
<summary><strong>Compatibilidade, limites e o que foi verificado</strong></summary>

Verificado em Linux com um perfil descartável e sessões de exemplo respondidas por um modelo falso: um plugin auxiliar e a interface de inspeção da própria aplicação executaram um conjunto de verificações dentro da aplicação real, primeiro com o OpenCode Desktop 2.6.1 e depois novamente com o 2.6.4 e o 2.6.6; as verificações desta versão correram com o 2.6.6. Abrangem a faixa ao lado do painel lateral e das Configurações, saltar para mensagens carregadas e não carregadas, saltar duas vezes para a mesma mensagem, voltar, o teclado, marcas a partir dos dois menus e depois de um reinício, o filtro **★**, **↑ #7** por baixo das respostas com a hora da mensagem a que respondem (hoje e, noutro dia, a data, em inglês e em espanhol), **Usar de novo** a partir dos dois menus (o que já estava escrito fica, o texto entra numa linha própria, nada é enviado, e a linha de uma mensagem com um anexo), **Usar de novo** com as Configurações abertas, a compactação, desfazer e voltar a enviar, mensagens em fila de espera, uma mensagem só com um anexo, sessões de subagentes, dois dias numa sessão, mudar de sessão depressa, os dois interruptores, os quatro comandos, todos listados na paleta de comandos e um deles escolhido a partir dela, os temas claro e escuro, o deslocamento fluido em sessões de 230 e 3000 mensagens, instalar o pacote a partir de um registo npm local descartável com a sua janela de consentimento, e carregar uma pasta local indicada no `opencode.json`, adicionada à mão e com o instalador. Pela linha de comandos, também se experimentaram `opencode plugin update` e `opencode plugin remove` com esse registo. Os gestos foram simulados, não a mão de uma pessoa. Para tudo o resto, testes automáticos simulam a aplicação.

Não verificado: o uso diário num perfil real, sessões respondidas por um modelo real, Windows, macOS, vários servidores, idiomas escritos da direita para a esquerda, sessões bifurcadas, a instalação a partir do GitHub, a aplicação a executar uma cópia atualizada, e temas que não sejam o claro e o escuro da própria aplicação. Em Windows e macOS só correm os testes automáticos.

A interface de plugins do OpenCode Desktop ainda é experimental, e o Waypoints lê as mensagens através da API do próprio servidor, que não faz parte dela. Depois de uma atualização do OpenCode, uma parte pode deixar de funcionar: essa parte oculta-se, o resto continua a funcionar e **Waypoints: diagnóstico** indica qual. A interface do plugin está em inglês, espanhol, francês, alemão, italiano, português (Brasil), chinês simplificado, japonês e coreano, e segue o idioma da aplicação; como o OpenCode não tem português europeu, este guia cita a interface em português do Brasil. Os guias que não estão em inglês, como este, foram traduzidos sem revisão de um falante nativo; as correções são bem-vindas.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## Projeto

[Histórico de alterações](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Contribuir](CONTRIBUTING.md) · [Segurança](SECURITY.md) · [Licença MIT](LICENSE)

[![Contribuidores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Atividade</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>
