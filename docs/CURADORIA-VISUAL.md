# Curadoria visual do Entrelinhas

**Status geral: EM AVALIAÇÃO — não aprovado para publicação.**  
Esta curadoria é uma etapa de controle de qualidade. Build concluído não significa interface aprovada.

## 1. Identidade aprovada

- [x] Usar exatamente a arte fornecida e escolhida pelo responsável pelo projeto, sem redesenhar, reinterpretar ou trocar suas cores.
- [ ] Conferir a mesma arte no ícone do Android (normal, adaptativo e redondo), splash screen, favicon, tela inicial e cabeçalho interno.
- [ ] Conferir recorte, margem de segurança, nitidez e legibilidade em tamanhos pequenos.
- [ ] Confirmar que não restaram símbolos provisórios (por exemplo, estrela/asterisco) em cabeçalho, rodapé ou telas secundárias.

## 2. Direção visual e princípios

A interface deve transmitir acolhimento sem infantilização, serena sem parecer apagada, e expressiva sem excesso de efeitos. A identidade não deve sugerir que existe uma emoção correta.

- [ ] Hierarquia tipográfica consistente entre títulos, instruções, conteúdo e metadados.
- [ ] Paletas manhã, tarde, entardecer e noite distinguíveis, com contraste legível.
- [ ] Cores de ação primária e secundária claramente diferenciadas em todos os estados.
- [ ] Nenhuma cor, ilustração, texto ou gráfico presume melhora, piora ou estado emocional.
- [ ] Foco visível, áreas de toque confortáveis e preferência por movimento reduzido respeitada.
- [ ] Não depender de fontes ou imagens remotas para a interface essencial.

## 3. Pausa de Descompressão — item crítico ainda não aprovado

O círculo com gradiente e anéis não conta como redesign. A pausa precisa de uma composição visual realmente nova, com linguagem própria e movimento intencional.

Critérios obrigatórios:
- [ ] Criar uma forma visual original e reconhecível, não apenas aumentar o círculo ou trocar o gradiente.
- [ ] Movimento contínuo, suave e sincronizado com as fases; expansão e recolhimento claramente perceptíveis.
- [ ] Indicação textual explícita **INSPIRE** e **EXPIRE**, sincronizada com a animação.
- [ ] Cores fortes e distintas por período do dia, mantendo contraste e leitura.
- [ ] Estados de iniciar, pausar, retomar, reiniciar e concluir visualmente inequívocos.
- [ ] O controle de duração não pode competir com a animação.
- [ ] A interface deixa claro que o ritmo é apenas uma referência: a pessoa pode respirar naturalmente, ignorar a animação ou encerrar.
- [ ] Movimento reduzido não pode deixar instruções ou estados incompreensíveis.

## 4. Matriz de inspeção

Cada tela deve ser verificada no site e no APK real. Inspecionar pelo menos:
- [ ] Android em tela estreita (aprox. 360–390 px CSS).
- [ ] Android em tela maior (aprox. 400–440 px CSS).
- [ ] Navegador desktop (aprox. 1280 px CSS).
- [ ] Tema claro por período: manhã e tarde.
- [ ] Tema escuro por período: entardecer e noite.
- [ ] Preferência do sistema por movimento reduzido.
- [ ] Estados de botão normal, pressionado, foco, desabilitado e carregando, quando aplicável.

Telas obrigatórias:
- [ ] Boas-vindas e escolha offline/conta.
- [ ] Login e recuperação de senha.
- [ ] Início.
- [ ] Check-in com as dez perguntas e espaço de anotação.
- [ ] Histórico e gráficos.
- [ ] Pausa de Descompressão.
- [ ] Privacidade e apoio.

## 5. Evidências necessárias

Uma alteração só pode ser marcada como visualmente validada quando houver evidência do produto renderizado, não apenas leitura do código.

- [ ] Capturas de tela do site em celular e desktop.
- [ ] Capturas de tela do APK instalado em aparelho Android.
- [ ] Gravação curta da animação da Pausa de Descompressão, incluindo início, inspiração, expiração, pausa e retomada.
- [ ] Conferência lado a lado com esta lista de critérios.
- [ ] Registro dos defeitos encontrados e correções realizadas.

Se a captura automatizada não estiver disponível, solicitar as capturas/ gravação feitas no aparelho. Não declarar inspeção visual sem essas evidências.

## 6. Registro de aprovação

| Área | Situação | Evidência / observação |
|---|---|---|
| Identidade e ícones | Pendente | Conferir em aparelho real |
| Boas-vindas e login | Pendente | Conferir fluxo completo |
| Tela inicial | Pendente | Conferir temas e símbolo do rodapé |
| Check-in e histórico | Pendente | Conferir legibilidade e estados |
| Pausa de Descompressão | **Reprovada / redesign pendente** | Implementação atual ainda usa círculo genérico |
| APK Android | Pendente | Build não substitui instalação e inspeção |
| Acessibilidade | Pendente | Contraste, foco, toque e movimento reduzido |

### Regra de liberação

- **Aprovado:** todos os critérios obrigatórios atendidos e evidências anexadas.
- **Ajustes necessários:** há defeitos localizados; corrigir e repetir a inspeção.
- **Reprovado:** a solução não corresponde à direção aprovada ou falha em critério essencial.

A PR deve permanecer em rascunho e não ser mesclada enquanto houver itens críticos pendentes. A aprovação final da direção visual pertence ao responsável pelo projeto.
