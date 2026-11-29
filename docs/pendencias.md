# Pendências

Lista do que ficou para depois. Atualizado em 29/11/2026.

## Planejamento longo (próximos)
| Item | Situação |
|---|---|
| **Catálogo com as duas últimas gerações da NVIDIA, AMD e Intel** (RTX 40 e 50, RX 7000 e 9000, Arc A e B) | A planejar: fontes de especificações oficiais dos três fabricantes, benchmarks na mesma máquina de teste, campo de marca, filtro por marca, "degrau acima/abaixo" com várias marcas, critério de "disponível no mercado" |
| **Assistente "qual placa comprar?"**, perguntando a configuração atual do PC | A planejar, depois do catálogo. O motor (`src/utils/criteria.ts`) já recomenda e explica; falta definir quais perguntas sobre o PC dá para responder com dados (fonte: sim; gargalo do processador, tamanho do gabinete e PCIe da placa-mãe: pedem fonte de dados ou decisão de não prometer) |

## Depois
| # | Item | Observação |
|---|---|---|
| 1 | **Domínio próprio** | Hoje o site usa `guia-de-compras-hardware.vercel.app`. Ao registrar um domínio, trocar `site` em `astro.config.mjs` e o sitemap em `public/robots.txt`, e conectar na Vercel |
| 2 | **Google Search Console** | Cadastrar o site e enviar o sitemap (pode ser feito já com o endereço da Vercel, ou junto com o domínio) |
| 3 | **Links de compra que faltam** | RTX 5060 Ti 16 GB, RTX 5090 e as 23 placas incluídas no catálogo multimarcas (RTX 40, RX 7000/9000, Arc). Gerar na Amazon (SiteStripe) e colocar em `src/data/affiliate-links.json` |
| 4 | **Medição de visitas e de cliques em "Ver preço"** | Ex.: Vercel Web Analytics. Exige política de privacidade (LGPD) junto |
| 5 | **Política de privacidade e contato** | Necessários quando entrar a medição |
| 6 | **Fotos reais das placas** | Também como imagem de compartilhamento de cada página (hoje todas usam `public/og-default.png`). Depende da PA-API ou de autorização dos fabricantes |
| 7 | **Páginas por jogo e comparativos fixos dos pares mais buscados** | Para o Google; reaproveitam `games.json` e o modelo do comparativo |
| 8 | **Revisão periódica dos dados** | Benchmarks são de 2025. Definir frequência (ex.: a cada 6 meses ou a cada nova geração) |
| 9 | **PA-API da Amazon (preços e fotos automáticos)** | Destrava após 3 vendas qualificadas em 180 dias. Plano em `docs/integracao-apis.md` (Opção A: script + GitHub Action diária) |
| 10 | **Mercado Livre** | Programa de afiliados e API. O site não cita mais o Mercado Livre até isso existir |
