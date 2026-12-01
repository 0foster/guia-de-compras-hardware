# Assistente "qual placa comprar?" — regras (etapa A1)

Criado em 30/11/2026. Faz parte do `docs/plano-catalogo-e-assistente.md`.

O assistente é um painel na home que faz uma pergunta por vez e, no fim, mostra a placa recomendada, o porquê, o ganho sobre a placa atual e os alertas. Ele não tem lógica própria de escolha: monta um `Criteria` e usa o motor que já existe (`src/utils/criteria.ts`), e o botão "ver todas as opções" leva para `/?<filtros>` com tudo preenchido.

## Perguntas, na ordem

| # | Pergunta | Opções | Obrigatória? | Vira o quê |
|---|---|---|---|---|
| 1 | Qual a resolução do seu monitor? | 1080p, 1440p, 4K, Não sei | Sim | `resolution` (não sei = 1080p, com aviso no resultado) |
| 2 | E a taxa de atualização? | 60, 144, 240 Hz, Não sei | Sim | `refreshRate` (não sei = 60 Hz, como no filtro) |
| 3 | O que você joga? | Escolher jogos, Escolher um tipo, Um pouco de tudo | Sim | `games` ou `category` (ou nada = média dos 24) |
| 4 | Qual a sua placa de vídeo hoje? | Lista (ver abaixo), Outra que não está na lista, Não tenho / PC novo | Não | ganho sobre a atual e corte das iguais ou piores |
| 5 | Qual a potência da sua fonte? | 450 a 1000 W, Não sei | Não | `psuWatts` |
| 6 | Qual o seu processador? | Recente, Intermediário, Antigo, Não sei | Não | só alerta |
| 7 | Qual o tamanho do seu gabinete? | Compacto (mini-ITX), Médio, Grande, Não sei | Não | só alerta |

As perguntas 4 a 7 podem ser puladas ("Não sei" / "Pular"). Dá para voltar e mudar qualquer resposta.

## Regras

### Monitor e jogos (1 a 3)
Iguais aos filtros da home: a placa recomendada é a mais simples que aproveita o monitor (`recommend`). Sem nenhuma que aproveite, mostra a que chega mais perto, dizendo que ela não chega lá.

### Placa atual (4)
- **Lista:** as 31 placas do catálogo e mais 9 placas antigas que o TechPowerUp mediu na mesma máquina de teste: RTX 2060, RTX 3050, RTX 3060, RTX 3060 Ti, RTX 3070, RTX 3080, RTX 3090 Ti, RX 6800 XT e RX 6900 XT. As antigas servem só para comparar (não aparecem no catálogo nem nos filtros) e têm FPS médio e FPS nos 24 jogos, conferidos como as demais (média dos jogos = média publicada).
- **Ganho:** `FPS da placa nova ÷ FPS da atual − 1`, na resolução do monitor, pela mesma métrica do resto do site (jogos escolhidos > tipo > média geral). Jogo em que uma das duas placas travou fica fora das duas médias.
- **Corte:** placas com ganho menor que **+25%** saem da recomendação (só trocas que valem a pena). Elas continuam visíveis no filtro, só não são recomendadas.
- Se a placa atual já aproveita o monitor, o resultado diz isso antes de tudo ("sua placa já dá conta; trocar só faz sentido se…").
- **Outra / não está na lista:** sem ganho calculado, sem corte; o resultado diz que não temos dados dessa placa.

### Fonte (5)
Elimina as placas cuja fonte recomendada passa da sua (já existe no motor). Sem resposta: nada sai, e o resultado mostra a fonte recomendada da placa com "confira a etiqueta da sua fonte".

### Processador (6) — só alerta, sem números
Não temos dados de gargalo (os testes usam um Ryzen 7 9800X3D, um dos processadores mais rápidos para jogos). Opções, com exemplos para a pessoa se situar:
- **Recente:** Ryzen 7000/9000, Intel 12ª geração ou mais nova.
- **Intermediário:** Ryzen 3000/5000, Intel 10ª ou 11ª geração.
- **Antigo:** Ryzen 1000/2000, Intel 9ª geração ou mais antiga.

Alerta quando: processador **antigo** com placa recomendada de nível 3 ou mais (1440p para cima), ou processador **antigo ou intermediário** com monitor de **240 Hz**. Texto: "Seu processador pode limitar o FPS dessa placa, principalmente em 1080p e em jogos de tiro. Os números do site foram medidos com um processador topo de linha." Sem resposta: nenhum alerta.

### Gabinete (7) — só alerta
O tamanho varia por fabricante e modelo, então não prometemos que cabe. Alerta quando: gabinete **compacto** com qualquer placa de nível 3 ou mais, ou gabinete **médio** com placa de nível 5 (RTX 5090). Texto: "Placas dessa faixa costumam ser longas e grossas. Confira o comprimento e a espessura do modelo antes de comprar." Sem resposta: nenhum alerta.

## Resultado
1. Placa recomendada, com a situação no monitor e o FPS na métrica escolhida.
2. Por quê: os mesmos motivos do motor (monitor, fonte) e o ganho sobre a atual ("da RTX 3060 para a RX 9070: +144% em 1440p", pelas médias de 46,9 e 114,3 FPS).
3. Até duas alternativas: uma mais forte (a próxima com pelo menos +10% de FPS sobre a recomendada, de outra marca se houver) e, se existir, a de melhor FPS por watt.
4. Alertas (processador, gabinete, fonte não informada).
5. Botão "Ver todas as opções" → `/?<filtros>`; botão "Comparar" com as alternativas → `/comparar?gpus=…`.

## O que fica de fora
- Placa-mãe / PCIe (sem fonte de dados acessível para todas as placas).
- Gargalo do processador em números.
- Medidas exatas de gabinete e placa.
- Preço (só exibimos preço garantido pela loja).
