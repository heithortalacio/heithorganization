# Heithorganization

Um kanban pessoal para organizar tarefas com **datas**, **prioridades** e **lembretes que chegam como notificação no celular**. Funciona no navegador do notebook e pode ser instalado no iPhone ou Android como app (PWA).

![Quadro no desktop](docs/board-desktop.png)

<p align="center">
  <img src="docs/board-mobile.png" alt="Quadro no celular" width="260" />
  &nbsp;&nbsp;
  <img src="docs/task-dialog.png" alt="Edição de tarefa" width="520" />
</p>

## Funcionalidades

- **Quadro kanban** com as colunas A fazer, Fazendo e Feito, com arrastar e soltar no mouse, no toque (segurar e arrastar) e no teclado.
- **Datas em qualquer período**: filtros Hoje, Esta semana, Este mês, Tudo ou um intervalo personalizado. Tarefas atrasadas nunca somem da visão atual.
- **Lembretes push** configuráveis por tarefa (na hora, 15 min, 1 h, 1 dia ou 1 semana antes). Tocar na notificação abre a tarefa.
- **Sincronização** entre notebook e celular, com login por código enviado por e-mail.
- **App instalável** (PWA) com ícone, tela cheia e modo escuro automático.

<p align="center"><img src="docs/board-dark.png" alt="Modo escuro" width="640" /></p>
- **Demonstração pública** em `/demo`, que roda sem login e salva as tarefas só no navegador.

## Stack

| Camada | Tecnologia | Por quê |
| --- | --- | --- |
| Front e back | [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript | Um único projeto com páginas, Server Actions e rotas de API |
| Estilo | Tailwind CSS 4 | Tokens de cor com tema claro e escuro |
| Arrastar e soltar | dnd-kit | Acessível (teclado) e com bom suporte a toque |
| Banco e login | [Supabase](https://supabase.com) (Postgres, Auth, Row Level Security) | Cada usuário só enxerga os próprios dados, garantido pelo banco |
| Agendamento | `pg_cron` + `pg_net` no Supabase | Verifica os lembretes a cada minuto, sem servidor extra |
| Notificações | Web Push (VAPID) + Service Worker | Funciona no iOS 16.4+ (app na Tela de Início), Android e desktop |
| Qualidade | Vitest, ESLint, GitHub Actions | Lint, tipos, testes e build a cada push |
| Hospedagem | Vercel | Deploy automático a partir do GitHub |

## Arquitetura

```mermaid
flowchart LR
  subgraph Navegador / PWA
    UI[Quadro React] --> Repo{{TaskRepository}}
    SW[Service Worker]
  end
  Repo -->|logado| SB[(Supabase Postgres + RLS)]
  Repo -->|/demo| LS[(localStorage)]
  Cron[pg_cron, a cada minuto] -->|POST com segredo| API[/api/cron/reminders/]
  API -->|lê lembretes vencidos| SB
  API -->|Web Push| PS[Serviço de push Apple/Google]
  PS --> SW
```

Algumas decisões:

- **Repositório como porta.** O quadro só conhece a interface `TaskRepository` ([`src/lib/tasks/repository.ts`](src/lib/tasks/repository.ts)). A mesma interface tem uma implementação com Supabase e outra com `localStorage`, que é o que permite a demonstração sem login.
- **Regras de negócio em funções puras.** O filtro por período, a ordenação e o envio de lembretes ficam em `src/lib/tasks` e são testados sem banco nem navegador. O envio recebe as dependências por injeção (`sendDueReminders(deps, now)`).
- **Atualizações otimistas.** A interface muda na hora e desfaz a mudança se o servidor recusar.
- **Ordenação por posição fracionária.** Ao soltar um card entre dois outros, ele recebe a média das posições vizinhas, então só uma linha é gravada.
- **Banco como fonte da verdade dos lembretes.** Um trigger calcula `remind_at` e rearma o lembrete quando a data muda ([migration](supabase/migrations/20261130000000_init.sql)).
- **Login por código, não por link.** No iPhone, o app instalado e o Safari não compartilham cookies, então um link mágico faria login no lugar errado.

## Rodando localmente

Pré-requisitos: Node 22+.

```bash
npm install
npm run dev
```

Sem variáveis de ambiente, o app abre direto na demonstração em http://localhost:3000/demo.

Para usar com login e sincronização:

1. Crie um projeto gratuito no [Supabase](https://supabase.com) e rode o SQL de [`supabase/migrations`](supabase/migrations) no SQL Editor.
2. Em **Authentication → Email Templates → Magic Link**, inclua o código no e-mail, por exemplo `<p>Seu código: {{ .Token }}</p>`.
3. Gere as chaves de push com `npx web-push generate-vapid-keys`.
4. Copie `.env.example` para `.env.local` e preencha os valores.

## Deploy

1. Importe o repositório na [Vercel](https://vercel.com/new) e cadastre as mesmas variáveis do `.env.example`.
2. Depois do primeiro deploy, rode [`supabase/cron.sql`](supabase/cron.sql) no Supabase, trocando a URL do app e o `CRON_SECRET`.
3. No Supabase, em **Authentication → URL Configuration**, coloque a URL do app em *Site URL*.

### Notificações no iPhone

1. Abra o app no Safari.
2. Toque em Compartilhar e depois em **Adicionar à Tela de Início**.
3. Abra pelo ícone, entre e toque em **Ativar notificações**. Uma notificação de teste confirma que funcionou.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes unitários (Vitest) |
| `npm run lint` | ESLint |
| `npm run typecheck` | Verificação de tipos |
| `npm run build` | Build de produção |
| `npm run icons` | Gera os ícones do PWA |

## Estrutura

```
src/
  app/                  rotas (quadro, login, demo, API de push e cron)
  components/board/     quadro, colunas, cards e diálogo de tarefa
  components/pwa/       service worker e botão de notificações
  lib/tasks/            domínio: tipos, período, ordenação, lembretes, repositórios
  lib/push/             Web Push no navegador e no servidor
  lib/supabase/         clientes do Supabase
  proxy.ts              sessão e proteção das rotas
supabase/               migration do banco e agendamento do cron
public/sw.js            service worker (push e clique na notificação)
```

## Licença

[MIT](LICENSE)
