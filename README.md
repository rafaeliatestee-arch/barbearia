# Retrô 230 Barbearia

Site editorial para a Retrô 230, em Marabá: identidade retrô, fotografia ampla, animações GSAP/ScrollTrigger e solicitação de agendamento pelo WhatsApp.

[Repositório](https://github.com/rafaeliatestee-arch/barbearia) · [Fonte comercial oficial](https://www.retro230.com.br/) · [Instagram](https://www.instagram.com/retro230barbearia/)

## Executar localmente

O site é estático, sem dependências npm e sem compilador. A pasta `dist` já contém o resultado publicável.

Na raiz do projeto, com Python 3 instalado:

```sh
python3 -m http.server 4173 --directory dist
```

Abra [http://localhost:4173](http://localhost:4173). Servir por HTTP evita diferenças de comportamento entre navegadores ao abrir arquivos diretamente.

## Validar

Com Node.js instalado:

```sh
npm run check
npm run build
```

`check` verifica a sintaxe dos três scripts da aplicação. `build` verifica referências locais do HTML e dos CSS, existência dos ativos e sintaxe dos JavaScripts; também informa a quantidade de arquivos e o tamanho do pacote.

O comando não transforma nem recria `dist`. Não é necessário executar `npm install`. Arquivos temporários com nome iniciado por `__qa` são ignorados na validação e devem ficar fora da publicação final.

## Organização

| Arquivo ou pasta | Responsabilidade |
| --- | --- |
| `dist/index.html` | Conteúdo, navegação, seções e metadados |
| `dist/css/style.css` | Layout, identidade, responsividade e estados visuais |
| `dist/css/booking.css` | Interface temática do pedido de agendamento |
| `dist/css/fonts.css` | Fontes locais e regras de carregamento |
| `dist/js/config.js` | Marca, WhatsApp, Instagram, fuso e catálogo de serviços |
| `dist/js/app.js` | Interações gerais e animações GSAP/ScrollTrigger |
| `dist/js/booking.js` | Escolha de serviço, preferência de data/hora e mensagem |
| `dist/assets` | Fotografias, logos e fontes WOFF2 |
| `dist/vendor` | Bibliotecas de animação e aviso de licença |
| `docs` | Proveniência das imagens, dados e fontes |
| `scripts/check-site.mjs` | Validação estática sem dependências externas |

## Editar conteúdo

Atualize os contatos e o catálogo em `dist/js/config.js`. O telefone deve conter somente dígitos, incluindo país e DDD. Os serviços usam identificadores estáveis; preserve os IDs ao alterar nomes, descrições ou preços.

Textos institucionais, endereço, links diretos de contato e mapa e horários apresentados na página ficam em `dist/index.html`. O WhatsApp usado pelo fluxo de agendamento vem de `RETRO_CONFIG.whatsapp`. Regras do seletor de datas e horários ficam em `dist/js/booking.js`. Mantenha essas informações coerentes quando os dados comerciais forem atualizados.

## Como funciona o agendamento

1. O visitante escolhe um serviço.
2. Informa o dia e o horário de preferência.
3. Preenche o nome, revisa o pedido e abre a mensagem no WhatsApp da barbearia.

A interface prepara uma solicitação. A equipe confirma a disponibilidade e o valor pelo WhatsApp. Selecionar um horário não cria uma reserva nem bloqueia uma vaga.

O projeto não possui banco de dados, painel administrativo ou integração com uma agenda em tempo real. Os dados do formulário não são salvos pelo site; o envio da mensagem acontece quando o visitante o confirma no WhatsApp.

## Dados comerciais e imagens

Os preços e dados institucionais foram consultados no [site oficial](https://www.retro230.com.br/) em **23/12/2026**. Os valores são referências publicadas e precisam ser confirmados pela equipe. Foram encontradas diferenças entre os horários do site e do cadastro Google; o seletor representa preferências de atendimento.

O logo e as fotos do ambiente vieram dos canais públicos da própria marca. As imagens de corte e ferramentas também são utilizadas pelo site oficial, mas são tratadas como fotografias editoriais, sem apresentá-las como portfólio comprovado da equipe. Veja [fontes e detalhes dos ativos](docs/assets-sources.md).

A identidade combina preto, creme, âmbar, tipografia condensada e elementos de barbearia clássica. As imagens foram otimizadas para WebP, mantendo as fontes originais documentadas.

## Acessibilidade e movimento

A interface usa marcação semântica, rótulos nos controles, foco visível e navegação por teclado. O diálogo de agendamento organiza as etapas e apresenta erros de preenchimento. A preferência `prefers-reduced-motion` reduz os movimentos e efeitos.

As fontes Barlow Condensed e DM Sans são servidas localmente, com `font-display: swap` e subconjuntos latin/latin-ext. Suas licenças SIL OFL estão em `dist/assets/fonts`; as fontes de download constam em [docs/fonts-sources.md](docs/fonts-sources.md).

## Publicar como site estático

Publique o conteúdo de `dist` em uma hospedagem estática. O site não precisa de servidor de aplicação ou variáveis secretas.

Para um serviço de site estático no Render, conecte este repositório e configure:

| Configuração | Valor |
| --- | --- |
| Diretório raiz | Raiz do repositório |
| Comando de build | `npm run build` |
| Diretório de publicação | `dist` |

Depois de publicar, confira a versão para celular, os links de mapa/Instagram e a mensagem de agendamento antes de divulgar o endereço. A hospedagem não transforma o pedido de WhatsApp em reserva automática.

GSAP e ScrollTrigger mantêm seus avisos originais. Consulte `dist/vendor/GSAP-NOTICE.txt` e a [licença oficial](https://gsap.com/standard-license/).
