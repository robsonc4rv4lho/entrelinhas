# Entrelinhas — Android independente

Este repositório é a base de trabalho para separar o aplicativo Android da infraestrutura nativa do Floot, preservando o produto original.

## Estado inicial

- Aplicativo: Entrelinhas
- Application ID Android: `com.robsoncarvalho.entrelinhas`
- Idioma: pt-BR
- Fonte original: projeto Floot de propriedade do mantenedor
- Objetivo: manter a experiência e migrar infraestrutura com segurança, sem perder contas ou registros.

## Regras de migração

1. Não remover nem alterar o projeto publicado no Floot durante a migração.
2. Fazer backup verificável do banco antes de qualquer mudança de infraestrutura.
3. Preservar contratos das rotas e formatos de dados até haver plano de migração compatível.
4. Não incluir segredos, tokens, chaves privadas, dumps com dados pessoais ou credenciais neste repositório.
5. Remover dependências do runtime Floot somente depois de identificar e substituir cada serviço.
6. Validar autenticação, histórico, relatórios, imagens, temas e notificações antes de distribuir um APK.

## Dependências a substituir

- Banco PostgreSQL gerenciado pelo Floot e variável de conexão.
- Sessões/autenticação e segredos de assinatura.
- Armazenamento de imagens servido por `/_cdn/`.
- Push e serviços agendados, quando usados.
- Camada nativa de roteamento/deep links do Floot no Android.

## Situação

Este commit inicial documenta a migração. O código-fonte completo ainda precisa ser espelhado e conferido; não representa uma migração concluída nem um APK pronto.
