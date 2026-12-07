# Configuração do Supabase — Entrelinhas

Este repositório está sendo preparado para que o Entrelinhas deixe de depender do banco, da autenticação e do armazenamento do Floot.

## Estado
- [x] Estrutura SQL inicial criada a partir do esquema real do banco atual.
- [x] Projeto Supabase `entrelinhas-prod` criado (referência `qwzbzwxzczckkwgqyhzi`, região West US/Oregon).
- [x] Migração SQL executada; verificação confirmou 11 tabelas com RLS habilitado.
- [ ] Implementar e publicar Edge Functions de autenticação e dados.
- [ ] Migrar dados e imagens com validação e cópia de segurança.
- [ ] Conectar o cliente Android e remover o gate nativo do Floot.
- [ ] Compilar e testar APK independente.

## Criar o projeto
1. Acesse https://supabase.com/dashboard e entre/crie sua conta.
2. Crie um projeto chamado `entrelinhas-prod`.
3. Se a região estiver disponível, escolha São Paulo (South America).
4. Defina uma senha forte para o banco e guarde-a em um gerenciador de senhas. Não envie essa senha no chat.
5. Aguarde o projeto terminar de provisionar.
6. No painel do projeto, abra **SQL Editor > New query**.
7. Abra o arquivo `supabase/migrations/202612070001_initial_schema.sql` deste repositório, copie todo o conteúdo e execute no SQL Editor.
8. No painel, abra **Connect** ou **Settings > API Keys** e copie:
   - Project URL
   - Publishable key (começa com `sb_publishable_`)

A publishable key é apropriada para o app Android; ela não substitui as regras RLS. A chave secreta (`sb_secret_`) é exclusivamente de servidor e nunca deve ser colocada no APK, no código-fonte ou enviada pelo chat.

## O que enviar para continuar
Configuração já fornecida pelo mantenedor:
- Project URL: `https://qwzbzwxzczckkwgqyhzi.supabase.co`
- Publishable key: configurada/fornecida em conversa (não precisa reenviar).

Não envie:
- senha do banco;
- secret key (`sb_secret_`);
- chave `service_role`;
- token de acesso pessoal do Supabase.

Quando chegarmos à configuração de produção, a chave secreta será adicionada diretamente como segredo no ambiente de servidor, sem aparecer no aplicativo nem no repositório.

## Regras de migração
- O banco original do Floot permanece intacto durante todo o processo.
- Contas e hashes bcrypt serão preservados quando tecnicamente compatíveis; sessões antigas expiram e será necessário entrar novamente.
- Nenhuma tabela será copiada sem contagem, conferência de integridade e teste de leitura.
- O app só será considerado independente depois de autenticação, registros, reflexões, histórico, preferências e imagens funcionarem sem chamadas ao Floot.
