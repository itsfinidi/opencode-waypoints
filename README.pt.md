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
> **O Waypoints 0.10 precisa do OpenCode Desktop 2.6.1 ou posterior, e do OpenCode 2.6.6 ou posterior no terminal.** Se usa o OpenCode Desktop 2.5.1, [mantenha o Waypoints 0.2.1](#desktop-2-5-1).

Um plugin não oficial para o OpenCode Desktop, e também para o OpenCode no terminal: um quadrado numerado por cada mensagem que enviou, para que aquela pergunta de há uma hora fique a um clique. Limita-se a ler a sua sessão; nunca envia, desfaz nem elimina nada. A animação está em inglês. As capturas de ecrã e os nomes citados vêm da interface em português do Brasil, porque o OpenCode não tem português europeu.

<img width="100%" src=".github/assets/waypoints.gif" alt="Salte para a mensagem 4, volte ao ponto onde estava a ler, veja a pré-visualização da mensagem 7 e filtre a faixa para ver apenas as mensagens marcadas.">

<details>
<summary>Ver uma captura de ecrã em português do Brasil</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/br/hero-dark.png">
  <img width="100%" alt="Uma sessão de exemplo no OpenCode Desktop com a faixa de quadrados numerados ao centro do cabeçalho da sessão: ↩ antes dela, os quadrados 5 e 7 marcados a verde e a roxo, um traço curto depois do 5 onde o contexto foi compactado, reticências no lugar do 8 e do 9, depois o 10 e, no fim, o ★. Por baixo de cada resposta, ↑ #4 · 10:42 indica a mensagem a que responde e quando foi enviada" src="docs/screenshots/br/hero-light.png">
</picture>

</details>

<table>
<tr>
<td width="50%">

<img width="400" alt="A faixa depois de um salto, com ↩ antes do primeiro quadrado" src="docs/screenshots/br/jump.png">

**Saltar e voltar**<br>
Clique num quadrado para ir para essa mensagem; o ↩ leva-o de volta.

</td>
<td width="50%">

<img width="400" alt="O cartão de pré-visualização da mensagem 7: o nome da marca, a pergunta e o início da resposta do assistente" src="docs/screenshots/br/preview.png">

**Pré-visualização**<br>
A sua mensagem e o início da resposta, sem sair do sítio onde está.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="O filtro ★ ativo: na faixa ficam só os quadrados marcados 5, 7 e 8" src="docs/screenshots/br/marks.png">

**Marcas e ★**<br>
Cinco cores para marcar uma mensagem e, se quiser, um nome. O ★ mostra só as marcadas.

</td>
<td width="50%">

<img width="400" alt="Por baixo de uma resposta, ↑ #3 · 10:42" src="docs/screenshots/br/time.png">

**Número e hora**<br>
Por baixo de cada resposta: a que mensagem responde e quando a enviou.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="O menu do quadrado 7: Mensagem #7, Marcar, Dar um nome…, Remover marca e Usar de novo" src="docs/screenshots/br/reuse.png">

**Usar de novo**<br>
A sua mensagem de volta na caixa onde escreve. Nada é enviado.

</td>
<td width="50%">

<img width="400" alt="Um traço curto depois do quadrado 2, de uma compactação, e dois pontos depois do 3, onde começa o dia de hoje" src="docs/screenshots/br/days.png">

**Dias e compactações**<br>
Dois pontos para um novo dia, um traço curto para uma compactação.

</td>
</tr>
<tr>
<td colspan="2">

<img width="400" alt="O menu do traço depois do quadrado 5, onde o contexto foi compactado: Lembrar o que está marcado (1)" src="docs/screenshots/br/remember.png">

**Lembrar o que está marcado**<br>
Depois de uma compactação, as suas mensagens marcadas voltam à caixa onde escreve. Nada é enviado.

</td>
</tr>
</table>

## Instalação · v0.10.1

**Já tem o Waypoints?** Se o instalou pelo npm, basta executar `opencode plugin update opencode-waypoints`. Se veio de uma tag do GitHub ou de uma cópia local, remova-o primeiro: o comando que usou com `remove` em vez de `add`, ou o caminho dele em `opencode.json(c)`.

```sh
opencode plugin add opencode-waypoints
```

Ative-o quando o OpenCode Desktop perguntar; o plugin não pede nenhuma permissão adicional. Ou, para fixar esta versão:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.10.1
```

<details>
<summary><strong>Pasta local, ZIP ou à mão</strong></summary>

1. Extraia o [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.10.1.zip) para uma pasta permanente ou clone o repositório. O plugin compilado está incluído; não precisa de instalar nada com npm.

   ```sh
   git clone --branch v0.10.1 https://github.com/itsfinidi/opencode-waypoints.git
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

O OpenCode Desktop 2.6 já não carrega o Waypoints 0.2.1 nem as versões anteriores, e o Waypoints 0.10 não carrega no OpenCode Desktop 2.5.1. Nessa versão, remova qualquer outra entrada do Waypoints, fixe a versão 0.2.1 com **um** destes comandos e não atualize essa entrada:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Atualizar ou desinstalar</strong></summary>

Uma só entrada global adiciona o plugin a todas as janelas. Para desinstalar, substitua `add` por `remove` no comando que usou; numa cópia local, retire o caminho dela de `opencode.json(c)`.

Uma entrada do GitHub mantém-se na sua tag. Para a mudar para uma versão mais recente, retire-a e adicione a nova tag.

Uma entrada npm mantém-se na versão que instalou até a atualizar:

```sh
opencode plugin update opencode-waypoints
```

Se está a passar de uma cópia local, retire primeiro o caminho dela de `opencode.json(c)`. Depois de uma atualização, o OpenCode Desktop pode voltar a perguntar se quer ativar o plugin; a janela indica apenas a interface e o acesso só de leitura que qualquer plugin tem.

</details>

## Utilização

- **Clique** num quadrado para saltar para a mensagem dele.
- **↩** leva-o de volta.
- **Deixe o ponteiro** sobre um quadrado para ver uma pré-visualização.
- **Clique com o botão direito** num quadrado ou numa das suas mensagens para a marcar ou usar de novo. Clique com o botão direito numa resposta para marcar a mensagem a que ela responde.
- **A paleta de comandos** lista os seis comandos do Waypoints.

<details>
<summary><strong>Guia completo: faixa, números, marcas, Usar de novo, lembrar, procurar, compactação, dias</strong></summary>

#### A faixa

Abra uma sessão em que tenha enviado pelo menos duas mensagens. A faixa é uma fila de quadrados ao centro do cabeçalho da sessão, com a mensagem mais antiga primeiro. Quando não cabe aí (um título longo, o painel lateral aberto numa janela pequena, os separadores à esquerda), fica junto dos botões do cabeçalho, com menos quadrados se for preciso. Numa janela estreita é uma coluna na margem direita da janela. O quadrado da mensagem que está a ler fica realçado; os quadrados coloridos são marcas. Uma sessão longa é cortada como os números de página de uma tabela: a faixa mostra a primeira mensagem, a última e as que rodeiam a que está a ler, com **…** no lugar das restantes. Clique num **…** para ver as mensagens que ele esconde; a roda do rato não move a faixa, nem a conversa enquanto o ponteiro está sobre um quadrado. A faixa volta a acompanhar a sua leitura quando desloca a conversa. Os pontos de um **…** ficam com as cores das marcas que esconde. Deixe o ponteiro sobre ele para ver quantas mensagens marcadas e compactações há lá dentro e, numa sessão de vários dias, as datas que abrange.

- **Saltar:** clique num quadrado. A conversa vai para essa mensagem, mesmo quando está muito para trás, numa parte do histórico ainda não carregada. O quadrado pisca enquanto o Waypoints procura a mensagem; se não a conseguir alcançar em poucos segundos, um aviso breve di-lo.
- **Voltar:** depois de um salto, aparece **↩** no início da faixa. Leva-o de volta ao início da mensagem que estava a ler, não ao ponto exato do ecrã. Guarda os últimos 20 saltos de cada sessão até fechar a janela.
- **Pré-visualização:** deixe o ponteiro sobre um quadrado para ver o número, a hora, o início da sua mensagem e o número de anexos. O cartão também mostra o início da resposta se o OpenCode a tiver carregado ou se o Waypoints ainda guardar o excerto em memória. Nas mensagens mais antigas, poderá ter de saltar primeiro para lá. Se a marca tiver um nome, este aparece primeiro.
- **Teclado:** execute **Waypoints: ir para a faixa** na paleta de comandos. Depois use as teclas de seta, **Home** e **End** para passar de um quadrado a outro e **Enter** para saltar. O Waypoints desenha o seu próprio anel à volta do quadrado em que está o teclado.

#### Números e hora

O número é a posição da mensagem entre as suas nessa sessão, a começar em 1. Não muda quando o histórico mais antigo é carregado nem quando o contexto é compactado. Se desfizer mensagens e enviar outra coisa, as mensagens desfeitas são eliminadas e os números delas voltam a ser usados.

Por baixo de cada resposta, **↑ #7 · 16:37** diz a qual das suas mensagens ela responde e a que horas a enviou, segundo o relógio deste computador; noutro dia mostra também a data e, noutro ano, o ano. Clique com o botão direito numa das suas mensagens e o menu dela mostra o seu número, **Mensagem #7**. Uma mensagem só com anexos conta. Uma mensagem ainda em fila de espera não conta: aparece como um quadrado esbatido sem número até ser entregue.

#### Marcas

Clique com o botão direito num quadrado e escolha uma das cinco cores em **Marcar**. Na conversa, clique com o botão direito numa das suas mensagens e escolha uma opção como **Marcar de vermelho**. O quadrado fica com essa cor. Escolha **Remover marca** em qualquer um dos menus para a retirar. Quando uma sessão tem marcas, o **★**, no fim da faixa, mostra apenas as mensagens marcadas; volte a clicar nele para as ver todas. Um leitor de ecrã recebe também a cor: **Mensagem 7, marcada de vermelho**.

Clique com o botão direito numa resposta para marcar a mensagem a que ela responde: é a mesma marca, no mesmo quadrado. As opções aparecem quando o OpenCode já carregou as duas. Para anotar para que serve uma marca, clique com o botão direito no quadrado dela e escolha **Dar um nome…**: até 60 caracteres, como «Decisão: usar a cache». O nome aparece primeiro no cartão de pré-visualização, e um leitor de ecrã recebe-o depois da cor. **Mudar o nome…** altera-o, e guardá-lo vazio retira-o. Uma cor nova mantém o nome; **Remover marca** apaga os dois. Os nomes são guardados com as marcas, neste computador.

As marcas são guardadas por sessão e acompanham a mensagem, não o número dela. O OpenCode Desktop guarda-as neste computador para todas as janelas, e não são copiadas para uma sessão bifurcada. As marcas feitas com o Waypoints 0.2 não passam para as versões seguintes.

#### Usar de novo

O menu de um quadrado e o das suas mensagens na conversa têm também **Usar de novo**. Põe o texto dessa mensagem na caixa onde escreve, onde está o cursor, e leva o teclado para lá, para que o possa alterar antes de o enviar. Se o que já tinha escrito não terminar num espaço ou numa mudança de linha, o texto entra numa linha nova. O Waypoints nunca envia nada e nunca substitui nem apaga o que já tinha escrito. Os anexos não são copiados; numa mensagem que os tinha, a opção diz **Usar de novo (sem anexos)**. Num comando, recebe o que escreveu. Se a mensagem não puder ser lida, um aviso breve di-lo.

Só funciona na sessão que está a ver: no menu de um quadrado, a opção fica desativada quando não pode ser usada. Uma mensagem só com anexos não tem texto para usar de novo: o menu dela na conversa não tem essa opção e, no menu do seu quadrado, a opção fica desativada. Com as Configurações abertas, a faixa do cabeçalho não é mostrada; onde a faixa está na margem da janela, a opção no menu de um quadrado não faz nada até fechar as Configurações.

#### Lembrar o que está marcado

Depois de uma compactação o agente fica com um resumo, e o que decidiu pode não estar lá. Clique com o botão direito no traço curto onde o contexto foi compactado e escolha **Lembrar o que está marcado (2)**: as mensagens que marcou antes dele vão para a caixa onde escreve, a seguir a uma linha que diz “Leve em conta estas minhas mensagens anteriores:”, cada uma com o seu número, o nome da marca, se o tiver, e o seu texto. O número entre parênteses diz quantas são. Pode alterar o texto antes de o enviar: o Waypoints nunca envia nada e nunca substitui nem apaga o que tinha escrito. A opção só existe quando há algo marcado antes desse traço. **Waypoints: lembrar o que está marcado**, na paleta de comandos, usa todas as mensagens marcadas da sessão.

Os anexos não são copiados, e uma mensagem só com anexos entra pelo nome da sua marca. Entram no máximo as últimas 20 mensagens marcadas, e até 2000 caracteres de cada uma; se algo ficar de fora, um aviso breve di-lo. Se uma das mensagens não puder ser lida, não entra nenhuma.

#### Procurar uma mensagem

Execute **Waypoints: buscar uma mensagem…** na paleta de comandos e escreva uma palavra ou um número: a lista deixa só as mensagens que o contêm. Escolha uma para saltar para ela. O Waypoints procura no nome da marca e nos primeiros 280 caracteres de cada mensagem, não nas respostas.

#### Compactação

Uma linha curta entre dois quadrados mostra onde o contexto foi compactado. Deixe o ponteiro sobre ela para ver se a compactação foi automática ou manual, e quando. Enquanto uma compactação está a decorrer, a sua linha fica esbatida. A compactação nunca altera um número.

#### Dias

Dois pontos entre dois quadrados (uma linha pontilhada numa janela estreita) mostram onde começa um novo dia, segundo o relógio deste computador. Deixe o ponteiro sobre eles para ver o dia. Uma sessão que cabe num só dia não tem nenhuma.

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
- **Waypoints: buscar uma mensagem…** abre uma lista das suas mensagens para procurar e saltar.
- **Waypoints: lembrar o que está marcado** põe as suas mensagens marcadas na caixa onde escreve.
- **Waypoints: diagnóstico** mostra que partes da aplicação o plugin encontrou. Inclua o texto num relatório de erro.

Nenhum comando tem atalho. Atribua um em **Configurações › Atalhos**.

</details>

<details>
<summary><strong>O que o Waypoints não faz</strong></summary>

- Nunca altera uma sessão. Não envia, não desfaz, não bifurca e não elimina nada. **Usar de novo** e **Waypoints: lembrar o que está marcado** só põem texto na caixa onde escreve; enviá-lo fica a seu cargo.
- Não faz pedidos de rede próprios. Lê as mensagens do servidor OpenCode a que a sessão pertence e mais nada.
- Não mostra a faixa nem números em sessões de subagentes, nem a faixa em sessões com menos de duas mensagens suas.
- No terminal não tem pré-visualização, nem nomes nas marcas, nem **Usar de novo**, nem forma de lembrar o que está marcado, nem número ou hora por baixo das respostas.

</details>

<details>
<summary><strong>Compatibilidade, limites e o que foi verificado</strong></summary>

Verificado em Linux com um perfil descartável e sessões de exemplo respondidas por um modelo falso: um plugin auxiliar e a interface de inspeção da própria aplicação executaram um conjunto de verificações dentro da aplicação real, primeiro com o OpenCode Desktop 2.6.1 e depois novamente com o 2.6.4, o 2.6.6, o 2.6.7 e o 2.7.0; as verificações desta versão correram com o 2.7.0, e as do lugar da faixa também com o 2.6.1 e o 2.6.7. Abrangem a faixa no cabeçalho da sessão (com um título longo, com o painel lateral aberto, com os separadores à esquerda, com um rascunho longo, enquanto o agente pergunta algo e numa janela que fica estreita e volta a ficar larga), as Configurações sem nada por cima, saltar para mensagens carregadas e não carregadas, saltar duas vezes para a mesma mensagem, voltar, o teclado, marcas a partir dos dois menus e depois de um reinício, marcar a partir de uma resposta, o nome de uma marca (escrito, colado, alterado, retirado e depois de um reinício), o filtro **★**, **↑ #7** por baixo das respostas com a hora da mensagem a que respondem (hoje e, noutro dia, a data, em inglês e em espanhol), **Usar de novo** a partir dos dois menus (o que já estava escrito fica, o texto entra numa linha própria, nada é enviado, e a opção de uma mensagem com um anexo), **Usar de novo** com as Configurações abertas, lembrar o que está marcado a partir do traço da compactação e da paleta de comandos (o que tinha escrito fica e nada é enviado), procurar uma mensagem numa sessão de 230, a compactação, desfazer e voltar a enviar, mensagens em fila de espera, uma mensagem só com um anexo, sessões de subagentes, dois dias numa sessão, mudar de sessão depressa, os dois interruptores, os seis comandos, todos listados na paleta de comandos e um deles escolhido a partir dela, os temas claro e escuro, o deslocamento fluido em sessões de 230 e 3000 mensagens, instalar o pacote a partir de um registo npm local descartável com a sua janela de consentimento, e carregar uma pasta local indicada no `opencode.json`, adicionada à mão e com o instalador. Pela linha de comandos, também se experimentaram `opencode plugin update` e `opencode plugin remove` com esse registo. A versão 0.6.0 foi também instalada a partir do npm e da sua tag do GitHub num perfil descartável, verificando a janela de consentimento e a faixa. Os gestos foram simulados, não a mão de uma pessoa. Para tudo o resto, testes automáticos simulam a aplicação.

Não verificado: o uso diário num perfil real, sessões respondidas por um modelo real, Windows, macOS, vários servidores, idiomas escritos da direita para a esquerda, um leitor de ecrã, sessões bifurcadas, a aplicação a executar uma cópia atualizada, e temas que não sejam o claro e o escuro da própria aplicação. Em Windows e macOS só correm os testes automáticos.

A interface de plugins do OpenCode Desktop ainda é experimental, e o Waypoints lê as mensagens através da API do próprio servidor, que não faz parte dela. Depois de uma atualização do OpenCode, uma parte pode deixar de funcionar: essa parte oculta-se, o resto continua a funcionar e **Waypoints: diagnóstico** indica qual. A interface do plugin está em inglês, espanhol, francês, alemão, italiano, português (Brasil), chinês simplificado, japonês e coreano, e segue o idioma da aplicação. Os guias que não estão em inglês, como este, foram traduzidos sem revisão de um falante nativo; as correções são bem-vindas.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## No terminal

No terminal do OpenCode (OpenCode 2.6.6 ou posterior), o Waypoints mostra os mesmos números numa grelha na barra lateral. A instalação acima também serve para o terminal.

<img width="100%" alt="Uma sessão de exemplo no terminal do OpenCode, com os textos do Waypoints em português do Brasil. Na barra lateral à direita, por baixo de Context, a grelha do Waypoints: de 1 a 3 por baixo de «ontem» e de 4 a 10 por baixo de «hoje», com o 5 em fundo verde, o 7 em fundo roxo e uma barra fina depois do 5, onde o contexto foi compactado" src="docs/screenshots/br/terminal.png">

- **Clique** num número, ou escreva `/wp 7`, para saltar para a mensagem 7.
- **Clique com o botão direito** num número, ou escreva `/wp-mark 7`, para o marcar.
- **★** mostra apenas os números marcados; **↩** leva-o de volta.

<details>
<summary><strong>O terminal: instalação, utilização e limites</strong></summary>

#### Instalação

Qualquer uma das formas acima põe o Waypoints no `opencode.json`, e é daí que o carregam o OpenCode Desktop e todos os terminais ligados a esse servidor OpenCode. Para o ter só no terminal, ponha antes o caminho de uma cópia local (ver **Pasta local, ZIP ou à mão**) em `plugins` no `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### Utilização

A grelha fica na barra lateral, por baixo de **Context**, com a mensagem mais antiga primeiro e os mesmos números que o OpenCode Desktop mostra. O cabeçalho diz **Waypoints · 230** assim que a lista completa das mensagens da sessão é conhecida. Um número marcado fica com a cor da sua marca como fundo. Numa sessão de vários dias, o nome de cada dia fica por cima dos seus números. Uma barra fina entre dois números mostra onde o contexto foi compactado: deixe o ponteiro sobre ela para ver se a compactação foi automática ou manual, e quando. Uma mensagem só com anexos fica a cinzento; uma que espera na fila é um ponto cinzento, sem número. Quando os números não cabem todos, a grelha mostra-os por páginas, sempre com a primeira e a última mensagem: clique em **‹** para as mensagens anteriores e em **›** para as seguintes. Deixe o ponteiro sobre uma seta para ver quais mostra. As sessões de subagentes não têm grelha.

- **Saltar:** clique num número ou escreva `/wp 7` na caixa onde escreve. Também pode escrever palavras, como `/wp cache`: o Waypoints vai para a mensagem que as tem no início, ou mostra uma lista se forem várias.
- **Marcar:** clique com o botão direito num número ou escreva `/wp-mark 7`. Uma caixa de diálogo mostra a hora e o início da mensagem, as cinco cores e **Remover marca**.
- **★** no cabeçalho mostra apenas os números marcados; volte a clicar para os ver todos.
- **↩** no cabeçalho volta ao número para onde saltou antes, ou ao fim da conversa depois do primeiro salto.
- **Ctrl+P** lista os comandos do terminal: **Waypoints: ir para a mensagem…** e **Waypoints: marcar uma mensagem…** pedem o número, e o primeiro também aceita palavras; **Waypoints: voltar**, **Waypoints: mostrar ou ocultar a grade** e **Waypoints: diagnóstico** não pedem nada.

Os textos seguem o idioma definido pelo seu sistema (`LC_ALL`, `LC_MESSAGES` ou `LANG`); como não há português europeu, aparecem em português do Brasil. As palavras do próprio terminal, como **Jump to message**, estão em inglês.

#### Limites

- Com 120 colunas ou menos, o terminal esconde a barra lateral, e com ela a grelha. Prima **Ctrl+X** e depois **B** para a mostrar. O terminal guarda esta escolha no seu `cli.json` e mantém-na em todas as sessões, mesmo numa janela mais larga: prima as mesmas teclas para a mudar. `/wp 7` e `/wp-mark 7` funcionam com a barra lateral escondida.
- Não é possível ir para uma mensagem que só tem anexos: um clique no seu número abre antes o **Jump to message** do terminal, com um aviso breve. O Waypoints faz o mesmo sempre que não tem a certeza de chegar à mensagem certa.
- **↩** só conhece os saltos feitos com o Waypoints, não os deslocamentos feitos à mão.
- As marcas feitas no terminal ficam guardadas no computador onde ele corre, à parte das do OpenCode Desktop: um número marcado num não aparece marcado no outro.
- Não há pré-visualização, nem nomes nas marcas, nem **Usar de novo**, nem forma de lembrar o que está marcado, nem número ou hora por baixo das respostas, nem destaque da mensagem que está a ler.
- Precisa do OpenCode 2.6.6 ou posterior no terminal.
- Com o Waypoints no `opencode.json`, o terminal também o carrega, mesmo quando uma atualização traz a parte do terminal, e não pergunta antes: o terminal não tem janela de consentimento para plugins. **Waypoints: mostrar ou ocultar a grade** esconde a grelha.

Verificado no terminal do OpenCode 2.7.0 em Linux, executado sem ecrã num perfil descartável, com sessões de exemplo respondidas por um modelo falso: a grelha em sessões de 2, 30 e 230 mensagens, cliques e `/wp` perto do início, a meio e no fim, o primeiro salto num terminal acabado de abrir, numa sessão com respostas em markdown e um resumo de compactação, a paleta de comandos aberta logo após um salto (continua aberta), um salto escolhido na paleta de comandos, uma mensagem só com um anexo, marcas feitas com o botão direito e com `/wp-mark` que se mantêm após um reinício, **★**, **↩**, a barra de compactação e o seu texto, os nomes dos dias, as setas e o seu texto, um terminal estreito e outro baixo, uma sessão de subagente, mensagens na fila, o Waypoints no `opencode.json`, no `cli.json` e instalado a partir de um registo npm local e descartável, uma cópia local (ZIP ou repositório clonado) em qualquer um dos dois ficheiros, os textos em espanhol, `/wp` com palavras (uma mensagem, várias, nenhuma), e que nenhuma sessão muda. A versão 0.6.0 foi também instalada a partir do npm e da sua tag do GitHub, verificando a grelha, saltos com um clique e **Waypoints: diagnóstico**, além de `opencode plugin remove` no caso do npm. Os cliques e as teclas foram simulados. Não verificado: Windows, macOS, um modelo real, um servidor noutro computador e temas que não sejam o predefinido.

</details>

## Projeto

[Histórico de alterações](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Contribuir](CONTRIBUTING.md) · [Segurança](SECURITY.md) · [Licença MIT](LICENSE)

[![Contribuidores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Atividade</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>
