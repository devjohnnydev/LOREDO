# Sistema de Orçamentos

Sistema completo para criação e gestão de orçamentos/propostas comerciais para empresas brasileiras, com download em PDF e envio por e-mail.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — rodar o servidor API (porta 5000)
- `pnpm --filter @workspace/orcamentos run dev` — rodar o frontend (porta dinâmica)
- `pnpm run typecheck` — typecheck completo em todos os pacotes
- `pnpm run build` — typecheck + build de todos os pacotes
- `pnpm --filter @workspace/api-spec run codegen` — regenerar hooks e schemas Zod a partir da spec OpenAPI
- `pnpm --filter @workspace/db run push` — aplicar mudanças no schema do banco (dev only)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validação: Zod (zod/v4), drizzle-zod
- Codegen de API: Orval (a partir da spec OpenAPI)
- Email: nodemailer (SMTP)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — contrato OpenAPI (source of truth)
- `lib/db/src/schema/` — schema do banco: `companies.ts`, `proposals.ts`
- `artifacts/api-server/src/routes/` — rotas: `companies.ts`, `proposals.ts`
- `artifacts/orcamentos/src/` — frontend React
  - `pages/dashboard.tsx` — dashboard principal
  - `pages/empresas/` — cadastro e listagem de empresas
  - `pages/orcamentos/` — criação, listagem, detalhe e edição de orçamentos

## Architecture decisions

- OpenAPI-first: spec em `openapi.yaml` gera hooks React Query e schemas Zod automaticamente via Orval
- PDF via `window.print()` — o componente de detalhe do orçamento tem estilos `@media print` para gerar PDF diretamente do browser
- Email via nodemailer com SMTP configurável por variáveis de ambiente
- Cálculo de totais feito no frontend (em tempo real) e recalculado no backend ao salvar

## Product

- Cadastro de empresas fornecedoras (CNPJ, IE, Simples Nacional, endereço completo, contato)
- Criação de orçamentos com múltiplos itens (código, descrição, NCM, unidade, qty, valor)
- Campos fiscais: alíquotas INSS, ISS, PCC, desconto
- Condições: prazo de pagamento, prazo de entrega, garantias
- Download em PDF via impressão do browser
- Envio direto por e-mail (modal com destinatário, nome e mensagem)
- Gestão de status: Rascunho → Enviado → Aprovado / Rejeitado
- Dashboard com estatísticas (total, por status, valores)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Após mudanças na `openapi.yaml`, sempre rodar `pnpm --filter @workspace/api-spec run codegen` antes de usar os tipos gerados
- Para envio de email, configurar: `SMTP_HOST`, `SMTP_PORT` (default 587), `SMTP_USER`, `SMTP_PASS`
- A função de PDF usa `window.print()` — a página de detalhe do orçamento tem estilos de impressão prontos

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
