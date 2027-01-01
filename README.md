# Entrelinhas

**Um lugar para se escutar.**

O Entrelinhas é um espaço pessoal de check-in diário para observar como foi o dia, reconhecer emoções e acompanhar mudanças ao longo do tempo com acolhimento, clareza e respeito ao próprio ritmo.

**Idealizado por Robson Carvalho.**

## Acesso rápido

- **[Abrir o Entrelinhas](https://robsonc4rv4lho.github.io/entrelinhas/)**
- **[Baixar a versão estável para Android (v1.0.0)](https://github.com/robsonc4rv4lho/entrelinhas/releases/download/v1.0.0/entrelinhas.apk)** — release permanente.
- **[Baixar o APK beta para Android (build 154)](https://github.com/robsonc4rv4lho/entrelinhas/releases/download/android-154/entrelinhas-beta.apk)** — versão de testes, separada da versão estável.
- [Todas as versões e notas de lançamento](https://github.com/robsonc4rv4lho/entrelinhas/releases)
- [Página de download e compartilhamento](https://robsonc4rv4lho.github.io/entrelinhas/download/)

Compartilhe o **site oficial**: [WhatsApp](https://wa.me/?text=Conhe%C3%A7a%20o%20Entrelinhas%3A%20um%20lugar%20para%20se%20escutar.%20https%3A%2F%2Frobsonc4rv4lho.github.io%2Fentrelinhas%2F) · [Facebook](https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Frobsonc4rv4lho.github.io%2Fentrelinhas%2F) · [X](https://twitter.com/intent/tweet?text=Conhe%C3%A7a%20o%20Entrelinhas%3A%20um%20lugar%20para%20se%20escutar.&url=https%3A%2F%2Frobsonc4rv4lho.github.io%2Fentrelinhas%2F)

## O que é

O aplicativo propõe uma pausa breve ao final do dia. Por meio de **exatamente 10 perguntas autorais e curtas**, a pessoa pode registrar percepções sobre:

1. Emoções
2. Preocupações
3. Energia
4. Descanso
5. Enfrentamento dos desafios
6. Conexão com outras pessoas
7. Momentos agradáveis
8. Autocuidado
9. Satisfação diária
10. Sentido pessoal

As respostas formam um registro pessoal que pode ser consultado no histórico e observado em tendências semanais. Dias sem resposta são tratados como ausentes — nunca como pontuação zero.

## Uma ferramenta de autorreflexão, não de diagnóstico

As perguntas são autorais e **não constituem um instrumento clínico validado**. O marcador apresentado pelo aplicativo é somente um resumo matemático exploratório do autorrelato.

O Entrelinhas:
- não diagnostica doenças;
- não identifica nem presume as causas dos sentimentos;
- não classifica risco clínico por pontuação;
- não substitui psicólogo, médico ou qualquer acompanhamento profissional;
- não alega eficácia terapêutica nem validação científica.

Os resultados devem ser lidos como apoio à observação pessoal, nunca como avaliação clínica ou definição sobre quem está usando o aplicativo.

## Cuidado e apoio

O aplicativo mantém acessíveis os contatos:
- **CVV — 188:** apoio emocional.
- **SAMU — 192:** emergências de saúde.

Esses contatos também devem estar disponíveis na tela de login. O Entrelinhas não é um serviço de emergência.

## Privacidade e dados

O Entrelinhas oferece duas modalidades independentes. **Sem cadastro**, os registros ficam somente no aparelho e não são enviados à nuvem. **Com conta**, os registros são salvos localmente primeiro e sincronizados com o Supabase quando há conexão, sempre vinculados à conta autenticada. O histórico local de cada conta fica separado do modo sem cadastro e de outras contas usadas no mesmo aparelho. Registros feitos sem cadastro não são transferidos automaticamente ao entrar em uma conta. Dados locais podem ser perdidos se o aplicativo for desinstalado ou os dados do navegador/aparelho forem apagados.

Não inclua neste repositório senhas, tokens, chaves privadas, credenciais ou dados pessoais. A proteção das informações pessoais é parte essencial do projeto.

## Experiência e acessibilidade

A experiência é mobile-first, com uma identidade visual serena em azul profundo e violeta. A interface busca reduzir esforço mental e manter a reflexão simples, acolhedora e sem julgamentos.

Princípios de interface:
- exatamente dez perguntas no check-in, sem questionários extras;
- linguagem clara, acolhedora e sem pressão por sequências perfeitas;
- hierarquia visual consistente e uma ação principal por contexto;
- foco visível, contraste adequado, semântica e alvos de toque confortáveis;
- respeito à preferência por movimento reduzido;
- dias sem resposta apresentados como ausentes;
- temas por período do dia sem alterar a estrutura da jornada.

A tela de login utiliza um carrossel automático de dez ilustrações e apresenta a assinatura **“Idealizado por Robson Carvalho”**.

## Acesso e código-fonte

O Entrelinhas é, antes de tudo, uma experiência web acessível pelo navegador. O mesmo projeto também contempla a versão Android. A versão Android funciona offline, mantém o histórico local e oferece acesso sem cadastro. Nessa modalidade, os registros permanecem no aparelho. Para sincronizar com a nuvem e acessar o histórico em outros dispositivos, é necessário entrar ou criar uma conta. A versão web precisa ser carregada ao menos uma vez com internet; depois disso, os registros podem ser usados localmente enquanto a página permanecer disponível no navegador.

- **Aplicativo:** Entrelinhas
- **Idioma:** português do Brasil (pt-BR)
- **Identificador Android:** `com.robsoncarvalho.entrelinhas`
- **Site oficial:** https://robsonc4rv4lho.github.io/entrelinhas/
- **Repositório do projeto (código-fonte):** https://github.com/robsonc4rv4lho/entrelinhas

## Diretrizes para evolução

- Preservar os registros e a continuidade da experiência.
- Salvar cada check-in localmente antes de tentar sincronizar.
- Usar uma identidade anônima exclusiva por instalação, sem solicitar dados pessoais.
- Nunca apagar registros locais após sincronização bem-sucedida.
- Não adicionar questionários além das dez perguntas autorais.
- Não introduzir diagnóstico, classificação clínica ou inferência automática de risco.
- Qualquer análise futura por IA deverá ser opcional, mediante consentimento explícito, e não poderá apresentar conclusões clínicas.
- Priorizar privacidade, acessibilidade, clareza e segurança emocional em toda decisão de produto.

---

*Entrelinhas — um lugar para se escutar.*