# ALL — aplicativo organizador

Projeto inicial do ALL em React Native + Expo, preparado para Android e com identificador de pacote definido como `com.werneck.all`.

## Estado desta entrega

Esta é uma **base MVP inicial**, não uma versão comercial pronta para publicação. Ela permite testar o fluxo principal de cadastro e organização de itens.

### Funcionalidades já presentes
- Tela inicial com quantidade de itens e próximos prazos.
- Cadastro, edição e exclusão de itens.
- Nome, categoria, quantidade, unidade, localização física, data e observações.
- Busca simples.
- Agrupamento básico por categoria.
- Calendário mensal com marcação de datas.
- Persistência local no aparelho.
- Seleção de imagem da galeria e captura pela câmera.
- Identidade visual em roxo.

### Ainda precisa ser desenvolvido antes de uma publicação comercial
- Pastas e subpastas hierárquicas completas.
- Vários tipos de datas por registro e lembretes/notificações testados.
- Biblioteca de imagens independente e reutilizável.
- Campos personalizados.
- Exportação PDF.
- Compartilhamento por cópias independentes.
- Assinatura e período de teste.
- Testes em aparelhos reais, acessibilidade, privacidade e revisão de segurança.

## Identificadores
- Android applicationId: `com.werneck.all`
- iOS bundleIdentifier: `com.werneck.all`

## Estrutura
- `App.js`: ponto de entrada e composição da interface inicial.
- `src/components/Field.js`: componente reutilizável de campo de formulário.
- `src/components/Header.js`: cabeçalho reutilizável das telas.
- `src/components/ItemCard.js`: cartão reutilizável de item.
- `src/domain/item.js`: criação, validação de data e ordenação de itens.
- `src/storage/itemStorage.js`: persistência local isolada em AsyncStorage.
- `src/services/imagePicker.js`: permissões e seleção/captura de imagens.
- `src/theme/colors.js`: tokens centrais da identidade visual.
- `app.json`: configuração Expo e identificadores das lojas.
- `package.json`: dependências e comandos.
- `eas.json`: perfis de compilação na nuvem.
- `babel.config.js`: configuração Babel.

## Desenvolvimento e compilação na nuvem
O projeto pode ser compilado pelo Expo Application Services (EAS Build), sem instalar Android Studio no computador local. A conta Expo e a configuração de credenciais de assinatura serão necessárias.

Comandos para um ambiente Node/Expo:
```bash
npm install
npx expo start
```

Para compilar o AAB de produção:
```bash
npx eas-cli login
npx eas-cli build --platform android --profile production
```

O EAS solicitará a configuração inicial e das credenciais Android. Não compartilhe senhas, tokens ou chaves privadas no repositório.

## Observação
A configuração `com.werneck.all` foi definida conforme o identificador informado pelo proprietário do app na Google Play Console. A geração do AAB ainda não foi executada nem verificada.

### Telas principais

As quatro telas principais foram extraídas de `App.js` para componentes independentes em `src/screens/`:

- `HomeScreen.js`: resumo inicial, próximos compromissos e atalhos.
- `ItemsScreen.js`: busca e listagem de itens.
- `FoldersScreen.js`: agrupamento visual por categoria e acesso à listagem filtrada.
- `CalendarScreen.js`: navegação mensal e datas cadastradas.

O componente raiz mantém o estado, persistência, navegação inferior e modal de cadastro/edição; as telas recebem dados e ações por props. Essa separação é estrutural e preserva a interface atual, sem antecipar módulos ainda não implementados.

### Serviço de operações dos itens

`src/services/itemService.js` centraliza operações puras reutilizáveis:

- `filterItems`: pesquisa por nome, categoria e localização.
- `upsertItem`: inclui ou atualiza um item sem duplicar seu identificador.
- `removeItemById`: remove um registro pelo identificador.

O serviço não acessa armazenamento nem depende de componentes React Native. A persistência continua isolada em `src/storage/itemStorage.js`.

### Base de dados para organizações, pastas e múltiplas datas

A camada de domínio foi ampliada sem trocar a chave nem o formato geral do armazenamento de itens existente:

- `src/domain/organization.js`: organizações Pessoal/Familiar e Comercial, normalização e limites locais de criação (2 no Básico; 7 no Upgrade).
- `src/domain/folder.js`: pastas hierárquicas por `parentId`, vinculadas a uma organização e com referências aos IDs dos itens.
- `src/domain/dateEntry.js`: datas múltiplas por item, tipos Validade, Garantia, Reposição, Compromisso e Personalizado, além de lembrete, recorrência e conclusão.
- `src/services/organizationService.js`: consulta e operações de organizações.
- `src/services/folderService.js`: associação de um item a várias pastas sem duplicar seu registro.
- `src/storage/organizationStorage.js` e `src/storage/folderStorage.js`: persistência local separada para organizações e pastas.
- `src/domain/item.js`: normalização dos itens antigos, com organização padrão Pessoal/Familiar, referências de pastas e suporte ao campo `dates[]`.
- `src/storage/itemStorage.js`: mantém a chave `@all/items/v1` e normaliza os registros ao carregar/salvar, preservando o campo antigo `date` para compatibilidade.

Itens existentes com uma única data continuam sendo interpretados como uma entrada de data do tipo Validade. O calendário agora consulta todas as entradas de data. A interface de gerenciamento de organizações, pastas hierárquicas e múltiplas datas ainda será implementada em etapas próprias; esta entrega prepara as regras e a persistência, sem apresentar controles que ainda não existem.

### Seletor e isolamento por organização

A navegação principal agora permite alternar entre as organizações disponíveis:

- O seletor identifica a organização ativa e apresenta Pessoal/Familiar e Comercial.
- A Home, a busca/listagem, as pastas por categoria e o calendário recebem somente itens da organização ativa.
- Novos itens recebem automaticamente o ID da organização selecionada.
- Itens antigos, sem `organizationId`, permanecem associados à organização Pessoal/Familiar por compatibilidade.
- A lista de organizações é persistida localmente em `@all/organizations/v1`, e a última seleção em `@all/active-organization/v1`; os itens continuam em `@all/items/v1`.

A tela de seleção é funcional, mas o fluxo de criação/edição de organizações adicionais, convites, participantes e permissões ainda não foi ligado à interface. A separação atual é local ao aparelho; não representa ainda sincronização entre dispositivos ou compartilhamento na nuvem.

### Pastas reais e datas múltiplas na interface

A tela Pastas deixou de usar categorias como substitutas de pastas e agora permite:

- Criar pastas e subpastas dentro da organização ativa.
- Entrar em uma pasta e voltar ao nível anterior.
- Associar itens existentes a uma pasta e removê-los dela.
- Manter o mesmo item em várias pastas por referência de ID, sem duplicar o cadastro.
- Limpar referências de pastas quando um item é excluído.

O formulário de itens agora permite cadastrar várias datas no mesmo registro, selecionando o tipo Validade, Garantia, Reposição, Compromisso ou Personalizado. Datas personalizadas aceitam um rótulo próprio. A primeira data preenchida também é mantida no campo legado `date` para compatibilidade com componentes e dados anteriores; os registros completos ficam em `dates[]`.

A tela de cartões apresenta a data principal e seu tipo. O calendário considera todas as entradas de data, incluindo ocorrências recorrentes. Os lembretes locais e a recorrência foram conectados em etapas posteriores e ainda precisam de validação em dispositivos.

O calendário foi evoluído para trabalhar com eventos individuais de cada entrada em `dates[]`:

- As datas são agrupadas por dia e exibidas na agenda da data selecionada.
- Cada tipo de data possui uma cor própria e uma legenda no calendário mensal.
- É possível concluir e reabrir uma entrada de data; o estado `completed` é salvo junto ao item no armazenamento local.
- Eventos únicos concluídos ficam visualmente mais claros. Entradas com recorrência informada mantêm a cor normal, conforme a regra visual aprovada.
- A navegação entre meses posiciona a seleção no primeiro dia do mês aberto.

A conclusão de eventos, a expansão das próximas ocorrências recorrentes e o agendamento de notificações locais estão conectados. O comportamento de permissões, canais, horários e regras de antecedência ainda precisa ser validado em aparelhos Android/iOS antes de considerar o módulo pronto para publicação.

Também foi corrigida a validação do formato ISO `AAAA-MM-DD`, que agora reconhece corretamente dígitos e continua verificando se o dia existe no calendário.

### Lembretes e notificações locais

O formulário de cada entrada de data permite ativar um lembrete independente:

- Horário configurável no formato de 24 horas, com padrão inicial de 09:00.
- Antecedência configurável: no dia, 1, 3 ou 7 dias antes.
- A permissão do sistema é solicitada somente quando o usuário salva um item com pelo menos um lembrete ativado.
- No Android, o ALL cria o canal de notificações `Lembretes do ALL`; no iOS, utiliza a autorização nativa, incluindo autorização provisória.
- Ao editar um item, os avisos anteriores daquele item são cancelados e recalculados. Desativar lembretes, concluir uma ocorrência ou excluir o item também provoca a sincronização/cancelamento dos avisos correspondentes.
- Datas passadas não geram notificações retroativas. Para recorrências com data final, nenhuma ocorrência posterior ao limite é agendada.
- As operações de agendamento e cancelamento são serializadas para evitar que atualizações simultâneas do mesmo conjunto de itens concorram entre si.
- O serviço mantém um teto conservador de 60 notificações pendentes no aparelho, considerando o limite operacional do iOS. O planejamento é global: reúne os lembretes de todos os itens e prioriza os avisos com data/hora mais próxima, evitando que uma série recorrente antiga ocupe as vagas antes de compromissos mais urgentes.
- Ao salvar, editar, excluir ou concluir uma ocorrência, o ALL recalcula o conjunto de notificações de todos os itens. Ao voltar ao primeiro plano, também reconstrói o agendamento global. Se o limite for atingido, os avisos mais próximos recebem prioridade; o item continua salvo e o aplicativo informa quando algum aviso daquele item ficou sem vaga.
- Falhas de agendamento são tratadas por ocorrência: uma falha isolada não interrompe automaticamente as tentativas dos demais avisos.

O agendamento é local ao aparelho e não utiliza servidor, push remoto ou armazenamento de fotos na nuvem. No Android, a entrega no horário exato pode depender das regras de economia de bateria e permissões especiais do sistema; o ALL não solicita permissão de alarme exato nesta etapa. O comportamento e os limites precisam ser validados em aparelhos Android e iOS antes de considerar o módulo pronto para publicação.

### Recorrência de datas e histórico de ocorrências

As entradas de data agora aceitam repetição diária, semanal, mensal ou anual:

- A data inicial define o primeiro evento; a frequência cria as ocorrências seguintes sem duplicar itens ou entradas.
- É possível definir uma data final opcional. Sem data final, a recorrência permanece ativa até ser desativada.
- O calendário mensal expande as ocorrências apenas para o mês exibido, inclusive quando a série começou em um mês ou ano anterior.
- Cada ocorrência pode ser concluída ou reaberta independentemente. O histórico fica em `completedDates[]`; a conclusão de uma ocorrência não conclui as demais.
- Repetições mensais e anuais preservam o dia original quando possível e usam o último dia válido do mês/ano quando necessário (por exemplo, datas no dia 31 ou 29 de fevereiro).
- Para cada entrada recorrente com lembrete, o serviço considera até seis próximas ocorrências futuras. O planejador global combina essas ocorrências com lembretes únicos de todos os itens e agenda primeiro as datas/hora mais próximas. Ao concluir uma ocorrência, ela é ignorada e o conjunto completo é recalculado.

A recorrência não cria novos itens nem cópias de entradas. A série permanece ligada à entrada original e suas ocorrências são calculadas pelo calendário. O agendamento de notificações continua sujeito às permissões e limites do sistema operacional e precisa de validação em aparelhos reais.

## Calendário inteligente — visões e filtros

O calendário oferece quatro formas de consulta: visão mensal, agenda diária, agenda semanal e lista de próximos compromissos (janela de 90 dias). A navegação diária e semanal mantém a data selecionada e atualiza o mês de referência quando necessário. A visão semanal permite selecionar cada dia diretamente.

Os filtros combinam tipo de data (validade, garantia, reposição, compromisso ou personalizado) e situação (todos, pendentes ou concluídos). A conclusão continua vinculada à ocorrência individual, inclusive em datas recorrentes. Eventos únicos concluídos permanecem visualmente atenuados; ocorrências recorrentes preservam a cor do tipo de data. Os eventos abrem o item relacionado para edição.

## Detalhes do evento e criação rápida de lembretes

Na agenda, tocar em um evento abre uma ficha de detalhes com tipo, data da ocorrência, categoria, recorrência, estado da notificação e observações. A partir dela, é possível abrir o item completo para edição ou concluir/reabrir somente aquela ocorrência.

A ação **Criar lembrete** permite cadastrar um compromisso diretamente no calendário, sem passar pelo formulário completo de item. O fluxo solicita título, data, tipo, observações opcionais e, se desejado, horário de notificação local. O lembrete é associado à organização atualmente selecionada e usa o mesmo serviço local de notificações do cadastro de itens. A validação de data e horário ocorre antes de salvar.

## Formato brasileiro de datas

As datas exibidas nos formulários de itens e na criação rápida de lembretes usam o padrão brasileiro **DD/MM/AAAA**. Na gravação, os valores são convertidos e persistidos no formato ISO **AAAA-MM-DD**, preservando a ordenação cronológica, as regras de recorrência e a compatibilidade com os dados já existentes. A edição converte novamente os valores ISO para apresentação brasileira. Datas inválidas são rejeitadas antes de salvar; datas legadas em ISO continuam sendo aceitas pelo conversor.


### Atualização para Expo SDK 58

O projeto está sendo migrado para Expo SDK 58, com React Native 0.88.2 e React 19.3.0. O ambiente de desenvolvimento e CI deve usar Node.js 22.13 ou superior (Node 24.3+ também é compatível).

Após instalar as dependências, valide o alinhamento com:
```bash
npx expo install --check
npx expo-doctor
npm run test:domain
```

A atualização do SDK exige reinstalar as dependências e, quando aplicável, gerar novamente os projetos nativos e recompilar o aplicativo. O Expo Go precisa corresponder ao SDK do projeto. A validação final de notificações e módulos nativos deve ser feita em um development build, além do Expo Go.


### Home e navegação geral

A Home foi atualizada com saudação, seletor da organização ativa, busca nos campos preenchidos dos itens, resumo de vencimentos, alertas prioritários, próximos vencimentos, itens adicionados recentemente, atalhos e botão de inclusão. Blocos sem dados não são exibidos; os blocos podem ser ativados ou ocultados e a seleção fica salva localmente no aparelho.

A navegação inferior agora apresenta cinco áreas: Início, Itens, Calendário, Relatórios e Mais. Pastas fica acessível pela área Mais. O atalho de busca na Home abre a listagem de itens com o texto pesquisado e teclado em foco. A pesquisa percorre os campos preenchidos dos registros, inclusive estruturas aninhadas e campos personalizados existentes.

A área Relatórios apresenta as seis análises aprovadas, mas os cálculos ainda não foram conectados à interface. A área Mais já dá acesso às Pastas; configurações de conta, plano, preferências e ajuda permanecem pendentes de integração. A personalização dos blocos da Home é local ao aparelho.



### Galeria de fotos por item

O formulário permite selecionar várias fotos da galeria em uma única operação ou acrescentar novas capturas pela câmera. As imagens são acumuladas em `images[]`; a propriedade legada `image` continua sendo mantida como capa principal para compatibilidade com cartões e telas existentes. É possível definir qualquer foto como capa e remover fotos individualmente. Itens antigos com apenas `image` são normalizados para uma galeria de uma foto ao carregar, sem perder a imagem já cadastrada. As fotos continuam armazenadas localmente conforme o URI fornecido pelo seletor do aparelho.


### Sugestões nos campos de categoria e unidade

Os campos Categoria e Unidade exibem sugestões ao receber foco e filtram as opções conforme o usuário digita. As sugestões priorizam valores já utilizados nos itens da organização ativa e incluem opções iniciais comuns. A seleção preenche o campo, mas não impede digitação de categorias ou unidades personalizadas; valores escolhidos são salvos normalmente no item.
