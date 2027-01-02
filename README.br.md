<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Um quadrado numerado para cada mensagem que você enviou. Clique em um para voltar a ela.</strong></p>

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
> **O Waypoints 0.10 precisa do OpenCode Desktop 2.6.1 ou posterior, e do OpenCode 2.6.6 ou posterior no terminal.** Com o OpenCode Desktop 2.5.1, [fique no Waypoints 0.2.1](#desktop-2-5-1).

Um plugin não oficial para o OpenCode Desktop, e também para o OpenCode no terminal: um quadrado numerado para cada mensagem que você enviou, para que aquela pergunta de uma hora atrás fique a um clique. Ele só lê a sua sessão; nunca envia, desfaz nem exclui nada.

<img width="100%" src=".github/assets/waypoints.gif" alt="Vá até a mensagem 4, volte ao ponto em que estava lendo, veja a prévia da mensagem 7 e filtre a lista para ver apenas as mensagens marcadas.">

<details>
<summary>Ver uma captura de tela em português</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/br/hero-dark.png">
  <img width="100%" alt="Uma sessão de exemplo no OpenCode Desktop com a faixa de quadrados numerados no centro do cabeçalho da sessão: ↩ antes dela, os quadrados 5 e 7 marcados de verde e de roxo, um traço curto depois do 5 onde o contexto foi compactado, reticências no lugar do 8 e do 9, depois o 10 e, no fim, o ★. Embaixo de cada resposta, ↑ #4 · 10:42 indica a mensagem que ela responde e quando você a enviou" src="docs/screenshots/br/hero-light.png">
</picture>

</details>

<table>
<tr>
<td width="50%">

<img width="400" alt="A faixa depois de um salto, com ↩ antes do primeiro quadrado" src="docs/screenshots/br/jump.png">

**Saltar e voltar**<br>
Clique em um quadrado para ir até a mensagem; o ↩ traz você de volta.

</td>
<td width="50%">

<img width="400" alt="O cartão de prévia da mensagem 7: o nome da marca, a pergunta e o início da resposta do assistente" src="docs/screenshots/br/preview.png">

**Prévia**<br>
Sua mensagem e o início da resposta, sem sair de onde você está.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="O filtro ★ ativado: só os quadrados marcados 5, 7 e 8 ficam na faixa" src="docs/screenshots/br/marks.png">

**Marcas e ★**<br>
Cinco cores para marcar uma mensagem e, se quiser, um nome. O ★ mostra só as marcadas.

</td>
<td width="50%">

<img width="400" alt="Embaixo de uma resposta, ↑ #3 · 10:42" src="docs/screenshots/br/time.png">

**Número e hora**<br>
Embaixo de cada resposta: qual mensagem ela responde e quando você a enviou.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="O menu do quadrado 7: Mensagem #7, Marcar, Dar um nome…, Remover marca e Usar de novo" src="docs/screenshots/br/reuse.png">

**Usar de novo**<br>
Sua mensagem de volta na caixa onde você digita. Nada é enviado.

</td>
<td width="50%">

<img width="400" alt="Um traço curto depois do quadrado 2, que marca uma compactação, e dois pontos depois do 3, onde começa hoje" src="docs/screenshots/br/days.png">

**Dias e compactações**<br>
Dois pontos para um novo dia, um traço curto para uma compactação.

</td>
</tr>
<tr>
<td colspan="2">

<img width="400" alt="O menu do traço depois do quadrado 5, onde o contexto foi compactado: Lembrar o que está marcado (1)" src="docs/screenshots/br/remember.png">

**Lembrar o que está marcado**<br>
Depois de uma compactação, suas mensagens marcadas voltam para a caixa onde você digita. Nada é enviado.

</td>
</tr>
</table>

## Instalação · v0.10.1

**Já tem o Waypoints?** Se veio do npm, basta rodar `opencode plugin update opencode-waypoints`. Se veio de uma tag do GitHub ou de uma cópia local, remova-o primeiro: o comando que você usou com `remove` no lugar de `add`, ou o caminho dele em `opencode.json(c)`.

```sh
opencode plugin add opencode-waypoints
```

Ative-o quando o OpenCode Desktop perguntar; o plugin não pede nenhuma permissão extra. Ou, para fixar esta versão:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.10.1
```

<details>
<summary><strong>Pasta local, ZIP ou à mão</strong></summary>

1. Extraia o [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.10.1.zip) em uma pasta permanente ou clone o repositório. O plugin compilado está incluído; não é preciso instalar nada com npm.

   ```sh
   git clone --branch v0.10.1 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. Nessa pasta, execute o instalador (Node.js 24 ou mais recente). Revise a prévia e confirme.

   ```sh
   node scripts/install.mjs
   ```

   Ele mantém seus outros plugins e comentários, nunca adiciona uma segunda cópia, substitui outra entrada do Waypoints e salva uma cópia `.waypoints-backup-<date>` ao lado do arquivo que altera.

   **À mão, ou sem Node.js:** adicione o caminho absoluto da pasta que contém `package.json` a `plugins` em `~/.config/opencode/opencode.json` ou `~/.config/opencode/opencode.jsonc` (`~` representa a sua pasta pessoal). Mantenha as entradas existentes. Troque o caminho de exemplo pelo seu.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Reinicie o OpenCode Desktop se a faixa não aparecer e ative o plugin quando o app perguntar. Uma segunda pasta com os mesmos arquivos foi carregada sem uma nova pergunta; se os arquivos mudarem, o OpenCode Desktop pode perguntar de novo. Para atualizar, substitua o caminho antigo em vez de carregar duas cópias. O ID do plugin é `opencode-waypoints`.

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

O OpenCode Desktop 2.6 não carrega mais o Waypoints 0.2.1 nem as versões anteriores, e o Waypoints 0.10 não carrega no OpenCode Desktop 2.5.1. Nele, remova qualquer outra entrada do Waypoints, fixe a versão 0.2.1 com **um** destes comandos e não atualize essa entrada:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Atualizar ou desinstalar</strong></summary>

Uma única entrada global adiciona o plugin a todas as janelas. Para desinstalar, troque `add` por `remove` no comando que você usou; em uma cópia local, remova o caminho dela de `opencode.json(c)`.

Uma entrada do GitHub fica fixada na tag dela. Para mudar para uma versão mais nova, remova-a e adicione a nova tag.

Uma entrada do npm continua na versão que instalou até você atualizá-la:

```sh
opencode plugin update opencode-waypoints
```

Se antes você usava uma cópia local, remova primeiro o caminho dela de `opencode.json(c)`. Depois de uma atualização, o OpenCode Desktop pode perguntar de novo se você quer ativar o plugin; a janela lista só a interface e o acesso somente leitura que qualquer plugin tem.

</details>

## Uso

- **Clique** em um quadrado para saltar até a mensagem dele.
- **↩** leva você de volta.
- **Deixe o ponteiro** sobre um quadrado para ver uma prévia.
- **Clique com o botão direito** em um quadrado ou em uma das suas mensagens para marcar a mensagem ou usá-la de novo. Clique com o botão direito em uma resposta para marcar a mensagem que ela responde.
- **A paleta de comandos** lista os seis comandos do Waypoints.

<details>
<summary><strong>Guia completo: faixa, números, marcas, Usar de novo, lembrar, buscar, compactação, dias</strong></summary>

#### A faixa

Abra uma sessão em que você enviou pelo menos duas mensagens. A faixa é uma fileira de quadrados no centro do cabeçalho da sessão, com a mensagem mais antiga primeiro. Quando não cabe ali (um título longo, o painel lateral aberto em uma janela pequena, as abas à esquerda), ela fica ao lado dos botões do cabeçalho, com menos quadrados se for preciso. Em uma janela estreita, ela é uma coluna na borda direita da janela. O quadrado da mensagem que você está lendo fica destacado; os quadrados coloridos são marcas. Uma sessão longa é dividida como a paginação de uma tabela: a faixa mostra a primeira mensagem, a última e as que estão em volta da que você está lendo, com **…** no lugar das demais. Clique em um **…** para ver as mensagens que ele esconde; a roda do mouse não move a faixa, nem a conversa enquanto o ponteiro está sobre um quadrado. A faixa volta a acompanhar sua leitura quando você rola a conversa. Os pontos de um **…** ficam com as cores das marcas que ele esconde. Deixe o ponteiro sobre ele para ver quantas mensagens marcadas e compactações há dentro dele e, em uma sessão de vários dias, as datas que ele abrange.

- **Saltar:** clique em um quadrado. A conversa vai para essa mensagem, mesmo quando ela está bem para trás, em um trecho do histórico que ainda não foi carregado. O quadrado pisca enquanto o Waypoints procura a mensagem; se ela não puder ser alcançada em alguns segundos, um aviso curto informa isso.
- **Voltar:** depois de um salto, **↩** aparece no início da faixa. Ele leva você de volta ao começo da mensagem que você estava lendo, não ao ponto exato da tela. Ele guarda os últimos 20 saltos de cada sessão até você fechar a janela.
- **Prévia:** deixe o ponteiro sobre um quadrado para ver o número, a hora, o início da sua mensagem e a quantidade de anexos. O cartão também mostra o início da resposta se o OpenCode a tiver carregado ou se o Waypoints ainda guardar o trecho na memória. Para mensagens mais antigas, talvez você precise ir até elas primeiro. Se a marca tiver um nome, ele aparece primeiro.
- **Teclado:** execute **Waypoints: ir para a faixa** na paleta de comandos. Depois use as teclas de seta, **Home** e **End** para ir de um quadrado a outro e **Enter** para saltar. O Waypoints desenha seu próprio contorno em volta do quadrado que está com o foco do teclado.

#### Números e hora

O número é a posição da mensagem entre as suas nessa sessão, começando em 1. Ele não muda quando o histórico mais antigo é carregado nem quando o contexto é compactado. Se você desfizer mensagens e enviar outra coisa, as mensagens desfeitas são excluídas e os números delas são usados de novo.

Embaixo de cada resposta, **↑ #7 · 16:37** diz qual das suas mensagens ela responde e a que horas você a enviou, pelo relógio deste computador; em outro dia mostra também a data e, em outro ano, o ano. Clique com o botão direito em uma das suas mensagens e o menu dela mostra o número, **Mensagem #7**. Uma mensagem só com anexos conta. Uma mensagem ainda na fila não conta: ela aparece como um quadrado esmaecido sem número até ser entregue.

#### Marcas

Clique com o botão direito em um quadrado e escolha uma das cinco cores em **Marcar**. Na conversa, clique com o botão direito em uma das suas mensagens e escolha uma opção como **Marcar de vermelho**. O quadrado fica com essa cor. Escolha **Remover marca** em qualquer um dos menus para tirá-la. Quando uma sessão tem marcas, o **★**, no fim da faixa, mostra só as mensagens marcadas; clique nele de novo para ver todas. Um leitor de tela também recebe a cor: **Mensagem 7, marcada de vermelho**.

Clique com o botão direito em uma resposta para marcar a mensagem que ela responde: é a mesma marca, no mesmo quadrado. As opções aparecem quando o OpenCode carregou as duas. Para anotar para que serve uma marca, clique com o botão direito no quadrado dela e escolha **Dar um nome…**: até 60 caracteres, como “Decisão: usar o cache”. O nome aparece primeiro no cartão de prévia, e um leitor de tela o recebe depois da cor. **Mudar o nome…** muda o nome, e salvar vazio o remove. Uma cor nova mantém o nome; **Remover marca** apaga os dois. Os nomes são salvos com as marcas, neste computador.

As marcas são guardadas por sessão e acompanham a mensagem, não o número dela. O OpenCode Desktop as salva neste computador para todas as janelas, e elas não são copiadas para uma sessão bifurcada. As marcas feitas com o Waypoints 0.2 não passam para as versões seguintes.

#### Usar de novo

O menu de um quadrado e o das suas mensagens na conversa também têm **Usar de novo**. Ele coloca o texto dessa mensagem na caixa onde você digita, onde está o cursor, e leva o teclado para lá, para você poder alterá-lo antes de enviar. Se o que você já tinha escrito não termina em espaço nem em quebra de linha, o texto entra depois de uma quebra de linha. O Waypoints nunca envia nada e nunca substitui nem apaga o que você já tinha escrito. Os anexos não são copiados; em uma mensagem que tinha anexos, a opção aparece como **Usar de novo (sem anexos)**. Em um comando, você recebe o que digitou. Se a mensagem não puder ser lida, um aviso curto informa isso.

Só funciona na sessão que você está vendo: no menu de um quadrado, a opção fica desativada quando não pode ser usada. Uma mensagem só com anexos não tem texto para usar de novo: o menu dela na conversa não tem essa opção, e no menu do quadrado dela a opção fica desativada. Com as configurações abertas, a faixa do cabeçalho não aparece; onde a faixa fica na borda da janela, a opção no menu de um quadrado não faz nada até você fechar as configurações.

#### Lembrar o que está marcado

Depois de uma compactação o agente fica com um resumo, e o que você decidiu pode não estar nele. Clique com o botão direito no traço curto onde o contexto foi compactado e escolha **Lembrar o que está marcado (2)**: as mensagens que você marcou antes dele vão para a caixa onde você digita, depois de uma linha que diz “Leve em conta estas minhas mensagens anteriores:”, cada uma com seu número, o nome da marca, se tiver, e seu texto. O número entre parênteses diz quantas são. Você pode mudar o texto antes de enviar: o Waypoints nunca envia nada e nunca substitui nem apaga o que você tinha escrito. A opção só aparece quando há algo marcado antes desse traço. **Waypoints: lembrar o que está marcado**, na paleta de comandos, usa todas as mensagens marcadas da sessão.

Os anexos não são copiados, e uma mensagem só com anexos entra pelo nome da marca. Entram no máximo as últimas 20 mensagens marcadas, e até 2.000 caracteres de cada uma; se algo ficar de fora, um aviso breve informa. Se uma das mensagens não puder ser lida, nenhuma entra.

#### Buscar uma mensagem

Execute **Waypoints: buscar uma mensagem…** na paleta de comandos e digite uma palavra ou um número: a lista deixa só as mensagens que o contêm. Escolha uma para saltar até ela. O Waypoints busca no nome da marca e nos primeiros 280 caracteres de cada mensagem, não nas respostas.

#### Compactação

Uma linha curta entre dois quadrados mostra onde o contexto foi compactado. Deixe o ponteiro sobre ela para ver se a compactação foi automática ou manual, e quando. Enquanto uma compactação está em andamento, a linha dela fica esmaecida. A compactação nunca muda um número.

#### Dias

Dois pontos entre dois quadrados (uma linha pontilhada em uma janela estreita) mostram onde começa um novo dia, pelo relógio deste computador. Deixe o ponteiro sobre eles para ver o dia. Uma sessão que cabe em um só dia não tem nenhuma.

</details>

<details>
<summary><strong>Configurações e comandos</strong></summary>

Abra **Configurações › Waypoints**: **Ctrl+,** abre as configurações no Linux (no OpenCode Desktop 2.6.1, a engrenagem na barra superior da janela também), e **Waypoints** é uma página da coluna da esquerda. Ela tem duas chaves:

- **Mostrar a faixa de mensagens**
- **Mostrar o número em cada mensagem** liga e desliga **↑ #7 · 16:37** embaixo das respostas.

Na paleta de comandos (**Ctrl+K** no Linux):

- **Waypoints: mostrar ou ocultar a faixa**
- **Waypoints: voltar**
- **Waypoints: ir para a faixa** leva o teclado para a faixa.
- **Waypoints: buscar uma mensagem…** abre uma lista das suas mensagens para buscar e saltar.
- **Waypoints: lembrar o que está marcado** coloca suas mensagens marcadas na caixa onde você digita.
- **Waypoints: diagnóstico** mostra quais partes do app o plugin encontrou. Inclua o texto dele em um relatório de bug.

Nenhum comando tem atalho. Atribua um em **Configurações › Atalhos**.

</details>

<details>
<summary><strong>O que o Waypoints não faz</strong></summary>

- Ele nunca altera uma sessão. Não envia, não desfaz, não bifurca e não exclui nada. **Usar de novo** e **Waypoints: lembrar o que está marcado** só colocam texto na caixa onde você digita; enviar fica por sua conta.
- Ele não faz requisições de rede próprias. Lê as mensagens do servidor OpenCode ao qual a sessão pertence e nada mais.
- Ele não mostra a faixa nem números em sessões de subagentes, nem a faixa em sessões com menos de duas mensagens suas.
- No terminal ele não tem prévia, nem nomes nas marcas, nem **Usar de novo**, nem como lembrar o que está marcado, nem número ou hora embaixo das respostas.

</details>

<details>
<summary><strong>Compatibilidade, limites e o que foi verificado</strong></summary>

Verificado no Linux com um perfil descartável e sessões de exemplo respondidas por um modelo falso: um plugin auxiliar e a interface de inspeção do próprio app executaram um conjunto de verificações dentro do app real, primeiro com o OpenCode Desktop 2.6.1 e de novo com o 2.6.4, o 2.6.6, o 2.6.7 e o 2.7.0; as verificações desta versão rodaram no 2.7.0, e as do lugar da faixa também no 2.6.1 e no 2.6.7. Elas cobrem a faixa no cabeçalho da sessão (com um título longo, com o painel lateral aberto, com as abas à esquerda, com um rascunho longo, enquanto o agente pergunta algo e em uma janela que fica estreita e volta a ficar larga), as configurações sem nada por cima, saltar para mensagens carregadas e não carregadas, saltar duas vezes para a mesma mensagem, voltar, o teclado, marcas pelos dois menus e depois de reiniciar, marcar a partir de uma resposta, o nome de uma marca (digitado, colado, mudado, removido e depois de reiniciar), o filtro **★**, **↑ #7** embaixo das respostas com a hora da mensagem que elas respondem (hoje, e a data em outro dia, em inglês e em espanhol), **Usar de novo** pelos dois menus (o que você tinha escrito continua lá, o texto entra em uma linha própria, nada é enviado, e a opção de uma mensagem com anexo), **Usar de novo** com as configurações abertas, lembrar o que está marcado pelo traço da compactação e pela paleta de comandos (o que você tinha escrito fica e nada é enviado), buscar uma mensagem em uma sessão de 230, a compactação, desfazer e enviar de novo, mensagens na fila, uma mensagem só com um anexo, sessões de subagentes, dois dias em uma sessão, trocar de sessão rapidamente, as duas chaves, os seis comandos, todos listados na paleta de comandos e um deles escolhido nela, os temas claro e escuro, a rolagem fluida em sessões de 230 e 3000 mensagens, instalar o pacote por um registro npm local descartável com a janela de consentimento, e carregar uma pasta local indicada no `opencode.json`, adicionada à mão e com o instalador. Pela linha de comando, também foram testados `opencode plugin update` e `opencode plugin remove` com esse registro. A versão 0.6.0 também foi instalada pelo npm e pela tag do GitHub em um perfil descartável, verificando a janela de consentimento e a faixa. Os gestos foram simulados, não feitos pela mão de uma pessoa. Para todo o resto, testes automatizados simulam o app.

Não verificado: o uso diário em um perfil real, sessões respondidas por um modelo real, Windows, macOS, vários servidores, idiomas escritos da direita para a esquerda, um leitor de tela, sessões bifurcadas, o app rodando uma cópia atualizada, e temas diferentes do claro e do escuro do próprio app. No Windows e no macOS só rodam os testes automatizados.

A interface de plugins do OpenCode Desktop ainda é experimental, e o Waypoints lê as mensagens pela API do próprio servidor, que não faz parte dela. Depois de uma atualização do OpenCode, uma parte pode parar de funcionar: essa parte se oculta, o resto continua funcionando e **Waypoints: diagnóstico** diz qual. A interface do plugin está em inglês, espanhol, francês, alemão, italiano, português (Brasil), chinês simplificado, japonês e coreano, e segue o idioma do app. Os guias que não estão em inglês, este incluído, foram traduzidos sem revisão de um falante nativo; correções são bem-vindas.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## No terminal

No terminal do OpenCode (OpenCode 2.6.6 ou posterior), o Waypoints mostra os mesmos números em uma grade na barra lateral. A instalação acima já cobre isso.

<img width="100%" alt="Uma sessão de exemplo no terminal do OpenCode. Na barra lateral à direita, abaixo de Context, a grade do Waypoints: de 1 a 3 abaixo de “ontem” e de 4 a 10 abaixo de “hoje”, com o 5 em fundo verde, o 7 em fundo roxo e uma barra fina depois do 5, onde o contexto foi compactado" src="docs/screenshots/br/terminal.png">

- **Clique** em um número, ou digite `/wp 7`, para saltar até a mensagem 7.
- **Clique com o botão direito** em um número, ou digite `/wp-mark 7`, para marcá-lo.
- **★** mostra só os números marcados; **↩** leva você de volta.

<details>
<summary><strong>O terminal: instalação, uso e limites</strong></summary>

#### Instalação

Qualquer uma das formas acima coloca o Waypoints no `opencode.json`, e é dali que o OpenCode Desktop e todos os terminais conectados a esse servidor OpenCode o carregam. Para tê-lo só no terminal, coloque em vez disso o caminho de uma cópia local (veja **Pasta local, ZIP ou à mão**) em `plugins` no `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### Uso

A grade fica na barra lateral, abaixo de **Context**, com a mensagem mais antiga primeiro e os mesmos números que o OpenCode Desktop mostra. O cabeçalho dela diz **Waypoints · 230** assim que a lista completa de mensagens da sessão é conhecida. Um número marcado fica com a cor da marca como fundo. Em uma sessão de vários dias, o nome de cada dia fica acima dos números dele. Uma barra fina entre dois números mostra onde o contexto foi compactado: deixe o ponteiro sobre ela para ver se a compactação foi automática ou manual, e quando. Uma mensagem só com anexos fica cinza; uma que espera na fila é um ponto cinza, sem número. Quando os números não cabem todos, a grade os mostra por páginas, sempre com a primeira e a última mensagem: clique em **‹** para as mensagens anteriores e em **›** para as seguintes. Deixe o ponteiro sobre uma seta para ver quais ela mostra. Sessões de subagentes não têm grade.

- **Saltar:** clique em um número ou digite `/wp 7` na caixa onde você digita. Você também pode digitar palavras, como `/wp cache`: o Waypoints vai até a mensagem que as tem no início, ou mostra uma lista se forem várias.
- **Marcar:** clique com o botão direito em um número ou digite `/wp-mark 7`. Uma caixa de diálogo mostra a hora e o começo da mensagem, as cinco cores e **Remover marca**.
- **★** no cabeçalho mostra só os números marcados; clique nele de novo para ver todos.
- **↩** no cabeçalho volta ao número para onde você saltou antes, ou ao fim da conversa depois do seu primeiro salto.
- **Ctrl+P** lista os comandos do terminal: **Waypoints: ir para a mensagem…** e **Waypoints: marcar uma mensagem…** pedem o número, e o primeiro também aceita palavras; **Waypoints: voltar**, **Waypoints: mostrar ou ocultar a grade** e **Waypoints: diagnóstico** não pedem nada.

Os textos seguem o idioma que o seu sistema define (`LC_ALL`, `LC_MESSAGES` ou `LANG`). As palavras do próprio terminal, como **Jump to message**, estão em inglês.

#### Limites

- Com 120 colunas ou menos, o terminal esconde a barra lateral, e a grade junto com ela. Pressione **Ctrl+X** e depois **B** para mostrá-la. O terminal salva essa escolha no `cli.json` dele e a mantém em todas as sessões, mesmo em uma janela mais larga: pressione as mesmas teclas para mudá-la. `/wp 7` e `/wp-mark 7` funcionam com a barra lateral escondida.
- Não é possível ir até uma mensagem que só tem anexos: um clique no número dela abre, em vez disso, o **Jump to message** do terminal, com um aviso curto. O Waypoints faz o mesmo sempre que não tem certeza de chegar à mensagem certa.
- **↩** só conhece os saltos feitos com o Waypoints, não as rolagens feitas à mão.
- As marcas feitas no terminal ficam salvas no computador onde ele roda, separadas das do OpenCode Desktop: um número marcado em um não aparece marcado no outro.
- Não há prévia, nem nomes nas marcas, nem **Usar de novo**, nem como lembrar o que está marcado, nem número ou hora embaixo das respostas, nem destaque da mensagem que você está lendo.
- Precisa do OpenCode 2.6.6 ou posterior no terminal.
- Com o Waypoints no `opencode.json`, o terminal também o carrega, inclusive quando uma atualização traz a parte do terminal, e não pergunta antes: o terminal não tem caixa de diálogo de consentimento para plugins. **Waypoints: mostrar ou ocultar a grade** esconde a grade.

Verificado no terminal do OpenCode 2.7.0 no Linux, rodando sem tela em um perfil descartável, com sessões de exemplo respondidas por um modelo falso: a grade em sessões de 2, 30 e 230 mensagens, cliques e `/wp` perto do começo, no meio e no fim, o primeiro salto em um terminal recém-aberto, em uma sessão com respostas em markdown e um resumo de compactação, a paleta de comandos aberta logo depois de um salto (continua aberta), um salto escolhido na paleta de comandos, uma mensagem só com um anexo, marcas feitas com o botão direito e com `/wp-mark` que continuam depois de reiniciar, **★**, **↩**, a barra de compactação e o texto dela, os nomes dos dias, as setas e o texto delas, um terminal estreito e outro baixo, uma sessão de subagente, mensagens na fila, o Waypoints no `opencode.json`, no `cli.json` e instalado de um registro npm local e descartável, uma cópia local (ZIP ou repositório clonado) em qualquer um dos dois arquivos, os textos em espanhol, `/wp` com palavras (uma mensagem, várias, nenhuma), e que nenhuma sessão muda. A versão 0.6.0 também foi instalada pelo npm e pela tag do GitHub, verificando a grade, saltos com um clique e **Waypoints: diagnóstico**, além de `opencode plugin remove` no caso do npm. Os cliques e as teclas foram simulados. Não verificado: Windows, macOS, um modelo real, um servidor em outro computador e temas diferentes do padrão.

</details>

## Projeto

[Histórico de alterações](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Como contribuir](CONTRIBUTING.md) · [Segurança](SECURITY.md) · [Licença MIT](LICENSE)

[![Colaboradores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Atividade</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>
