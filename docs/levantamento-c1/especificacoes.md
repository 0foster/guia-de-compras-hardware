# C1: especificações das 23 placas novas

Levantado em 29/11/2026. FPS por jogo e conferência das médias estão em `fps-placas-novas.json` (as 23 placas batem com o FPS médio publicado pelo TechPowerUp, com tolerância de 0,05).

## Fontes
| Marca | Fonte oficial | Observação |
|---|---|---|
| NVIDIA RTX 40 | [Compare GeForce](https://www.nvidia.com/en-us/geforce/graphics-cards/compare/) | Não informa velocidade nem largura de banda da memória, nem linhas PCIe |
| AMD RX 7000/9000 | Páginas de produto em amd.com (`/products/graphics/desktops/radeon/...`) | Não informa clock base (só "Game Frequency" e "Boost"), nem número de saídas de vídeo. Linhas PCIe só nas RX 9000 |
| Intel Arc | Intel ARK: [B580](https://www.intel.com/content/www/us/en/products/sku/241598/intel-arc-b580-graphics/specifications.html), [A770 16 GB](https://www.intel.com/content/www/us/en/products/sku/229151/intel-arc-a770-graphics-16gb/specifications.html) | Um clock só ("Graphics Clock") |
| Complemento | Texto dos reviews do TechPowerUp | Velocidade da memória das RTX 40 (largura de banda = velocidade × barramento ÷ 8) |

## NVIDIA RTX 40 (oficial NVIDIA; memória em Gbps pelos reviews do TPU)
| Placa | CUDA | Base/Boost (GHz) | VRAM | Barramento | Mem. (Gbps) | Banda (GB/s) | TGP (W) | Fonte (W) | PCIe | Saídas |
|---|---|---|---|---|---|---|---|---|---|---|
| RTX 4090 | 16384 | 2,23/2,52 | 24 GB GDDR6X | 384 | 21 | 1008 | 450 | 850 | 4.0 | HDMI 2.1a, DP 1.4a, até 4 |
| RTX 4080 Super | 10240 | 2,29/2,55 | 16 GB GDDR6X | 256 | 23 | 736 | 320 | 750 | 4.0 | idem |
| RTX 4080 | 9728 | 2,21/2,51 | 16 GB GDDR6X | 256 | 22,4 | 717 | 320 | 750 | 4.0 | idem |
| RTX 4070 Ti Super | 8448 | 2,34/2,61 | 16 GB GDDR6X | 256 | 21 | 672 | 285 | 700 | 4.0 | idem |
| RTX 4070 Ti | 7680 | 2,31/2,61 | 12 GB GDDR6X | 192 | 21 | 504 | 285 | 700 | 4.0 | idem |
| RTX 4070 Super | 7168 | 1,98/2,48 | 12 GB GDDR6X | 192 | 21 | 504 | 220 | 650 | 4.0 | idem |
| RTX 4070 | 5888 | 1,92/2,48 | 12 GB GDDR6X* | 192 | 21 | 504 | 200 | 650 | 4.0 | idem |
| RTX 4060 Ti 16 GB | 4352 | 2,31/2,54 | 16 GB GDDR6 | 128 | 18 | 288 | 165 | 550 | 4.0 | idem |
| RTX 4060 Ti 8 GB | 4352 | 2,31/2,54 | 8 GB GDDR6 | 128 | 18 | 288 | 160 | 550 | 4.0 | idem |
| RTX 4060 | 3072 | 1,83/2,46 | 8 GB GDDR6 | 128 | 17 | 272 | 115 | 550 | 4.0 | idem |

\* A NVIDIA lista a RTX 4070 com GDDR6X e, depois, uma versão GDDR6. A testada pelo TPU é a original (GDDR6X).

## AMD (oficial amd.com)
| Placa | Stream Proc. | Game/Boost (MHz) | VRAM | Barramento | Mem. (Gbps) | Banda (GB/s) | TBP (W) | Fonte mín. (W) | PCIe |
|---|---|---|---|---|---|---|---|---|---|
| RX 9070 XT | 4096 | 2400/2970 | 16 GB GDDR6 | 256 | 20 | 640 | 304 | 750 | 5.0 x16 |
| RX 9070 | 3584 | 2070/2520 | 16 GB GDDR6 | 256 | 20 | 640 | 220 | 650 | 5.0 x16 |
| RX 9060 XT 16 GB | 2048 | 2530/3130 | 16 GB GDDR6 | 128 | 20 | 320 | 160 | 450 | 5.0 x16 |
| RX 9060 XT 8 GB | 2048 | 2530/3130 | 8 GB GDDR6 | 128 | 20 | 320 | 150 | 450 | 5.0 x16 |
| RX 7900 XTX | 6144 | 2300/2500 | 24 GB GDDR6 | 384** | 20 | 960 | 355 | 800 | 4.0 (linhas: ?) |
| RX 7900 XT | 5376 | 2000/2400 | 20 GB GDDR6 | 320** | 20 | 800 | 315 | 750 | 4.0 (linhas: ?) |
| RX 7900 GRE | 5120 | 1880/2245 | 16 GB GDDR6 | 256 | 18 | 576 | 260 | **não informa** | 4.0 (linhas: ?) |
| RX 7800 XT | 3840 | 2124/2430 | 16 GB GDDR6 | 256 | 19,5 | 624 | 263 | 700 | 4.0 (linhas: ?) |
| RX 7700 XT | 3456 | 2171/2544 | 12 GB GDDR6 | 192 | 18 | 432 | 245 | 700 | 4.0 (linhas: ?) |
| RX 7600 XT | 2048 | 2470/2755 | 16 GB GDDR6 | 128 | 18 | 288 | 190 | 600 | 4.0 x8 (review TPU) |
| RX 7600 | 2048 | 2250/2655 | 8 GB GDDR6 | 128 | 18 | 288 | 165 | 550 | 4.0 (linhas: ?) |

\*\* A página da AMD não mostra o barramento das RX 7900 XT/XTX. Ele bate com banda × 8 ÷ velocidade e com o review do TPU.
Saídas: AMD informa DisplayPort 2.1 e HDMI 2.1 (RX 9000: DP 2.1a, HDMI 2.1b), mas não o número de saídas (varia por fabricante da placa).

## Intel (oficial ARK)
| Placa | Xe-cores | Clock (MHz) | VRAM | Barramento | Mem. (Gbps) | Banda (GB/s) | TBP (W) | Fonte mín. (W) | PCIe | Saídas |
|---|---|---|---|---|---|---|---|---|---|---|
| Arc B580 | 20 | 2670 | 12 GB GDDR6 | 192 | 19 | 456 | 190 | 600 (placa de referência) | 4.0 x8 | HDMI 2.1, DP 2.1, até 4 |
| Arc A770 16 GB | 32 | 2100 | 16 GB GDDR6 | 256 | 17,5 | 560 | 225 | **não informa** | 4.0 x16 | HDMI 2.1, DP 2.0, até 4 |

## Pendências e pontos para decidir
1. **Linhas PCIe.** O banco de GPUs do TechPowerUp bloqueia acesso automático e pelo navegador (erro 403). Dado oficial existe só para AMD RX 9000 e Intel. Faltam RTX 40/50 e RX 7000 (exceto 7600 XT). Só é usado no alerta da placa-mãe do assistente (etapa A1).
2. **Fonte recomendada ausente** nas páginas oficiais da RX 7900 GRE e da Arc A770 (o filtro "Sua fonte" depende desse dado).
3. **RX 9060 XT travou em The Last of Us Pt. 1** nos testes do TPU (8 e 16 GB). O TPU conta 0 FPS na média. Proposta: o jogo aparece como "travou no teste" para essas placas.
4. **Clocks:** AMD não tem "clock base" (tem Game Frequency) e Intel tem um clock só. A estrutura de dados precisa de nomes por marca (etapa C2).
5. **Número de saídas de vídeo:** AMD não informa (varia por fabricante).
