# Curadoria visual do Entrelinhas

**Status geral: EM AVALIAÇÃO — não aprovado para publicação.**  
Esta curadoria é uma etapa de controle de qualidade. Build concluído não significa interface aprovada.

## 1. Identidade aprovada

- [x] Usar exatamente a arte fornecida e escolhida pelo responsável pelo projeto, sem redesenhar, reinterpretar ou trocar suas cores.
- [ ] Conferir a mesma arte no ícone do Android (normal, adaptativo e redondo), splash screen, favicon, tela inicial e cabeçalho interno.
- [ ] Conferir recorte, margem de segurança, nitidez e legibilidade em tamanhos pequenos.
- [ ] Confirmar que não restaram símbolos provisórios (por exemplo, estrela/asterisco) em cabeçalho, rodapé ou telas secundárias.

## 2. Direção visual e princípios

A interface deve transmitir acolhimento sem infantilização, serena sem parecer apagada, e expressiva sem excesso de efeitos. A identidade não deve sugerir que existe uma emoção correta. A paleta global dos componentes compartilhados deve seguir a base grafite/violeta/rosa/laranja do app, sem uma segunda identidade azul independente nas telas de autenticação.

- [x] Tokens globais de cor alinhados à paleta principal; hierarquia tipográfica ainda precisa de conferência renderizada.
- [ ] Paletas manhã, tarde, entardecer e noite distinguíveis, com contraste legível.
- [ ] Cores de ação primária e secundária claramente diferenciadas em todos os estados.
- [ ] Nenhuma cor, ilustração, texto ou gráfico presume melhora, piora ou estado emocional.
- [ ] Foco visível, áreas de toque confortáveis e preferência por movimento reduzido respeitada.
- [ ] Não depender de fontes ou imagens remotas para a interface essencial.

## 3. Pausa de Descompressão — redesign implementado, validação pendente

A composição anterior de círculo genérico foi substituída por uma forma orgânica em camadas: núcleo assimétrico, fluxos laterais e halos concêntricos. A paleta varia entre manhã, tarde, entardecer e noite. O estado pausado agora é identificado como PAUSA, separado do estado inicial. A alteração está implementada no código, mas só será aprovada após o teste visual automatizado e a inspeção do APK.

Critérios obrigatórios:
- [x] Criar uma forma visual original e reconhecível, não apenas aumentar o círculo ou trocar o gradiente.
- [x] Movimento suave sincronizado com as fases; validar a percepção da expansão e do recolhimento nas capturas e na gravação automatizada.
- [x] Indicação textual explícita **INSPIRE** e **EXPIRE**, sincronizada com a animação.
- [x] Cores fortes e distintas por período do dia, mantendo contraste e leitura; contraste ainda requer conferência renderizada.
- [ ] Estados de iniciar, pausar, retomar, reiniciar e concluir visualmente inequívocos.
- [ ] O controle de duração não pode competir com a animação.
- [ ] A interface deixa claro que o ritmo é apenas uma referência: a pessoa pode respirar naturalmente, ignorar a animação ou encerrar.
- [x] Movimento reduzido mantém as instruções e os estados textuais compreensíveis.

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

A validação visual não deve depender de o usuário enviar prints no chat. O workflow de CI executa Playwright em viewport móvel e desktop e publica capturas como artefato do próprio build.

- [ ] Capturas automatizadas do site: boas-vindas, início e login em celular e desktop.
- [ ] Capturas automatizadas da pausa: repouso, INSPIRE, EXPIRE e pausada.
- [ ] Verificação automatizada de que a pausa alterna INSPIRE/EXPIRE e reflete o estado de pausa.
- [ ] Conferência do APK compilado; a interface web compartilhada é coberta pelo teste, mas ícone, splash, barras do sistema e instalação ainda precisam de validação nativa.
- [ ] Conferência lado a lado com esta lista e registro dos defeitos encontrados.

O artefato `entrelinhas-visual-evidence` deve acompanhar cada execução do workflow. Não declarar inspeção visual aprovada apenas porque o build compilou.

## 6. Registro de aprovação

| Área | Situação | Evidência / observação |
|---|---|---|
| Identidade e ícones | Pendente | Conferir em aparelho real |
| Boas-vindas e login | Em validação | Marca e linguagem alinhadas; aguardam capturas automatizadas |
| Tela inicial | Em validação | Símbolo provisório do rodapé substituído pela arte oficial |
| Check-in e histórico | Pendente | Conferir legibilidade e estados |
| Pausa de Descompressão | Em validação | Redesign orgânico em camadas implementado; aguarda evidência automatizada |
| APK Android | Pendente | Build não substitui instalação e inspeção |
| Acessibilidade | Pendente | Testar contraste, foco, toque e movimento reduzido renderizados |

### Regra de liberação

- **Aprovado:** todos os critérios obrigatórios atendidos e evidências anexadas.
- **Ajustes necessários:** há defeitos localizados; corrigir e repetir a inspeção.
- **Reprovado:** a solução não corresponde à direção aprovada ou falha em critério essencial.

A PR deve permanecer em rascunho e não ser mesclada enquanto houver itens críticos pendentes. A aprovação final da direção visual pertence ao responsável pelo projeto.


## 7. Alterações desta rodada

- Pausa redesenhada com núcleo orgânico assimétrico, fluxos laterais e halos em camadas; ciclo de 4 s para INSPIRE e 8 s para EXPIRE.
- Paletas próprias para os quatro períodos do dia e suporte a `prefers-reduced-motion`.
- Cores e estados dos botões Reiniciar/Começar/Pausar/Retomar explicitados no CSS da tela.
- Símbolo provisório do rodapé removido; login e boas-vindas usam a arte oficial.
- Mensagens rotativas do login substituídas por frases neutras, sem sugerir melhora, esperança ou uma emoção esperada.
- Workflow de validação passa a compilar com o caminho de GitHub Pages e capturar telas via Playwright, sem depender de prints enviados pelo usuário.

- Tokens globais de componentes atualizados para a paleta oficial, evitando que formulários e botões de autenticação herdem o antigo azul independente.
