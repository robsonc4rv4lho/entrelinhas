# Espelhamento do código original — Entrelinhas

## Estado verificado em 07/12/2026

- 82 arquivos do código Floot espelhados em `floot-source/`.
- Páginas principais, estilos, autenticação, endpoints centrais e helpers já estão presentes.
- 15 componentes adicionais foram incorporados em três commits recentes.
- O repositório ainda não contém projeto Android Gradle (`settings.gradle`, `build.gradle` ou módulo `app/`).
- Ainda não é possível gerar um APK independente a partir deste repositório.

## Próximas etapas

1. Completar o espelhamento dos componentes realmente importados pelas páginas principais e dos assets usados.
2. Mapear e substituir as chamadas de banco, autenticação, sessão, CDN e notificações que dependem do runtime Floot.
3. Implementar a camada de servidor segura para Supabase; nunca colocar chave secreta ou service_role no APK.
4. Adicionar o projeto Android/Capacitor ou a estrutura nativa mínima compatível com a aplicação web.
5. Configurar compilação automatizada e validar instalação, login, registros, histórico, relatórios, imagens e temas.

## Segurança e preservação

- O app publicado e o banco original Floot permanecem intactos.
- Nenhum dado pessoal, hash de senha, sessão ou registro de usuário foi copiado para o GitHub.
- A migração de dados só deve ocorrer após backup, contagem e validação de integridade.
- Os caminhos `/_cdn/static/...` ainda precisam ser migrados para armazenamento independente.

Esta cópia é uma base de migração, não um aplicativo Android independente pronto para compilar.
