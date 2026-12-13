# Entrelinhas: acesso por conta e modo local

## Duas modalidades independentes

### Sem cadastro — somente neste aparelho

- Não cria uma identidade anônima no Supabase.
- Não envia respostas, reflexões ou histórico à nuvem.
- Salva e consulta os registros no IndexedDB do navegador ou no armazenamento local do APK.
- Continua funcionando sem internet depois que a interface estiver disponível no aparelho.
- Os registros não são transferidos automaticamente ao entrar em uma conta.

### Com conta — sincronização

- Cadastro, login e recuperação de senha usam a autenticação do Supabase.
- Os registros são gravados primeiro no armazenamento local da conta.
- Quando há internet, os registros pendentes são enviados à API e vinculados ao ID da conta autenticada.
- Cada conta tem um espaço local separado no mesmo aparelho.
- A sincronização é retomada ao recuperar a conexão e ao abrir/consultar o histórico.
- Sair da conta não apaga os registros locais daquela conta.

## Proteção dos registros existentes

A versão anterior armazenava todos os registros pelo dia, sem separar claramente o modo local e as contas. Na atualização do IndexedDB, os registros legados são copiados para o escopo **Somente neste aparelho**. Eles não são enviados automaticamente a uma conta, nem sobrescritos por registros de outra conta.

A cópia antiga do armazenamento é mantida durante a migração como precaução. A limpeza do histórico é específica ao escopo ativo: modo local ou conta autenticada.

## Limites importantes

- O modo sem cadastro não oferece recuperação em outro aparelho.
- Registros feitos sem cadastro não são mesclados automaticamente com uma conta.
- A versão web hospedada no GitHub Pages precisa carregar a interface pela internet ao menos uma vez; o APK inclui os arquivos da interface e pode abrir sem conexão.
- O armazenamento local não substitui um backup.
- Se a pessoa limpar os dados do navegador/aparelho ou desinstalar o APK, registros que não foram exportados poderão ser perdidos.

## Testes de aceitação

1. Abrir o app sem cadastro e registrar um dia.
2. Confirmar que o status informa **Somente neste aparelho**.
3. Ativar a internet e confirmar que nenhum login anônimo é criado e nenhum registro é enviado.
4. Fechar e reabrir o app sem internet; confirmar que o registro local permanece.
5. Entrar em uma conta e confirmar que o histórico da conta aparece separado do histórico local.
6. Registrar um dia na conta, ficar offline, fechar e reabrir; confirmar que o registro permanece pendente.
7. Recuperar a internet e confirmar a sincronização com a conta correta.
8. Sair e entrar em outra conta; confirmar que nenhum registro da primeira conta aparece ou é enviado à segunda.
9. Apagar registros no modo local e confirmar que isso não agenda exclusão na nuvem.
10. Apagar registros na conta sem internet e confirmar que a exclusão pendente é aplicada somente à mesma conta quando a conexão voltar.
