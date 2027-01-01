# Deploy do backend independente

O frontend chama a Edge Function `entrelinhas-api` no projeto Supabase `qwzbzwxzczckkwgqyhzi`. A chave privilegiada é usada somente no ambiente servidor do Supabase; nunca é compilada no site ou no APK.

## Publicação

A versão de produção atual da função é a **v8**. Ela pode ser publicada pelo Supabase CLI:

```bash
supabase functions deploy entrelinhas-api --project-ref qwzbzwxzczckkwgqyhzi
```

A automação de deploy pelo GitHub Actions foi removida temporariamente porque o segredo `SUPABASE_ACCESS_TOKEN` configurado no repositório retornou HTTP 401 (token inválido). Para reativar a automação, gere um novo Personal Access Token no Supabase e atualize esse segredo nas configurações do repositório. Não use a chave `service_role`, `sb_secret_` nem a senha do banco como token de gestão.

## Rotas

- Login, cadastro, sessão, renovação e logout.
- Recuperação e redefinição de senha.
- Leitura e gravação dos check-ins e reflexões.
- Pausa de descompressão e limpeza dos registros.
- Estatísticas de visitas do site, restritas a administradores.
- Painel administrativo com métricas agregadas e diretório limitado a dados de cadastro/acesso; respostas e textos de reflexão não são retornados.

## Validação pendente

- Testar o painel com uma sessão administrativa real.
- Testar login, recuperação de senha e sincronização no Android.
- Confirmar a migração integral de usuários e registros que ainda estejam no backend anterior.
- Migrar ilustrações remanescentes do CDN Floot para armazenamento próprio.

A função usa a chave de serviço apenas no servidor. O cliente não recebe essa chave nem acesso privilegiado direto ao banco.
