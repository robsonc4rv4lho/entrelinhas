# Publicar o site Entrelinhas

O código continua no GitHub. O Cloudflare Pages hospeda o site e executa a pequena função em `functions/_api`, que encaminha a API pela mesma origem do site. Isso mantém o cookie de sessão como cookie próprio do site, em vez de depender de cookies de terceiros.

## Configuração única

1. Crie uma conta gratuita em https://dash.cloudflare.com/.
2. Abra **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Escolha o repositório `robsonc4rv4lho/entrelinhas-apk` e a branch `main`.
4. Configure:
   - Framework preset: **None**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `/`
   - Environment variable: `NODE_VERSION=22`
5. Salve e aguarde a primeira publicação. O endereço gratuito será um subdomínio `.pages.dev`.

A partir daí, novos commits em `main` publicam o site automaticamente. Não é necessário comprar domínio nem criar token de implantação no GitHub.

## Importante

- Não publique o site autenticado no GitHub Pages: ele não consegue executar a função de proxy necessária para a sessão atual.
- O APK continua chamando a Edge Function diretamente; o site usa o proxy da mesma origem.
- Os dois acessam o mesmo backend e as mesmas tabelas, então os registros sincronizam pela conta.
- Não altere nem exponha `SUPABASE_SERVICE_ROLE_KEY`; ela permanece somente nos secrets do Supabase.
- Antes de considerar a migração concluída, testar login, recarregamento da página, logout e persistência da sessão em navegador móvel e desktop.
