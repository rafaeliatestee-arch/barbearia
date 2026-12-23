# Verificação da primeira versão

Realizada em 23/12/2026 na prévia local do projeto.

## Interface no navegador

- Página inicial e seções inspecionadas em viewport de computador (1363 px).
- Layout e navegação em viewports de 390 e 360 px, usando um iframe local com largura controlada. Isso verifica a composição responsiva; não substitui testes em aparelhos físicos.
- Em 360 px, a largura rolável da página ficou igual à largura útil, sem excesso horizontal. A galeria ampliada também não teve excesso horizontal.
- Abas de serviços atualizam itens, imagem e preço. Clicar num serviço abre o agendamento com a seleção correspondente.
- A navegação por âncoras chega à seção esperada após o carregamento das imagens. O recálculo do parallax aguarda a rolagem terminar.
- Menu móvel abre, fecha e devolve foco; links ocultos ficam fora da navegação por teclado.
- Pausa manual de movimento, galeria ampliada e fechamento dos diálogos foram conferidos.

## Agendamento

- Avançar sem selecionar serviço apresenta mensagem de validação.
- Domingo foi rejeitado; uma segunda-feira válida permitiu escolher horário e abrir a revisão.
- O pedido exibiu corretamente serviço, data, horário, valor de referência, nome e observação.
- O link gerado usou o WhatsApp oficial e codificação correta de acentos, espaços e quebras de linha.
- O fluxo foi conferido no computador e em viewport estreita.
- Não houve envio de mensagem real ou reserva feita durante os testes.
- Revisão das regras: fuso de São Paulo, dias passados, datas inexistentes, domingos, limite de 60 dias e horários que já passaram.

## Arquivos

`node scripts/check-site.mjs` verifica referências locais, ativos presentes e sintaxe dos JavaScripts. O pacote é estático, com fontes e bibliotecas locais. As fotografias fora da primeira tela carregam sob demanda.

## Limites conhecidos

O formulário gera uma solicitação para o WhatsApp. Não existe consulta a uma agenda real nem bloqueio de vaga; confirmação e valores finais são responsabilidade da equipe da barbearia. Horários de feriados e a tabela de preços precisam de confirmação comercial. A procedência das fotografias e fontes está nos demais documentos desta pasta.
