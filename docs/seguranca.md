# Segurança

Revisão feita em 06/12/2026. Pergunta: o site, o GitHub ou a Vercel podem ser acessados, alterados ou ter informação sigilosa roubada por alguém que não o dono?

## Resultado
Nenhuma brecha explorável encontrada no código nem na configuração. O maior risco era a conta, não o código: **o GitHub estava sem verificação em duas etapas (2FA)** e a Vercel entra pela mesma conta.

## O que foi verificado
| Camada | Situação |
|---|---|
| Segredos no repositório | Nenhum nos 49 commits; nenhum arquivo sensível commitado. Secret scanning e push protection do GitHub ligados |
| Repositório (público) | Só o dono tem acesso. `main` exige PR com CI passando, sem force push nem exclusão, inclusive para o admin |
| GitHub Actions | `pull_request` (não `pull_request_target`): PR de fork roda sem segredos e com token só de leitura; PR de quem contribui pela primeira vez precisa de aprovação |
| Vercel | Só o dono no time, sem variáveis de ambiente, só o domínio oficial; deploys de prévia exigem login da Vercel |
| Site | Estático: sem login, formulário, banco ou script de terceiros. HTTPS forçado; arquivos internos não são servidos |
| Código | Entradas controladas por terceiros (endereço, busca, localStorage) são validadas contra listas fechadas ou escritas como texto: sem XSS. Links externos com `noopener` |

## Corrigido nesta revisão
- 6 segredos sem uso apagados do GitHub Actions (chaves da antiga API da Amazon e do Mercado Livre).
- Dependências atualizadas (Astro 6 → 7, Vite 8, Vitest 4.1.12...): de 17 alertas de vulnerabilidade (1 crítico) para 0. `compressHTML: true` mantém o HTML igual ao do Astro 6.
- Cabeçalhos de segurança em `vercel.json` (testados em `src/utils/security-headers.test.ts`): CSP só com o próprio site, bloqueio de iframe (clickjacking), `nosniff`, `Referrer-Policy`, `Permissions-Policy`.

## Pendente (só o dono pode fazer)
- [ ] **Ligar 2FA no GitHub** (Settings → Password and authentication), de preferência com app autenticador. Conferir também o Gmail da conta da Vercel e o Associados da Amazon.
- [ ] Se os segredos apagados eram chaves reais, revogá-las na Amazon e no Mercado Livre.
- [ ] Ligar os alertas do Dependabot (Settings → Code security), para ser avisado de novas vulnerabilidades.

## Melhorias possíveis depois
- CSP sem `'unsafe-inline'` em scripts (exige hashes gerados no build).
- Proteger a branch `develop` como a `main`.
