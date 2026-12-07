# Diagnóstico técnico — independência do Floot

Verificado em 07/12/2026 a partir do código original do projeto Floot.

## Dependências confirmadas

| Área | Código atual | Substituição necessária |
|---|---|---|
| Sessão | `helpers/useAuth.tsx` e helpers de sessão | API própria com sessão revogável e expiração |
| Banco | `helpers/db.tsx` usa `FLOOT_DATABASE_URL`, Kysely e PostgresJS | API/Edge Functions no Supabase; segredo só no servidor |
| Login | endpoint original usa bcryptjs, tabela de senhas e sessões | Validar hash bcrypt no servidor, manter rate limit |
| Check-ins e reflexões | endpoints próprios dependentes do banco Floot | Migrar para API Supabase com isolamento por usuário |
| Imagens | páginas usam `/_cdn/static/<id>.png` | Copiar assets para Storage e atualizar referências |
| Push | `helpers/pushClient.tsx` e endpoint de push | Reavaliar push web/PWA e integração Android |
| Android | sem `settings.gradle`, `build.gradle` ou módulo `app/` no repositório | Adicionar contêiner Android/Capacitor e workflow de build |

## Decisão de autenticação

O login original usa bcryptjs e tabelas próprias `users` + `user_passwords`, com sessões em `sessions`. Para preservar senhas existentes, a validação do hash precisa continuar no servidor durante a transição. Trocar diretamente pelo Supabase Auth não valida automaticamente os hashes antigos.

A API nova deve validar credenciais no servidor, aplicar limitação de tentativas, criar sessão opaca e revogável, nunca devolver hashes e nunca incluir `sb_secret_`, `service_role` ou senha do banco no APK.

## Dados e integridade

O projeto Supabase foi criado e a migração inicial executada. A verificação no painel retornou 11 tabelas com RLS habilitado. Ainda não existem políticas para acesso direto do cliente; não liberar acesso às tabelas sem políticas específicas. A abordagem inicial mais segura é manter acesso privilegiado apenas no servidor.

O banco Floot continua sendo a fonte original. Nenhum dado de usuário foi exportado nesta etapa. Antes da migração: backup, contagem por tabela, mapeamento de IDs e relacionamentos, cópia, reconciliação e testes de login/histórico.

## Pontos a validar antes do APK

- Dependências e scripts de build do frontend.
- Imports efetivamente usados e inventário dos assets `/_cdn/static/`.
- Rotas/deep links, sessão e armazenamento seguro no Android.
- Notificações, permissões, ícone e tema de lançamento.
- Testes em dispositivo físico Android 16.

Este diagnóstico não declara implementação concluída. O app Floot original permanece intacto.