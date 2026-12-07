# Deploy do backend independente

O frontend chama a Edge Function `entrelinhas-api` no projeto Supabase `qwzbzwxzczckkwgqyhzi`. A função usa a chave privilegiada apenas no ambiente servidor do Supabase; ela não é compilada no APK.

## Preparação única

1. No Supabase, abra Account → Access Tokens e crie um token de acesso pessoal.
2. No GitHub, abra o repositório privado `robsonc4rv4lho/entrelinhas-android`.
3. Entre em Settings → Secrets and variables → Actions → New repository secret.
4. Nome: `SUPABASE_ACCESS_TOKEN`. Valor: o token criado no Supabase.
5. Não coloque `service_role`, `sb_secret_` ou senha do banco no APK, no código ou em mensagens.

## Publicar a função

No GitHub, abra Actions → Deploy Entrelinhas API → Run workflow. O deploy publica somente a função no Supabase; não altera nem apaga o projeto Floot.

## Rotas já portadas

- Login, cadastro, sessão e logout com hash bcrypt preservado.
- Leitura e gravação dos check-ins.
- Leitura e gravação das reflexões.
- Pausa de descompressão e limpeza dos registros.

## Ainda pendente antes de substituir o Floot

- Recuperação de senha por e-mail (precisa de serviço de envio configurado).
- Painel administrativo completo.
- Migração dos usuários, hashes bcrypt, check-ins e reflexões que ainda estão no banco Floot.
- Teste real de login/cadastro e sincronização no Android.
- Migração das ilustrações do CDN Floot para armazenamento próprio.

A função não recebe acesso público direto ao banco. O RLS continua ativo e sem políticas para clientes anônimos; a função usa a chave de serviço no servidor.
