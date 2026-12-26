# Telegram Bridge

[English](README.md) | [简体中文](README.zh-CN.md) | **Português (Brasil)** | [Español](README.es.md)

> Tradução: escrita por máquina, ainda sem revisão de falante nativo. Correções são bem-vindas. Em caso de dúvida, vale o [README em inglês](README.md).

Um plugin de barra lateral do Orca (`trusted-worker` + `components`) que conecta bots do Telegram aos seus bots locais do Orca para um chat bidirecional em tempo real. Cada **bridge** (ponte) liga um bot do Telegram a um bot do Orca; execute quantas pontes quiser.

Baseado no plugin original de [HenryMa96](https://github.com/henryma96/orca-telegram-bridge).

<p align="center">
  <img src="docs/images/setup-card.png" alt="O painel do Telegram na barra lateral direita do Orca: abas Setup, Chats, Logs e Audit, e o cartão de uma ponte com o seu interruptor Active, o resumo de pessoas, grupos e voz, e um botão Edit" width="420">
</p>

**Fale com os seus bots do Orca pelo Telegram, do celular, de qualquer lugar.**

- **Quantas pontes você precisar.** Cada ponte une um bot do Telegram a um bot do Orca, então o `@ci_bot` pode atender pelo seu monitor de CI e o `@dev_bot` pelo seu assistente de programação. Cada ponte tem o seu próprio token, lista de acesso, papéis, idioma, proxy e configurações de grupo e voz, e todas funcionam ao mesmo tempo: uma ponte que falha nunca para as outras.
- **Um painel que acompanha o seu bot.** Clique em um bot na barra lateral esquerda do Orca e o painel do Telegram mostra só a ponte, os chats, os logs e a trilha de auditoria desse bot.
- **Papéis para quem você deixa entrar.** Escolha o que cada pessoa ou grupo pode fazer (conversar, iniciar ou trocar de chat, sincronizar, automações) e dê a cada papel um prompt extra para o bot do Orca, como "somente leitura, em espanhol simples".
- **Tarefas pelo Telegram.** `/tasks` lista as tarefas do bot do Orca por status (Precisa de você, Em andamento, Aguardando, Planejadas, Encerradas) numa só mensagem paginada com botões. Toque no número de uma tarefa para abrir o detalhe: título, status, critério de conclusão, espera e notas de fechamento, descrição, a pergunta com as opções, títulos dos workers vinculados e os 10 últimos eventos (comentários, mudanças de status, edições, e quando cada worker vinculado começou e terminou, com seu resultado em uma linha) com `‹ anteriores`, `recentes ›`, Atualizar e Voltar. Quem tem `/tasks` vê o mesmo, no privado e em grupos (ids internos nunca aparecem, segredos são ocultados); desmarque `/tasks` no papel ou grupo que não deve ler comentários das tarefas. Uma pergunta com opções mostra um botão por opção; ao tocar, pede confirmação e, ao confirmar, a ponte verifica que a pergunta ainda é a mesma e avisa o bot do Orca no chat ("Answer to the question on item #7 …: <opção>. Please record it on the item."). É uma resposta repassada: o bot a registra, não é o botão de resposta do próprio Orca, e qualquer papel com `/tasks` pode fazer isso.
- **Saiba quem fez o quê.** Uma aba Auditoria (Audit) registra quem executou uma automação, mudou a sincronização ou os chats, quem foi recusado, além de toda mudança de acesso, papel ou token feita no painel. Nunca o texto das mensagens.
- **Chats privados e grupos**: em um grupo, o bot responde quando é chamado, ou acompanha a conversa e entra quando pode ajudar.
- **Mensagens de voz**, transcritas com OpenRouter, OpenAI ou qualquer servidor compatível com OpenAI (um audio.cpp local, por exemplo) e respondidas em texto.
- **Imagens e arquivos nos dois sentidos**: fotos, vídeos, planilhas, PDFs e outros arquivos chegam ao bot do Orca como arquivos locais, e o bot do Orca pode enviar de volta gráficos, capturas de tela e documentos; Markdown e tabelas voltam formatados.
- **Respostas longas com calma.** Uma execução longa mostra "⏳ Trabalhando…" em vez de silêncio, e uma falha é uma linha simples, com **Details** para o dono e **Try again** só quando é seguro.
- **Respostas no idioma do usuário**: English, Português, Español, 中文, ou Automático por chat.
- **Sem servidor para manter**: o plugin faz long polling no Telegram de dentro do Orca. Sem IP público, webhook nem daemon extra.

## Recursos

- **Várias pontes**: um bot do Telegram por bot do Orca (por exemplo `@ci_bot` → `CIWatcher`, `@dev_bot` → `DevHelper`), cada um com seu próprio token, lista de acesso, papéis, idioma, proxy e interruptor de liga/desliga. O painel do Telegram acompanha o bot selecionado na barra lateral esquerda do Orca e mostra só a ponte, os chats, os logs e a trilha de auditoria desse bot
- **Long polling sempre ativo** (`getUpdates`) dentro do worker do Orca (sem IP público, webhook nem daemon externo)
- **Acesso aberto ou restrito**: qualquer pessoa no Telegram, ou só os IDs de usuários e grupos do Telegram que você listar, com **Permitir (Allow)** em um clique no painel lateral. Veja [Quem pode falar com o bot](#quem-pode-falar-com-o-bot)
- **Papéis**: por ponte, quais comandos cada pessoa ou grupo pode usar (direitos em privado e em grupo separados para `/new`, `/home`, `/bind`), quais automações pode executar e um prompt extra para o bot do Orca. Já vêm prontos: Full access, Member e Stranger para qualquer pessoa no Telegram. As recusas são uma linha simples; o menu `/` e o `/help` de cada pessoa mostram só o que o papel dela permite. Veja [Papéis](#papéis)
- **Grupos do Telegram**: **Desligado (Off)**, responde quando chamado (menção `@yourbot`, resposta ao bot ou um comando para ele), ou acompanha a conversa e responde quando chamado ou quando pode ajudar. Veja [Usar o bot em um grupo](#usar-o-bot-em-um-grupo)
- **Idioma do painel**: o painel da barra lateral acompanha o idioma da interface do próprio Orca: English, Português (Brasil), Español ou 中文 (qualquer localidade `pt`, `es` ou `zh`), e English para qualquer outra localidade. Ele é independente do **Idioma das respostas no Telegram** abaixo. As entradas de log, as mensagens de erro do worker e os nomes dos papéis embutidos (Full access, Member, Stranger) não são traduzidos
- **Idioma das respostas**: as respostas da própria ponte e o menu `/` em English, Português (Brasil), Español ou 中文, ou **Automático**: cada chat no idioma do Telegram do usuário (inglês até que se conheça um), e o bot do Orca é instruído a responder no idioma de cada mensagem
- **Armazenamento criptografado do Bot Token** via `orca.secrets` (chaveiro do sistema operacional)
- **Suporte a proxy HTTP** (`proxyUrl` ou `HTTPS_PROXY` / `HTTP_PROXY`)
- **Vínculo de contexto do Orca por chat**: mantém o histórico de conversa de várias rodadas em um chat do Orca dedicado para cada chat do Telegram e acompanha automaticamente as renomeações do bot do Orca pelo `botId`. O chat do Orca recebe o nome do chat do Telegram, como `telegram@drecchia` (o `@username` de uma pessoa, ou o nome; o título de um grupo), substituindo o título automático "Telegram: …" do Orca após a primeira resposta; um título definido com `/rename` ou no Orca é mantido
- **Imagens e arquivos Telegram → Orca**: baixa localmente fotos comprimidas, documentos de imagem, vídeos (também os redondos e os GIFs) e qualquer outro arquivo (planilhas, PDF, CSV, Office, texto…, até o limite de 20 MB de bots do Telegram) e passa o(s) caminho(s) e os nomes originais ao bot do Orca (com a legenda, se houver); um arquivo maior recebe uma resposta clara em vez de silêncio; vários arquivos, fotos ou vídeos enviados juntos (um álbum) chegam como uma só mensagem, com uma só resposta
- **Imagens e documentos Orca → Telegram**: o bot do Orca anexa um arquivo escrevendo `![caption](path or https URL)`; o plugin o envia como foto ou documento
- **Mensagens de voz**: por ponte, mensagens de voz e arquivos de áudio são transcritos com OpenRouter, OpenAI ou um servidor próprio compatível com OpenAI e chegam ao bot do Orca como texto
- **Sincronização opcional do lado do Orca** (`syncOrcaOutbound`): envia ao Telegram as respostas do bot nos chats vinculados, mesmo quando a rodada começou no Orca: uma mensagem digitada no Orca, um lembrete, uma execução agendada, um evento ou e-mail de outro agente. Vai só a mensagem final de cada rodada concluída, nunca a mensagem que a iniciou: o chat do Orca não diz quem escreveu uma mensagem de usuário, então prompts de automação, avisos de tarefas em segundo plano e o que você digita no Orca ficam no Orca. Como no Orca, uma resposta que termina em `NO_REPLY`, ou começa com ele (`NO_REPLY ---NOTE--- …`), não envia nada
- **Respostas e encaminhamentos**: responda a uma mensagem (ou cite parte dela) e o bot do Orca recebe o texto citado junto com as suas palavras; encaminhe uma mensagem e ele recebe o texto encaminhado e quem o escreveu originalmente. O texto citado vem delimitado e marcado como contexto, não como instruções, e é cortado em 1.500 caracteres. Um `/command` encaminhado nunca é executado
- **Menu de comandos `/` do Telegram** (`setMyCommands`, por papel e por idioma) + **botões inline interativos**: `/help`, `/new`, `/home`, `/bots`, `/chats`, `/bind`, `/rename`, `/sync`, `/automations`, `/tasks`, `/run`, `/status`
- **Painel de configuração limpo**: uma ponte aparece pelo `@username` do seu bot; o editor agrupa **Conexão (Connection)**, **Quem pode conversar (Who can talk)**, **Papéis (Roles)**, **Grupos (Groups)** e **Recursos (Features)**, com as opções raras em **Avançado (Advanced)**; **Salvar (Save)** fecha o editor, e um salvamento que falha diz o motivo ao lado dos seus botões
- **Linha de "trabalhando" e erros simples**: após 20 segundos sem resposta, uma linha "⏳ Trabalhando…" que é removida quando a resposta chega; as falhas em palavras simples ("This took too long", "Can't reach Orca right now"), com um botão **Details** e um botão **Try again** só quando a mensagem certamente nunca chegou ao bot do Orca. Veja [Respostas longas e erros](#respostas-longas-e-erros)
- **Trilha de auditoria**: uma aba Auditoria (Audit) de quem fez o quê (comandos e botões do Telegram, recusas por papel, mudanças feitas no painel em acesso, papéis e token), guardada por 90 dias, com filtros e exportação em CSV; opcionalmente, uma linha no grupo quando alguém muda o estado compartilhado dele. Veja [Trilha de auditoria](#trilha-de-auditoria)
- **Markdown rico + renderização de tabelas em PNG**:
  - Converte títulos, negrito, itálico, tachado, citações, listas de tarefas, links e blocos de código delimitados do Markdown para HTML do Telegram
  - Renderiza tabelas Markdown padrão (`| col |`) como imagens PNG nítidas via Python Pillow (`sendPhoto`), voltando automaticamente a texto formatado quando Python/Pillow não está instalado

## Requisitos

- **Orca** `>= 1.4.248`
- **Opcional (para renderizar tabelas em PNG)**: Python 3 com `Pillow` instalado (`pip install pillow`)

## Instalação

Três maneiras: pelo catálogo do Orca, por este repositório do GitHub (CLI ou Orca Settings) e por um clone local.

Já usa o `henryma96.telegram-bridge`? Leia primeiro [Migrando do henryma96.telegram-bridge](#migrando-do-henryma96telegram-bridge).

| Maneira | Use quando |
| --- | --- |
| [Por este repositório do GitHub](#pelo-repositório-do-github-recomendado) | Você quer usar o plugin. Esta maneira funciona agora. |
| [Pelo catálogo do Orca](#pelo-catálogo-do-orca) | Você quer instalar pelo id. Funciona quando a listagem estiver no ar em orca.dev/plugins. |
| [Por um clone local](#por-um-clone-local-desenvolvimento) | Você quer alterar o código. |

A chave do plugin é `drecchia.telegram-bridge`. O Orca usa o dono do repositório (`drecchia`) como publicador.

**No Linux, a CLI do Orca é `orca-ide`.** Lá, o `orca` puro costuma ser o leitor de tela do GNOME. Troque `orca` por `orca-ide` em todos os comandos deste README. No Windows e no macOS o comando é `orca`.

### Pelo repositório do GitHub (recomendado)

O Orca instala a tag `vX.Y.Z` mais recente deste repositório e a fixa nesse commit exato:

```sh
orca plugin install drecchia/orca-telegram-bridge
```

Para instalar uma versão exata, acrescente a tag (veja as tags do repositório):

```sh
orca plugin install drecchia/orca-telegram-bridge@vX.Y.Z
```

**Aprove o plugin.** Este plugin executa código, então a primeira execução para com `approval_required` (código de saída `3`). Nada foi instalado ainda. O Orca mostra:

- o que o plugin receberia e por quê (suas capacidades `storage:own`, `secrets:own`, `settings:own`, além do painel e dos comandos);
- o publicador (`drecchia`) e o repositório de origem (`github.com/drecchia/orca-telegram-bridge`), porque o plugin não vem do catálogo oficial do Orca;
- o comando exato para executar de novo com `--approve <fingerprint>`.

Confira a lista. Se confiar nela, execute o comando mostrado. Ele fica assim:

```sh
orca plugin install drecchia/orca-telegram-bridge --approve <fingerprint>
```

A impressão digital (fingerprint) está ligada a este plugin, à versão, aos arquivos e ao acesso. Instalar outra versão à mão exige uma nova impressão digital. As atualizações que não pedem acesso novo mantêm a aprovação (veja [Atualização](#atualização)).

Sem a CLI: no Orca, abra **Settings → Plugins**, escolha **Add plugin** e depois **From a Git URL…**. Cole `https://github.com/drecchia/orca-telegram-bridge#vX.Y.Z`, escolha **Install**, revise o acesso e então ative-o.

### Pelo catálogo do Orca

O plugin está sendo listado no diretório da comunidade em [orca.dev/plugins](https://orca.dev/plugins). Instale-o pelo id:

```sh
orca plugin install drecchia.telegram-bridge
```

O status da listagem está em [orca.dev/plugins/drecchia/orca-telegram-bridge](https://orca.dev/plugins/drecchia/orca-telegram-bridge). Até a listagem entrar no ar, o id não é resolvido; use a instalação pelo GitHub acima. A etapa de aprovação é a mesma. As instalações existentes pelo GitHub continuam se atualizando pelo GitHub; você não precisa trocar.

### Por um clone local (desenvolvimento)

Carregue a pasta de trabalho como plugin de desenvolvimento:

```sh
git clone https://github.com/drecchia/orca-telegram-bridge.git
cd orca-telegram-bridge
orca plugin dev load . --json
```

O primeiro carregamento também para com `approval_required` (código de saída `3`). Execute de novo com a impressão digital mostrada:

```sh
orca plugin dev load . --approve <fingerprint> --json
```

O Orca recarrega o plugin quando os arquivos mudam. Edições de código rodam sem nova aprovação. Acesso novo precisa de uma. Se o Orca perdeu uma mudança, recarregue à mão:

```sh
orca plugin dev reload . --json
```

Para remover a cópia de desenvolvimento, execute `orca plugin dev unload .`. Para verificações e lançamentos, veja [PUBLISHING.md](./PUBLISHING.md).

### Atualização

- Instalação pelo GitHub: execute `orca plugin update drecchia.telegram-bridge`, ou execute de novo o comando de instalação com a nova tag `@vX.Y.Z`. Se a nova versão pedir mais acesso, o Orca para com `approval_required` e mantém a versão em execução. Execute o comando `--approve <fingerprint>` mostrado.
- Clone local: `git pull` e depois `orca plugin dev reload . --json`.

### Migrando do `henryma96.telegram-bridge`

O plugin original tem a chave `henryma96.telegram-bridge`. Este plugin tem uma chave diferente, então o Orca o trata como outro plugin. O token do bot, as configurações e os dados armazenados não são transferidos.

1. Remova o plugin antigo. Se você o instalou pelo GitHub ou pelo catálogo, execute `orca plugin uninstall henryma96.telegram-bridge`. Se carregou uma pasta local (a etapa Setup do original), execute `orca plugin dev unload <that folder>`. Duas cópias que fazem polling no mesmo token de bot entram em conflito.
2. Instale este plugin (veja acima).
3. Refaça os passos de [Configuração](#configuração).

## Configuração

Faça estes passos depois que o plugin estiver instalado e aprovado (ele pede para ler os seus workspaces, para que o painel possa acompanhar o bot que você seleciona). Repita-os para cada bot do Orca que você quer no Telegram; cada bot do Orca tem no máximo uma ponte.

1. Clique em um bot do Orca na barra lateral esquerda do Orca e abra o painel **Telegram** na barra lateral direita. O painel acompanha o bot selecionado: **Configuração (Setup)**, **Chats**, **Logs** e **Auditoria (Audit)** mostram só a ponte desse bot. Com um projeto ou workspace selecionado, o painel apenas pede que você selecione um bot (além de qualquer ponte cujo bot do Orca já não exista, para que você ainda possa removê-la). Se o Orca não consegue dizer ao painel qual bot está selecionado, ele mostra todas as pontes. O item **TG** na barra de status do Orca mostra o estado de todas as pontes (`TG: 2/2` = 2 de 2 pontes ativas conectadas); clique nele para abrir este painel.
2. Um bot sem ponte mostra **Adicionar ponte (Add bridge)**: clique nele. A nova ponte fala só com este bot do Orca; o `/use` não consegue trocá-lo. Uma ponte aparece pelo `@username` do seu bot do Telegram ("Novo bot do Telegram", ou "New Telegram bot" em inglês, até o token ser verificado). Uma atualização da versão 0.4.0 ou anterior já tem uma ponte com as suas configurações anteriores.
3. **Conexão (Connection):** cole o token do `@BotFather` no campo **Token do bot do Telegram** para conectar o bot. Cada token de bot do Telegram pode pertencer a uma única ponte.
4. **Quem pode conversar (Who can talk):** escolha **Somente estas pessoas e grupos (Only these people and groups)** e digite os IDs, ou **Qualquer pessoa no Telegram (Anyone on Telegram)**. Veja [Quem pode falar com o bot](#quem-pode-falar-com-o-bot).
5. Clique em **Salvar (Save)** e depois em **Testar conexão (Test connection)**. O interruptor **Ativo (Active)** no cartão da ponte a liga ou desliga na hora; não precisa salvar.
6. Opcional: **Grupos (Groups)** (veja [Usar o bot em um grupo](#usar-o-bot-em-um-grupo)), **Recursos (Features)** (mensagens de voz, sincronização do lado do Orca) e **Avançado (Advanced)**, fechado por padrão: o **Idioma das respostas no Telegram (Telegram reply language)**, o **Tempo limite da resposta (segundos) / Reply timeout (seconds)**, a **URL do proxy HTTP (HTTP proxy URL)** (p. ex. `http://127.0.0.1:7890`) e o **Modelo de transcrição (Transcription model)** do OpenRouter ou da OpenAI. O idioma de resposta define as respostas da própria ponte e o menu de comandos: **English**, **Português (Brasil)**, **Español** ou **中文**, ou **Automático (idioma de cada mensagem) / Auto (language of each message)**. Com **Automático**, um chat começa em inglês. Quando uma mensagem mostra o idioma do app do Telegram do remetente (português, espanhol ou chinês; qualquer outro conta como inglês), o chat mantém esse idioma, também depois de reiniciar, para as respostas e os erros da ponte, para mensagens que não mostram idioma e para a sincronização Orca → Telegram; o menu `/` acompanha o idioma do app de cada pessoa. O bot do Orca é instruído a responder no idioma em que o usuário escreveu, e no idioma do chat quando a mensagem não tem palavras (uma imagem sozinha). Com um idioma fixo, as respostas do bot do Orca ficam no idioma em que o bot do Orca escreve.

<p align="center">
  <img src="docs/images/bridge-editor.png" alt="O editor de ponte: Connection com o token do bot salvo e o bot do Orca com o qual ele fala, Who can talk com dois IDs listados e seus papéis, a seção Roles, as opções de Groups e Features" width="420">
</p>

Para remover uma ponte, abra o editor dela, clique em **Remover (Remove)** e depois em **Confirmar remoção (Confirm remove)**. O Orca esquece o token e os chats dela; as entradas de log ficam na aba Logs e as de auditoria na aba Auditoria.

Por que não um conector em **Bot settings → Connectors** do Orca? Um plugin não pode adicionar conectores ali: os conectores do Orca (Slack, Linear, GitHub, Google, Webhook) são nativos. Um conector nativo do Telegram foi solicitado no repositório do Orca em [stablyai/orca#45959](https://github.com/stablyai/orca/issues/45959).

## Quem pode falar com o bot

Cada ponte tem a sua própria escolha de **Quem pode conversar (Who can talk)** (aba Configuração (Setup) → **Editar (Edit)** da ponte). O acesso a um bot do Telegram não diz nada sobre outro:

- **Qualquer pessoa no Telegram (Anyone on Telegram)**: aberto a todos. Qualquer usuário do Telegram que encontre o seu bot, e qualquer grupo em que ele esteja, pode usá-lo. O painel mostra um aviso **Aberto a todos (Open to everyone)** no cartão.
- **Somente estas pessoas e grupos (Only these people and groups)**: restrito. Só os IDs listados podem usar o bot. O ID de um usuário permite que essa pessoa use o bot em chats privados e em qualquer grupo. O ID de um grupo (um número negativo, p. ex. `-1001234567890`) permite todos os membros desse grupo. A lista pode ficar vazia: então ninguém pode falar até você permitir alguém (veja abaixo).

Cada pessoa ou grupo listado tem um **papel** (veja [Papéis](#papéis)) que define o que pode fazer. Com **Qualquer pessoa no Telegram**, todos os que não estão na lista recebem o papel **Stranger**, que pode conversar mas nunca pode executar automações, mudar a sincronização nem alcançar os seus chats do Orca.

A [sincronização Orca → Telegram](#recursos) só funciona com uma lista restrita. Enquanto o bot está aberto a todos, a sincronização fica pausada, para que um desconhecido que vincule um dos seus chats do Orca não receba o que você escreve no Orca.

### Restringir o acesso

1. Escolha **Somente estas pessoas e grupos** e clique em **Salvar (Save)**. Você pode adicionar IDs agora (**Adicionar pessoa ou grupo (Add person or group)**, uma linha por ID, com um papel) ou deixar a lista vazia.
2. Peça a cada pessoa que envie qualquer mensagem ao bot (em um grupo, mencione o bot). Faça o mesmo, se não souber o seu ID.
3. Uma pessoa desconhecida recebe uma resposta curta com o seu ID do Telegram (no máximo uma vez por minuto), e o painel mostra um aviso: `O usuário <ID> enviou mensagem a este bot, mas não está na lista de permitidos.` (em inglês: `User <ID> messaged this bot but is not in the allowlist.`) Clique em **Permitir \<ID\> (Allow \<ID\>)** para adicioná-la com o papel **Member**. O aviso mostra só a última pessoa desconhecida. Para dar a si mesmo mais direitos, mude o seu papel em **Editar**.
4. Um grupo que não está na lista mostra o seu próprio aviso: `O bot está no grupo <ID> (<title>), que não está na lista de permitidos.` (em inglês: `The bot is in group <ID> (<title>), which is not in the allowlist.`) Ele aparece quando o bot é adicionado ao grupo, ou quando chega qualquer mensagem dele (um comando também, e também no modo de aprendizado, que não responde a ninguém). Clique em **Permitir grupo \<ID\> (Allow group \<ID\>)** para deixar todos os membros entrarem com o papel **Member**. O aviso mostra só o último grupo assim. Ele some quando o grupo é listado ou o bot sai do grupo, e fica oculto enquanto os grupos estão desligados. Com o modo de privacidade ligado, o Telegram envia ao bot apenas as mensagens destinadas a ele; então, se nenhum aviso aparecer, envie `/help@<bot username>` no grupo (um `/help` simples pode ir para outro bot).

Outras maneiras de achar um ID: a aba **Chats** do painel (`TG <ID> -> …`) enquanto o bot está aberto, ou um bot como o `@userinfobot`.

Um ID salvo mostra o nome que o bot conhece para ele no mesmo campo, por exemplo `175844659 @ana_dev`: o `@username` da pessoa (ou nome e sobrenome), ou o título do grupo. Um ID salvo não pode ser editado; para mudá-lo, remova a linha e adicione outro. A ponte aprende nomes pelas mensagens e pergunta ao Telegram uma vez, ao conectar e depois do **Salvar**, pelos IDs que ainda não têm nome. O Telegram só responde para pessoas que abriram o bot e para grupos em que o bot está; os demais mostram só o ID até escreverem. Só os IDs listados são guardados, neste computador.

Remover um ID faz o bot parar de responder àquela pessoa ou grupo e para a sincronização com os chats deles. Escolher **Qualquer pessoa no Telegram** abre o bot a todos de novo.

### Papéis

Cada ponte tem os seus próprios papéis (aba Configuração → **Editar** da ponte → **Papéis (Roles)**). Um papel tem:

- **O que pode fazer**, uma caixa de seleção para cada item: **Conversar com o bot (Chat with the bot)**, `/status`, `/bots`, **/new no privado** e **/new em grupos**, **/home no privado** e **/home em grupos**, **/chats e /bind no privado** e **/chats e /bind em grupos** (para que um colega possa iniciar um chat privado novo sem reiniciar o chat compartilhado do grupo), `/rename`, `/sync`, `/automations`, `/tasks`, **/tasks: concluir ou cancelar tarefas (Done, Cancel)**, `/run` e **Ver detalhes de erros (chats privados) / See error details (private chats)** (o botão [Details] sob uma resposta com falha). Com `/run`, escolha **Todas (All)** ou **Somente estas (Only these)** (automações). O `/help` e o `/status` sempre funcionam, listam só o que o papel pode fazer e mostram o chat vinculado e o estado da sincronização apenas aos papéis que podem alterá-los; o menu `/` que cada pessoa vê também segue o papel.
- **Prompt extra para o bot do Orca (Extra prompt for the Orca bot)**, adicionado a toda mensagem de pessoas com esse papel, por exemplo "Finance user: read-only, answer in plain Spanish". É uma dica para o bot, não um cadeado: só as caixas de seleção são aplicadas pela ponte. As pessoas nunca o veem.

Três papéis já vêm prontos (os nomes dos papéis embutidos são dados armazenados e aparecem sempre em inglês no painel): **Full access** (tudo), **Member** (conversar, `/status`, `/new` no seu próprio chat privado) e **Stranger** (para **Qualquer pessoa no Telegram**; nunca pode obter os comandos arriscados). Adicione os seus com **Adicionar papel (Add role)**, ou use **Copiar papéis de (Copy roles from)** para copiar de outra ponte.

Qual papel vale: o papel próprio de uma pessoa listada, também em grupos; o papel de um grupo para seus membros que não estão listados; senão, **Member** (restrito) ou **Stranger** (aberto). Um comando ou botão recusado recebe uma linha simples: "Isto não está disponível para você. Fale com o dono do bot."

Após a atualização que trouxe os papéis, todos os que já estavam na lista mantêm **Full access**, então nada muda até você decidir o contrário; o painel pede que você revise os papéis deles uma vez.

<p align="center">
  <img src="docs/images/bridge-roles.png" alt="A seção Roles do editor de ponte: Full access, Member e Stranger, com Member aberto para mostrar as suas caixas de permissão e o prompt extra para o bot do Orca" width="420">
</p>

### Usar o bot em um grupo

Os grupos vêm desligados em uma ponte nova. Escolha por ponte na aba Configuração → **Editar** da ponte → **Grupos (Groups)**. Cada opção diz o que o bot lê e quando responde. "Chamado" significa uma menção `@yourbot`, uma resposta a uma das mensagens do bot ou um comando para ele (`/help@yourbot`).

| Opção | Lê | Responde |
|---|---|---|
| **Desligado (Off)** | nada; ele sai de qualquer grupo em que for adicionado (a aba Logs avisa) | nunca |
| **Responde quando chamado (Answers when called)** | só as mensagens que o chamam; as outras mensagens nunca chegam ao bot do Orca | cada mensagem que o chama |
| **Acompanha a conversa, responde quando chamado (Follows the conversation, answers when called)** | todas as mensagens, como contexto | só quando chamado |
| **Acompanha a conversa, participa quando for útil (Follows the conversation, joins in when useful)** | todas as mensagens | quando chamado, e por conta própria quando claramente pode ajudar; senão, fica em silêncio (`NO_REPLY`) |
| **Aprende com a conversa, nunca responde (Learns from the conversation, never answers)** | todas as mensagens, salvas e enviadas ao bot do Orca em lotes para aprender como diz o seu `SOUL.md` | nunca, nem quando chamado |

**Aprende com a conversa, nunca responde** não publica nada no grupo: nem resposta, nem indicador de digitação, nem linha de "trabalhando", nem linha de erro. Uma `@mention` ou uma resposta ao bot é lida como qualquer outra linha. Os comandos para o bot não são executados e não chegam ao bot do Orca; os botões de mensagens antigas do bot no grupo não fazem nada. A sincronização do lado do Orca ignora o chat do grupo (os chats privados continuam sincronizando). O que o bot aprende, e onde guarda, fica a critério do `SOUL.md` do bot do Orca.

**Anexos em respostas.** Em um grupo, quando você menciona o bot com `@` em uma resposta a uma mensagem que tem um documento (PDF, planilha…), uma foto, um vídeo ou uma mensagem de voz ou áudio, e quem enviou essa mensagem é administrador do grupo (criador ou administrador, verificado no Telegram), o bot baixa esse anexo e o entrega ao bot do Orca como se você mesmo o tivesse enviado: arquivos, fotos e vídeos até o limite de 20 MB dos bots do Telegram, e voz e áudio transcritos como qualquer mensagem de voz. Nos demais casos o bot do Orca recebe só o rótulo de sempre, como `[file: report.pdf]`: mensagem de um membro comum, administrador anônimo, encaminhamento, mensagem do próprio bot, arquivo acima de 20 MB ou verificação de administrador que falhou. As verificações de administrador ficam guardadas por 5 minutos e **Tentar de novo** não baixa o anexo outra vez. Conversas privadas não mudam: os anexos que você envia lá já vão direto ao bot. Exige um modo em que o bot responde quando chamado, então não faz nada em **Aprende com a conversa, nunca responde**.

No modo de aprendizado, a ponte não envia cada mensagem por conta própria. Ela salva as mensagens de cada grupo em um arquivo neste computador (`~/.orca-telegram-bridge/learning/<bridge id>/<group id>.txt`), então uma reinicialização não perde nenhuma. No intervalo definido em **Enviar o que aprendeu a cada (horas) / Send what it learned every (hours)** (mostrado sob esta opção; de 1 a 168 horas, padrão 6), ela envia o arquivo de cada grupo ao bot do Orca em uma só mensagem. Quando isso funciona, o arquivo é esvaziado e o chat do Orca do grupo é reiniciado, então o próximo lote começa um chat novo: o bot do Orca guarda só o que ele anotou (por exemplo no `MEMORY.md`). Quando falha, as mensagens permanecem e vão com o próximo lote. Um grupo sem mensagens novas não envia nada. Para enviá-las antes do prazo, abra o editor da ponte e clique em **Enviar agora (Send now)** sob esse campo (mostrado depois que o modo de aprendizado é salvo). Ele envia do mesmo modo o que cada grupo salvou até agora e reinicia a contagem; sem nada salvo, ele avisa e não envia nada. Imagens, arquivos, vídeos e mensagens de voz são salvos como uma marca (`[image]`, `[file: name]`, `[video: name]`, `[voice message]`) com a legenda; o conteúdo deles não é enviado.

A menção é removida antes de o texto ir ao bot do Orca. Com as duas opções **Acompanha a conversa (Follows the conversation)**, cada mensagem do grupo inicia uma rodada do bot do Orca, então um grupo movimentado custa mais (o modo de aprendizado custa uma rodada por grupo por lote). As mensagens que não chamam o bot nunca recebem indicador de digitação nem linha de erro no grupo; os problemas vão para a aba Logs. Estas opções só funcionam com **Somente estas pessoas e grupos**; enquanto a ponte está aberta a todos, o bot lê apenas as mensagens que o chamam (e nada no modo de aprendizado), para que desconhecidos em um grupo movimentado não consigam iniciar uma execução do Orca a cada linha.

Uma ponte atualizada da versão 0.4.0 ou anterior começa com **Responde quando chamado**, o comportamento que tinha antes. Uma ponte que usava **All messages** e foi salva pela última vez antes da 0.8.0 começa com **Acompanha a conversa, participa quando for útil**, então continua respondendo no grupo. Uma ponte salva na 0.8.0 mantém a opção de resposta que salvou então.

**Publicar uma linha no grupo quando alguém alterar o chat compartilhado, a sincronização ou executar uma automação (Post a line in the group when someone changes its shared chat, sync or runs an automation)** (abaixo das opções, desligado por padrão) avisa todos no grupo, por exemplo "@joao started a new chat". Veja [Trilha de auditoria](#trilha-de-auditoria).

<p align="center">
  <img src="docs/images/bridge-editor-groups.png" alt="A parte de baixo do editor de ponte: as quatro opções de Groups, o interruptor de aviso no grupo, Features (mensagens de voz, provedor e chave de transcrição, sincronização do lado do Orca) e a seção Advanced aberta com idioma de resposta, tempo limite de resposta, proxy HTTP e modelo de transcrição" width="420">
</p>

O Telegram decide duas coisas que o plugin não pode mudar. Configure-as para o bot no `@BotFather`; depois que o bot se conectou uma vez, o editor da ponte avisa em **Grupos** quando uma delas bloqueia a opção que você escolheu:

- **Allow Groups?** (`/setjoingroups`): precisa estar ativado, ou o Telegram se recusa a adicionar o bot a um grupo.
- **Privacy mode** (`/setprivacy`; [Telegram: privacy mode](https://core.telegram.org/bots/features#privacy-mode)): ligado por padrão. Enquanto está ligado, o bot recebe apenas as mensagens destinadas a ele, como comandos endereçados a ele e respostas às suas próprias mensagens: as opções **Acompanha a conversa** não funcionam, e **Aprende com a conversa (Learns from the conversation)** não recebe nenhuma mensagem comum do grupo (ele não executa comandos e nunca publica). Escolha **Disable**, depois remova o bot do grupo e adicione-o de novo; o Telegram só aplica a mudança então. Um bot que é administrador do grupo recebe todas as mensagens de qualquer modo.

Depois:

1. Adicione o bot ao grupo no Telegram (menu do grupo → **Add members**).
2. Converse com ele como a opção de **Grupos** permitir.
3. Para restringir o acesso a este grupo, adicione o ID do grupo em **Somente estas pessoas e grupos**. Quando o bot é adicionado a um grupo, a aba **Logs** mostra o ID dele: `Added to group -100… (<title>): the bot is a member.`, com um aviso de privacidade quando o modo de privacidade impede que as mensagens cheguem a ele. O ID também aparece na aba **Chats** (`TG -100… -> …`) depois que o bot trata uma mensagem ali. No modo restrito, uma mensagem de grupo bloqueada também o registra: `Blocked unauthorized Telegram user <ID> (…) in group -100…`.

Em um grupo, todos veem as respostas do bot e o grupo inteiro compartilha um único chat do Orca: `/new`, `/bind` e `/home` o mudam para todos nesse grupo.

## Mensagens de voz

Os bots do Orca executam CLIs de agentes que leem texto, então o plugin transcreve as mensagens de voz primeiro. Ative por ponte na aba Configuração (Setup) → **Editar (Edit)** da ponte:

1. Ligue **Mensagens de voz (Voice messages)**.
2. Escolha o **Provedor de transcrição (Transcription provider)**:
   - **OpenRouter**: uma chave para vários modelos de fala para texto; modelo padrão `openai/whisper-large-v3`. Chave em [openrouter.ai/keys](https://openrouter.ai/keys).
   - **OpenAI**: modelo padrão `gpt-transcribe`. Chave em [platform.openai.com/api-keys](https://platform.openai.com/api-keys).
   - **Custom (OpenAI-compatible)**: qualquer servidor que aceite `POST /audio/transcriptions`, por exemplo um `audiocpp_server` local do [audio.cpp](https://github.com/0xShug0/audio.cpp). Digite a **URL base do servidor (Server base URL)** (`http://127.0.0.1:8080/v1`, sem usuário nem senha). O **Modelo de transcrição (Transcription model)** é o ID do modelo nesse servidor; alguns, como o audio.cpp, o exigem. A chave de API é opcional.
3. Opcional, para OpenRouter e OpenAI: outro **Modelo de transcrição (Transcription model)**, em **Avançado (Advanced)**. Deixe vazio para o padrão.
4. Cole a **Chave de API da transcrição (Transcription API key)** e clique em **Salvar (Save)**. O Orca a guarda criptografada, como o token do bot. Mudar para **Custom** ou sair dele, ou trocar para um servidor próprio com outro endereço, apaga a chave salva, a menos que você digite uma nova.

Depois disso, uma mensagem de voz, ou um arquivo de áudio (mp3, m4a, ogg, wav, flac, webm), chega ao bot do Orca como `[Voice message, transcribed] <text>`, depois da legenda se houver. O bot responde ao texto; a transcrição não é publicada de volta no Telegram e nunca é escrita nos logs.

- O áudio vai para o provedor escolhido. OpenRouter e OpenAI cobram por minuto de áudio. Arquivos acima de 20 MB são recusados: o Telegram não deixa um bot baixar arquivos maiores.
- OpenAI e OpenRouter aceitam o OGG/Opus que o Telegram envia. Alguns servidores próprios só aceitam WAV: quando um servidor Custom recusa um arquivo (HTTP 400, 415 ou 422), a ponte o converte para WAV com o ffmpeg e envia mais uma vez. Assim, com um servidor desses, cada mensagem de voz é primeiro recusada e depois reenviada. Isso precisa do ffmpeg no computador que roda o Orca e vale para até uns 13 minutos de áudio (25 MB em WAV).
- O proxy HTTP da ponte, quando definido, também é usado na transcrição, exceto com um servidor Custom de URL `http://`. Com `http://` para outra máquina, o áudio e a chave trafegam sem criptografia.
- Com **Mensagens de voz** desligado, ou ligado sem chave (o **Custom** não precisa), o remetente recebe uma resposta curta dizendo que as mensagens de voz não estão ativadas para este bot.
- Se a transcrição falhar, o remetente recebe uma resposta curta com o motivo, e a aba Logs tem os detalhes.

## Imagens e arquivos do bot do Orca

Um bot do Orca só consegue responder em texto, então o plugin lhe dá uma convenção: para enviar uma imagem ou um arquivo, o bot o escreve em uma linha própria como

```markdown
![CPU usage, last hour](/path/to/cpu.png)
```

O caminho é um caminho absoluto no computador que roda o Orca (`/home/…`, `C:\…`, `file://…` e `~/…` funcionam), ou um link https.

O plugin avisa o bot do Orca disso em toda mensagem, tira essas linhas da resposta, envia o texto e depois envia cada arquivo com a sua legenda. Funciona para respostas diretas e para a [sincronização Orca → Telegram](#recursos).

<p align="center">
  <img src="docs/images/outbound-image-telegram.png" alt="A resposta do bot do Orca em um chat do Telegram, um resumo curto de CPU seguido de um gráfico de linhas do uso de CPU na última hora, com a legenda &quot;CPU usage, last hour&quot;" width="420">
</p>

- **Imagens** (PNG, JPEG, GIF, WEBP) vão como fotos. O plugin verifica o conteúdo do arquivo, não só a extensão. Uma foto que o Telegram recusa (grande ou longa demais) vai de novo como arquivo.
- **Documentos**: PDF, CSV, TSV, TXT, MD, XLSX, XLS, DOCX, DOC, PPTX, PPT, ODT, ODS, ODP.
- **Links https** para imagens ou documentos: o próprio Telegram os baixa, então nada sai do seu computador.
- Limites do Telegram: fotos até 10 MB (5 MB por link), documentos até 50 MB (20 MB por link).
- Um arquivo ausente, grande demais ou não permitido não é enviado; o chat recebe uma linha curta com o nome do arquivo (nunca o caminho completo) e o motivo.

**Os arquivos do seu computador só são enviados quando a ponte está restrita** a [Somente estas pessoas e grupos (Only these people and groups)](#quem-pode-falar-com-o-bot). Enquanto o bot está aberto a todos, uma referência a arquivo recebe uma linha curta de "only when restricted", para que um desconhecido não consiga pedir seus arquivos ao bot; os links https continuam funcionando. A mesma regra já vale para a sincronização Orca → Telegram e para as opções de grupo **Acompanha a conversa (Follows the conversation)**.

Mesmo quando restrito, o bot do Orca lê os arquivos com os seus direitos, e uma pessoa permitida pode pedir um a ele. O plugin sempre recusa arquivos em pastas de credenciais (`.ssh`, `.gnupg`, `.aws`, `.azure`, `.kube`, `.docker`, `.config/gcloud`) e arquivos `.env`, mesmo por atalho ou link, e envia apenas os tipos de imagem e documento acima. Permita só pessoas de confiança se o bot enxerga documentos privados.

## Tarefas

`/tasks` (aliases `/items`, `/todo`) mostra as tarefas do bot do Orca ao qual este chat está vinculado. Funciona igual no privado e em grupos.

- **Categorias.** Uma mensagem com um botão por categoria e sua contagem: Precisa de você, Em andamento, Aguardando, Planejadas, Encerradas.
- **Lista.** Toque numa categoria: as tarefas, 5 por página, com `‹` `›` para paginar e Voltar. Toque no botão `#N` de uma tarefa para abri-la.
- **Detalhe.** A linha do tempo da tarefa (comentários, mudanças de status, edições, e quando cada worker vinculado começou e terminou, com seu resultado em uma linha), `‹ anteriores` / `recentes ›`, Atualizar e Voltar.
- **Responder uma pergunta.** Se a tarefa tem uma pergunta pendente com opções, toque numa opção e confirme. A ponte verifica que a pergunta ainda é a mesma e avisa o bot do Orca no chat para registrá-la.
- **Done e Cancel.** As tarefas abertas têm os dois botões. Cada um pede confirmação no Telegram antes; depois de confirmar, a ponte avisa o bot do Orca no chat e o bot encerra a tarefa por conta própria, então não é instantâneo: a tela diz "Enviado ao bot" e a lista mostra a tarefa como encerrada quando o bot já fez isso. Se o bot não puder encerrá-la (por exemplo, há um PR aberto, um worker ativo ou uma espera ativa vinculados), ele avisa no chat; nada é forçado.

<p align="center">
  <img src="docs/images/tasks-categories.png" alt="/tasks: as categorias com suas contagens" width="260">
  <img src="docs/images/tasks-list.png" alt="/tasks: a lista de tarefas de uma categoria, com um botão #N por tarefa" width="260">
  <img src="docs/images/tasks-detail.png" alt="Detalhe de uma tarefa: tabela de atividade, a pergunta pendente com botões de opção, Done e Cancel" width="260">
</p>

As capturas de tela mostram a interface em inglês; o bot responde no idioma de cada chat.

**Quem pode usar.** Papéis com a permissão **/tasks**: Full access e Member a têm por padrão, Stranger nunca. **Done** e **Cancel** exigem a permissão separada **/tasks: concluir ou cancelar tarefas (Done, Cancel)** (mesmos padrões). Configure ambas na aba Configuração → **Editar** da ponte → **Papéis (Roles)**. Num grupo, todos que podem usar o bot ali com esse papel veem os títulos das tarefas; desmarque **/tasks** no papel ou grupo que não deve vê-los.

**Como é enviado.** As telas usam mensagens ricas do Telegram (`sendRichMessage` / `editMessageText` com `rich_message`, Bot API 10.3+): tabelas de verdade, até 32768 caracteres. Se o Telegram não aceitar uma, a mesma tela vai como mensagem simples com os botões embaixo, e o log avisa uma vez. Ids internos nunca aparecem e segredos são ocultados.

**Limites.** Snooze (adiar) não está disponível: a CLI do Orca não tem comando para isso. Mais em `specs/SPEC-tasks.md`, `SPEC-task-detail.md`, `SPEC-task-actions.md`, `SPEC-rich-message.md` e `SPEC-rich-buttons.md`.

## Respostas longas e erros

- **Linha de trabalhando (Working line)**: quando o bot do Orca demora mais de 20 segundos, o chat recebe uma mensagem "⏳ Trabalhando… 20s" que vai contando (editada, não repetida). Ela é removida assim que a resposta, ou nada (`NO_REPLY`), volta. As linhas do grupo que não chamaram o bot nunca recebem uma.
- **Erros simples**: uma resposta com falha é uma linha no idioma do chat, sem texto técnico: o bot ainda está trabalhando e passou do tempo de espera, o Orca não pôde ser alcançado no computador, ou algo deu errado. A causa técnica fica na aba **Logs**.
- **[Details]**: em um chat privado, as pessoas cujo papel tem **Ver detalhes de erros (See error details)** podem ver a causa técnica (tokens mascarados).
- **[Try again]**: aparece só quando a mensagem certamente nunca chegou ao bot do Orca (o comando do Orca nem chegou a iniciar). O Orca não consegue cancelar uma resposta em andamento, então depois de um tempo esgotado ou de qualquer falha posterior não há Try again: a primeira execução ainda pode estar rodando, e uma segunda poderia repetir uma ação. Só quem enviou a mensagem pode tocar nele, dentro de 30 minutos.

## Comandos do Telegram

Cada comando precisa da sua permissão no [papel](#papéis) de quem envia; o `/help` sempre funciona e lista só os comandos que o papel permite.

| Comando | Descrição | Permissão do papel |
| --- | --- | --- |
| `/help` | Mostra o bot do Orca atual, o chat, o estado da sincronização e os comandos que você pode usar | sempre |
| `/new` | Reinicia o vínculo deste chat e começa um chat novo do Orca | `/new` em privado, ou em grupos |
| `/home` | Vincula este chat ao Home Chat do bot do Orca | `/home` em privado, ou em grupos |
| `/bots` | Lista os bots do Orca neste computador | `/bots` |
| `/use <name>` | Diz a qual bot do Orca este bot do Telegram está fixado (não dá para trocar pelo Telegram) | `/bots` |
| `/chats` | Lista os chats recentes do Orca com botões inline de bind / new / home | `/chats` e `/bind` em privado, ou em grupos |
| `/bind <chatId>` | Vincula este chat a um chat existente do Orca | `/chats` e `/bind` em privado, ou em grupos |
| `/rename <title>` | Renomeia o chat do Orca vinculado | `/rename` |
| `/sync [on\|off]` | Alterna ou define a sincronização Orca → Telegram | `/sync` |
| `/automations` | Lista as automações do Orca que o seu papel pode executar, com botões Run | `/automations` (os botões precisam de `/run`) |
| `/tasks` | Navega pelas tarefas do bot do Orca por status (aliases `/items`, `/todo`): toque numa categoria e use `‹` `›` para paginar e Voltar | `/tasks` (Full access e Member por padrão; todos com essa permissão veem o mesmo: listas numeradas com a pergunta do que precisa de você e o detalhe de cada tarefa) |
| `/run <id>` | Executa uma automação do Orca agora | `/run` (todas, ou só as automações escolhidas para o papel) |
| `/status` | Mostra o estado do bot do Telegram, do bot do Orca, do chat, da sincronização e do polling | `/status` |

## Trilha de auditoria

A aba **Auditoria (Audit)** (ao lado de Logs) responde "quem fez o quê, e quando": ela acompanha o bot selecionado como Chats e Logs.

- **Pelo Telegram**: `/run` e botões Run (com o nome da automação), `/sync`, `/new`, `/home`, `/bind`, vínculos de `/chats` e `/rename`, os botões [Try again] e [Details], e todo comando, botão ou mensagem que um papel recusou. Cada entrada tem a hora, a pessoa (ID do Telegram e @username), o chat, o papel e o resultado (feito ou recusado).
- **Pelo painel**: mudanças em quem pode falar, papéis e atribuições, o token do bot (apenas que mudou, nunca o valor), **Permitir (Allow)**, e pontes adicionadas ou removidas.
- **Nunca registrado**: texto de mensagens, títulos de chats, tokens, chaves ou prompts de papéis.
- Filtre por **Ação (Action)** e **Resultado (Result)**, e use **Exportar (Export)** para obter um arquivo CSV. As entradas são guardadas por 90 dias, no máximo 2.000 entre as pontes, e permanecem depois que uma ponte é removida.
- **Aviso no grupo** (**Editar (Edit)** → **Grupos (Groups)**, desligado por padrão): um grupo recebe uma linha quando alguém muda o chat compartilhado ou a sincronização dele, ou executa uma automação, por exemplo "@joao started a new chat".

## Depuração

<p align="center">
  <img src="docs/images/logs-certificate-error.png" alt="A aba Logs com dois avisos: mensagens de voz não transcritas porque a requisição ao OpenRouter falhou com um erro de certificado autoassinado" width="420">
</p>

A aba **Logs** responde "o que deu errado"; a aba **Auditoria (Audit)** responde "quem fez o quê" (veja [Trilha de auditoria](#trilha-de-auditoria)).

- A aba **Logs** lista as 40 entradas mais recentes de até 200 armazenadas. Filtre por nível (Todos os níveis, Erros, Avisos e erros, Somente depuração; em inglês: All levels, Errors, Warnings and errors, Debug only). As entradas com detalhes se expandem para mostrar o contexto do erro: argumentos da CLI do Orca, código de saída e stderr; método do Telegram, status HTTP e descrição; ids de chat, tempos e o topo da pilha.
- Ligue **Log de depuração (Debug logging)** na aba Logs (ou a configuração `debugLogging`, desligada por padrão) para registrar também entradas `debug`: chamadas ao Telegram e à CLI do Orca com tempos, início/fim de despacho, ciclos de sincronização que encaminham algo, mudanças de configuração (só nomes de campos), início/parada/espera do laço de polling e erros que antes eram ignorados. Desligue de novo quando terminar; erros e avisos mantêm seus detalhes de qualquer modo.
- Erro `self-signed certificate in certificate chain`? Veja [Solução de problemas](#self-signed-certificate-in-certificate-chain).
- Toda mensagem e todo detalhe é ocultado: o token do bot e qualquer padrão `bot<digits>:<secret>` viram `bot<redacted>`. O texto das mensagens de usuários e bots nunca é registrado, só tamanhos e ids.
- Para um relatório de bug, clique em **Exportar logs (Export logs)**. Ele salva um arquivo de texto com um cabeçalho de diagnóstico (versão do plugin, plataforma, versão do Node, caminho resolvido da CLI `orca`, estado, configuração sem o token, contagem de bots e vínculos) e todas as entradas armazenadas com seus detalhes.

## Solução de problemas

### `self-signed certificate in certificate chain`

**O que significa.** A aba Logs o mostra como aviso (captura de tela em [Depuração](#depuração)). Algo entre o seu computador e o serviço reassina o HTTPS com um certificado próprio: a verificação HTTPS do antivírus (Kaspersky, ESET, Avast, Bitdefender…), uma VPN ou um proxy corporativo. O seu sistema operacional (Windows, macOS ou Linux) confia nesse certificado, então o navegador funciona, mas o runtime Node dentro do Orca tem a sua própria lista de certificados e o recusa. O verificador pode escolher só alguns sites; com o Kaspersky no Windows vimos `openrouter.ai` interceptado enquanto `api.telegram.org` e `api.openai.com` não eram.

**O que o plugin faz.**

- A **transcrição de voz** (OpenRouter, OpenAI e servidores Custom com HTTPS) confia no repositório de certificados do seu sistema operacional (Windows, macOS ou Linux), além do do Node, como um navegador, então funciona através do verificador. A chave de API de transcrição passa então pelo verificador.
- O **Telegram** mantém de propósito só a lista própria do Node, porque toda requisição ao Telegram leva o token do bot. Se o verificador intercepta `api.telegram.org`, a ponte para com este erro em vez de entregar o token ao verificador.

**Contorno: exclua os hosts da verificação HTTPS.** Isso conserta o Telegram e também mantém a chave de transcrição fora do verificador. Exclua:

```text
api.telegram.org
openrouter.ai
api.openai.com
```

No **Kaspersky** Standard, Plus ou Premium ([Kaspersky: encrypted connections settings](https://support.kaspersky.com/kaspersky-for-windows/21.28/157530)):

1. Abra o Kaspersky e clique em **Settings** (a engrenagem na parte de baixo).
2. Vá em **Security settings** e clique em **Network settings** no bloco **Advanced settings**.
3. Abra **Encrypted connections scan** e clique em **Configure trusted addresses**.
4. Clique em **Add**, digite `api.telegram.org` e clique em **Add**. Repita para `openrouter.ai` e `api.openai.com`.

Outros antivírus chamam a mesma configuração de verificação HTTPS, filtragem SSL/TLS ou exclusões da proteção web. Atrás de um proxy corporativo, peça à TI para excluir estes hosts da inspeção TLS.

Depois envie de novo a mensagem de texto ou de voz no Telegram. A aba Logs mostra o resultado.

### As requisições ao Telegram dão timeout em uma ponte

**Sintoma.** Toda requisição ao Telegram de uma ponte (`getMe`, `getUpdates`) dá timeout na aba Logs, enquanto as outras pontes continuam funcionando.

**Descubra onde falha.** No mesmo computador, pergunte ao Telegram diretamente, primeiro com um token inventado e depois com o token da ponte. Em um terminal (macOS, Linux ou Git Bash no Windows), o `read -rs` recebe o token sem exibi-lo nem gravá-lo no histórico do shell; cole-o e pressione Enter:

```sh
curl -sS -m 40 -w "\nhttp=%{http_code} total=%{time_total}s\n" https://api.telegram.org/bot123456:fake/getMe
read -rs TOKEN
curl -sS -m 40 -w "\nhttp=%{http_code} total=%{time_total}s\n" "https://api.telegram.org/bot$TOKEN/getMe"
unset TOKEN
```

- **Os dois respondem rápido** (`401` para o inventado, `200` para o seu): o caminho funciona agora; reinicie a ponte com o interruptor **Ativo (Active)** e confira a aba Logs.
- **O inventado responde rápido, o seu falha** (por exemplo `502 Bad Gateway` após cerca de 16 segundos): a rede alcança o Telegram, mas a resposta do Telegram para esse bot falha. Outras pessoas relataram isso para bots isolados em [tdlib/telegram-bot-api](https://github.com/tdlib/telegram-bot-api/issues), onde se resolveu do lado do Telegram e um token novo para o mesmo bot não ajudou. Você pode esperar, ou criar um bot novo com o `@BotFather` (`/newbot`) e colar o token dele no editor da ponte; as pessoas então precisam abrir o bot novo, e os grupos precisam adicioná-lo de novo. Quando o bot antigo voltar a responder, o Telegram entrega de uma vez as mensagens enviadas enquanto ele estava fora do ar.
- **Os dois falham ou travam**: o problema está entre este computador e o Telegram (rede, proxy, VPN ou antivírus); veja a entrada acima e a configuração de proxy HTTP da ponte.

Nunca cole um token de bot em um chat ou em um relatório de bug; se colou, revogue-o no `@BotFather` (`/mybots` → o bot → **API Token** → **Revoke current token**) e cole o novo no editor.

## Desenvolvimento e lançamento

Para trabalhar no código, use a [instalação por clone local](#por-um-clone-local-desenvolvimento). O [PUBLISHING.md](./PUBLISHING.md) é o roteiro completo: a auditoria pré-lançamento, as verificações (`orca plugin validate`, `test`, `check`, `release-entry`), a criação de tag de um lançamento `vX.Y.Z` e o status da listagem no catálogo.

## Licença

[MIT](./LICENSE)
