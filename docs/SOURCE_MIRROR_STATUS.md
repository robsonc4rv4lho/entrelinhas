# Espelhamento do código original — Entrelinhas

Este diretório contém uma cópia de trabalho do código-fonte lido do projeto Floot original (projeto de origem: Entrelinhas).

## Estado desta cópia

- Páginas principais copiadas: login, diário e painel administrativo.
- Estilos das páginas principais copiados.
- Contexto de autenticação, tipos de usuário, esquema Kysely e helpers de sessão copiados.
- Endpoints de login, cadastro, sessão, logout, check-ins e reflexões copiados.
- Componentes de autenticação, navegação protegida, botão e gráfico copiados.
- Helpers de tema, push e cálculo exploratório WHO-5 copiados.
- Dependências registradas em `static/__dev/dependencies.json`.

## Importante

Esta é uma cópia-fonte de referência, não um aplicativo Android independente pronto para compilar. Ainda existem dependências do runtime Floot, arquivos auxiliares, componentes, endpoints e assets que precisam ser migrados. Os caminhos de imagem `/_cdn/static/...` ainda apontam para o CDN original.

Não foram copiados dados pessoais, hashes de senha, sessões ou registros de usuários. O banco original permanece intacto.

A migração para Supabase deve preservar o contrato funcional das telas e endpoints, com autenticação segura e políticas RLS revisadas. A chave publishable é pública, mas não substitui políticas RLS. Nunca colocar uma chave `sb_secret_` ou `service_role` no APK.
