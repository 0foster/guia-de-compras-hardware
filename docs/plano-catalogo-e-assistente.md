# Plano: catálogo com NVIDIA, AMD e Intel + assistente "qual placa comprar?"

Criado em 29/11/2026. Continua o `docs/plano-filtros-e-comparativo.md` (etapas 1 a 9 concluídas).

## Decisões tomadas
| Tema | Decisão |
|---|---|
| Modelos | Todos os modelos das duas últimas gerações de NVIDIA (RTX 40 e 50), AMD (RX 7000 e 9000) e Intel (Arc A e B); os que saíram de linha ganham etiqueta |
| Placas sem dados na fonte | Ficam de fora (só entram placas com FPS medido na fonte única) |
| Assistente: perguntas sobre o PC | Placa de vídeo atual, fonte (W), processador, placa-mãe (PCIe) e gabinete |
| Assistente: formato | Painel na home |

## Catálogo: placas que entram (31)
Todas presentes no gráfico de FPS médio do TechPowerUp (Test System GPU 2025.2, mesma máquina das 8 placas atuais).

| Fabricante | Geração atual | Geração anterior |
|---|---|---|
| NVIDIA | RTX 5050, 5060, 5060 Ti 8/16 GB, 5070, 5070 Ti, 5080, 5090 | RTX 4060, 4060 Ti 8/16 GB, 4070, 4070 Super, 4070 Ti, 4070 Ti Super, 4080, 4080 Super, 4090 |
| AMD | RX 9060 XT 8/16 GB, 9070, 9070 XT | RX 7600, 7600 XT, 7700 XT, 7800 XT, 7900 GRE, 7900 XT, 7900 XTX |
| Intel | Arc B580 | Arc A770 |

Fora por falta de dados na fonte: Arc B570, A750, A580, A380; RX 9060 (sem XT).

## Etapas — catálogo
- [x] **C1. Levantamento de dados.** Concluído em 29/11/2026: as 23 placas têm FPS nos 24 jogos (conferido com a média publicada) e especificações oficiais. Resultado e pendências em `docs/levantamento-c1/`. Conferir, placa a placa, o FPS médio (3 resoluções) e os 24 jogos. Os gráficos por jogo de cada review mostram só as placas próximas da testada; serão precisos reviews extras da mesma máquina de teste (2025.2) para cobrir todas. Especificações oficiais de cada fabricante (NVIDIA, AMD, Intel). A conferência "média dos 24 jogos = FPS médio publicado" vale para cada placa nova.
- [x] **C2. Estrutura de dados para várias marcas.** Concluído em 29/11/2026: `src/utils/brands.ts`, tipos explícitos em `gpu.ts`, degraus calculados pela ordem do catálogo (FPS médio em 1440p), comparativo sem vencedor entre marcas em unidades de processamento e clocks, fontes por marca. Campos de marca, geração e situação (atual / fora de linha); nome genérico para unidades de processamento (CUDA cores, Stream Processors, Xe cores); marca dinâmica nos dados para o Google (hoje "NVIDIA" fixo); "degrau acima/abaixo" calculado automaticamente pelo desempenho (hoje é manual).
- [x] **C3. Inclusão das 23 placas novas** em `gpus.json` e `games.json`, com testes de consistência. Concluído em 29/11/2026: 31 placas, em ordem de FPS médio em 1440p. Fonte recomendada da RX 7900 GRE (650 W) e da Arc A770 (550 W) tirada dos reviews do TechPowerUp. Os testes do motor de critérios usam só as 8 RTX 50 (cenários fixos).
- [x] **C4. Telas.** Concluído em 29/11/2026 (filtros `marca=` e `geracao=` na URL). Filtro por marca e por geração, etiquetas de marca e "Geração anterior" nos cards, seletor de placas do comparativo agrupado por marca, e o "Consultar preço →" do card só quando houver link de compra (hoje aparece também em placas sem link).
- [x] **C5. Textos.** Concluído em 29/11/2026. Resumos "Vale a pena?" e descrições das 23 placas novas, escritos a partir dos números medidos.

## Etapas — assistente (painel na home)
- [x] **A1. Regras de cada pergunta.** Concluído em 01/12/2026: regras em `docs/assistente-regras.md`; 9 placas antigas (RTX 20/30, RX 6000) em `src/data/reference-gpus.json` para o ganho sobre a placa atual; corte de +25%.
  - *Placa atual:* se estiver no catálogo, mostra o ganho de desempenho de cada opção sobre ela (ex.: "da RTX 4060 para a RTX 5070: +X% em 1440p") e não recomenda placas iguais ou piores.
  - *Fonte:* elimina as placas cuja fonte recomendada não cabe (já existe no motor).
  - *Processador:* sem dados de gargalo; só alerta genérico quando a combinação sugere risco (ex.: processador antigo com placa topo de linha), sem prometer números.
  - ~~*Placa-mãe (PCIe)*~~: retirado (sem fonte acessível para as linhas PCIe de todas as placas).
  - *Gabinete:* o tamanho varia por fabricante; alerta geral para placas grandes (topo de linha), pedindo para conferir o modelo.
- [x] **A2. Lógica do assistente** (concluído em 01/12/2026: `src/utils/assistant.ts`, 23 testes) (pura, testada), em cima do motor de critérios: respostas → critérios + ganho sobre a placa atual + alertas.
- [x] **A3. Painel na home.** Concluído em 01/12/2026 (link direto: `/#assistente`). Perguntas uma de cada vez, que preenchem os filtros; resultado com a placa recomendada, o porquê, o ganho sobre a placa atual e os alertas.

## Ordem
C1 → C2 → C3 → C4 → C5 → A1 → A2 → A3. O assistente vem depois para já nascer recomendando entre todas as marcas.

## Decisões complementares
| Tema | Decisão |
|---|---|
| Etiqueta das placas antigas | **"Geração anterior"** (fato verificável), não "fora de linha" |
| Placas com FPS médio mas sem gráficos por jogo na mesma máquina | **Entram só com o FPS médio**; a seção "FPS por jogo" mostra "sem dados por jogo". Antes, procurar reviews extras para cobrir o máximo |
| Linhas PCIe por placa (alerta da placa-mãe) | ~~Banco de GPUs do TechPowerUp~~ (bloqueia acesso). **Revisto em 29/11/2026: o assistente não pergunta sobre a placa-mãe** |
| Fonte recomendada da RX 7900 GRE e da Arc A770 (os fabricantes não informam) | **Valor de um review**, citando a fonte e marcado como não oficial |
| RX 9060 XT travou em The Last of Us Pt. 1 | **"Sem dados" nesse jogo**, que fica fora das médias dessas placas: a média geral passa a ser de 23 jogos (o TPU publica a média contando o travamento como 0 FPS; o site explica a diferença) |
