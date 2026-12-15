# SPT: Sistema de Padronização Topográfica

Site de consulta da Quadrat Topografia. A equipe abre no celular ou no computador para saber como registrar cada elemento em campo, como desenhar esse elemento no escritório e qual arquivo modelo usar.

Uma pessoa que trabalha na empresa me pediu o sistema com urgência. Os funcionários já tinham tentado montar um por conta própria, com IA e uma planilha, mas a planilha não tinha regras: o mesmo item aparecia repetido e escrito de formas diferentes.

Fiz a primeira versão em um fim de semana, usando um agente de IA, e continuei ajustando nos dias seguintes. Hoje alguns funcionários usam o site.

## O que dá para fazer

Na tela abaixo, a pessoa procura um elemento e vê o código dele, a explicação de como registrar em campo e uma foto.

![Lista de códigos à esquerda e, à direita, o item Ponto de Ônibus com explicação e foto](.github/imagens/elementos.png)

A busca geral procura em todas as seções de uma vez e ignora acentos: "onibus" encontra "Ônibus".

![Busca pela palavra caixa, com os resultados separados por seção](.github/imagens/busca.png)

No celular, a lista e o item ocupam telas separadas. Cada elemento tem um link próprio, que pode ser enviado a um colega.

<img src=".github/imagens/celular.png" alt="Item Ponto de Ônibus aberto no celular" width="300">

Existe também um painel com login, onde a empresa cadastra o conteúdo e emite ordens de serviço (OS). Ele é restrito, por isso não há imagens dele aqui.

## O mais difícil

A parte mais difícil foi o modelo do banco de dados: decidir quais tabelas criar, quais informações cada uma guarda e de que tipo. Quem me pediu o sistema não conseguia explicar bem o que precisava, e eu não entendo quase nada de topografia.

Um exemplo é o ponto de ônibus. Em campo, importa saber quantos pontos medir. No escritório, importa saber como desenhar. No banco, isso virou um elemento com duas partes ligadas, uma de campo e uma de desenho, que são salvas juntas.

## Situações que o sistema precisa resolver

Boa parte das regras e dos comportamentos do sistema veio das informações que coletei com o responsável pelo pedido. Estas são algumas das situações tratadas:

**E se uma pessoa cadastrar "Meio-fio" e outra "MEIO FIO"?**
O sistema transforma os dois nomes em `meio-fio`, e o banco não aceita esse valor repetido. A segunda pessoa recebe o aviso de que o item já existe.

**E se alguém concluir uma OS enquanto outra pessoa ainda a edita?**
Na hora de salvar, o sistema confere de novo se a OS está em andamento. Se não estiver, nada é gravado e a pessoa recebe um aviso. Cliente, endereço e OS são gravados em uma transação, ou seja, ou tudo é salvo ou nada é.

**E se o cliente mudar de telefone depois que a OS foi concluída?**
O cadastro do cliente muda, mas a OS concluída não. Ao concluir ou cancelar, o sistema guarda uma cópia completa dela, e é essa cópia que aparece na tela.

## O que foi feito com IA

Neste projeto, o código foi escrito por um agente de IA, o Claude Code. Eu fiquei com a parte de coletar as informações com o responsável e decidir, a partir delas, como o sistema deveria funcionar.

As instruções do agente ficam no [CLAUDE.md](CLAUDE.md), que ele lê no início de cada conversa. O arquivo começou como uma tradução [deste repositório](https://github.com/multica-ai/andrej-karpathy-skills), inspirado em observações do Andrej Karpathy, e as minhas regras entraram depois.

Só que escrever uma regra não garante que o agente vá segui-la. Eu já testava o código e, como estava aprendendo, quis entender se dava para testar as regras também. Por isso, propus usar *evals*: fazer o mesmo pedido várias vezes e conferir se a resposta é a esperada. Foram 7 situações em um projeto fictício, cada uma repetida 3 vezes. Em uma delas, pedi "Melhora o código", sem dizer o quê. O `CLAUDE.md` já mandava perguntar antes de mudar, mas ele só fez isso em 1 de 3 tentativas. [Deixei a regra mais clara](https://github.com/celsohenrique94/spt_quadrat/commit/b4a4d5a), dizendo que pedido vago não é autorização para mudar, e ele perguntou nas 3 seguintes.

Foi o meu jeito de praticar o que chamam de *harness*, que é cuidar também das regras e dos testes em volta do agente. Também pratiquei isso em uma [loja virtual](https://github.com/celsohenrique94/ecommerce_fullstack), mas lá comecei sem a IA e fiz a base antes de usar o agente. Ainda estou aprendendo essa parte. Os *evals* ficaram no meu computador. Já os testes do site estão aqui, e o GitHub roda a cada envio os que não dependem de banco.

## O que ainda falta

Uma parte depende de informações que ainda estou coletando com o responsável que pediu o projeto:

- A seção de equipamentos está pronta, mas sem conteúdo, e vários tutoriais do Civil 3D ainda têm um passo provisório.
- Todos que entram no painel têm as mesmas permissões. Falta definir se cada pessoa terá um acesso diferente.
- Para tirar um item do site, é preciso mexer direto no banco. Falta decidir se o painel terá essa opção.

O resto é técnico:

- O login usa chaves de desenvolvimento. Para trocar pelas de produção, o site precisa de um domínio próprio.
- Se duas pessoas editarem a mesma OS ao mesmo tempo, vale o último salvamento, sem aviso.
- O site não funciona sem internet, o que pode fazer falta em campo.
- Os testes que usam o navegador rodam só no meu computador, não no GitHub.

## Tecnologias

- **Next.js, React e TypeScript:** páginas e servidor.
- **Tailwind CSS:** visual.
- **PostgreSQL, no Supabase:** banco de dados.
- **Prisma:** acesso ao banco e histórico das mudanças nas tabelas.
- **Zod:** conferência dos dados antes de salvar.
- **Clerk:** login do painel.
- **Cloudinary:** armazenamento das imagens.
- **Vitest e Playwright:** testes. O Playwright é o que usa o navegador.
