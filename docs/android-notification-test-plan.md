# Plano de testes — notificações Android

## Preparação

1. Atualize a branch \`refactor/architecture-foundation\` no ambiente de desenvolvimento.
2. Instale as dependências com \`npm install\`.
3. Execute \`npm run test:domain\` e confirme que os testes de datas e recorrência passam.
4. Inicie o Expo com \`npx expo start --tunnel --port 8082 --clear\` e abra o projeto no Android.
5. Permita notificações quando o Android solicitar. Anote se o teste está sendo feito no Expo Go ou em um development build.

Para os testes de entrega, escolha uma data de hoje e um horário local de 2 a 4 minutos à frente. Mantenha o aparelho com volume/notificações habilitados e confira se o canal **Lembretes do ALL** não está silenciado.

## Casos de teste

| ID | Cenário | Procedimento | Resultado esperado |
|---|---|---|---|
| AND-NOT-01 | Permissão concedida | Criar item com lembrete para hoje, daqui a 2–4 minutos | O item é salvo e a notificação aparece no horário escolhido |
| AND-NOT-02 | Permissão negada | Negar a permissão e salvar item com lembrete | O item é salvo; o ALL informa que o lembrete não foi autorizado |
| AND-NOT-03 | Permissão reativada | Após AND-NOT-02, ativar notificações nas configurações do Android e voltar ao ALL | Os lembretes ativos são reconciliados e passam a ser agendados |
| AND-NOT-04 | Sem antecedência | Criar lembrete com opção “No dia” | Aviso ocorre no horário cadastrado |
| AND-NOT-05 | Antecedência | Criar data futura com aviso de 1 dia antes | Notificação é programada para o horário escolhido no dia anterior |
| AND-NOT-06 | Recorrência semanal | Criar recorrência semanal com primeira ocorrência próxima | Primeira ocorrência é avisada; próximas datas continuam no calendário |
| AND-NOT-07 | Concluir ocorrência | Concluir uma ocorrência de uma série recorrente | A ocorrência concluída deixa de gerar aviso; as próximas permanecem ativas |
| AND-NOT-08 | Reabrir ocorrência | Reabrir uma ocorrência previamente concluída | O aviso futuro correspondente volta a ser programado, se ainda estiver no futuro |
| AND-NOT-09 | Editar horário/data | Alterar horário ou data de item com lembrete | Avisos anteriores do item são substituídos pelos novos, sem duplicação |
| AND-NOT-10 | Desativar lembrete | Desativar o lembrete de uma entrada e salvar | Notificações pendentes daquela entrada/item são canceladas |
| AND-NOT-11 | Excluir item | Excluir item com notificação pendente | Notificações pendentes do item são canceladas |
| AND-NOT-12 | Reabrir aplicativo | Fechar o app, aguardar e abri-lo novamente | O app mantém os lembretes futuros e não duplica notificações |
| AND-NOT-13 | Data passada | Criar lembrete cuja data/horário já passou | Nenhuma notificação retroativa é criada |
| AND-NOT-14 | Data final da recorrência | Criar recorrência com data final próxima | Não há ocorrência nem notificação após a data final |

## Registro dos resultados

Para cada caso, registrar: **Aprovado**, **Falhou** ou **Não executado**, além do modelo do aparelho, versão do Android e se foi usado Expo Go ou development build.

Se uma notificação não aparecer, verificar primeiro as permissões do ALL e do canal **Lembretes do ALL**, o modo Não Perturbe, a economia de bateria e a data/hora configuradas no aparelho.

## Limites desta etapa

- Os testes de domínio automatizados cobrem conversão de datas, recorrência e conclusão individual de ocorrências.
- A entrega real de notificações, permissões, comportamento em segundo plano e cancelamento só pode ser confirmada no aparelho.
- O Expo Go é útil para uma primeira verificação, mas o resultado final deve ser repetido em um development build Android antes da publicação.
- A pontualidade pode variar conforme fabricante, versão do Android e políticas de bateria.
