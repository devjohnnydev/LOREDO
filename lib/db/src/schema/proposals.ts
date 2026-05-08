import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";

export const proposalsTable = pgTable("proposals", {
  id: serial("id").primaryKey(),
  numero: text("numero").notNull(),
  companyId: integer("company_id").references(() => companiesTable.id).notNull(),
  lojaObra: text("loja_obra"),
  chamado: text("chamado"),
  dataPropostal: text("data_propostal"),
  prazoPagamento: text("prazo_pagamento"),
  prazoEntrega: text("prazo_entrega"),
  garantiaEquipamentos: text("garantia_equipamentos"),
  garantiaServicos: text("garantia_servicos"),
  aliquotaInss: numeric("aliquota_inss", { precision: 5, scale: 2 }).default("0"),
  aliquotaIss: numeric("aliquota_iss", { precision: 5, scale: 2 }).default("0"),
  aliquotaPcc: numeric("aliquota_pcc", { precision: 5, scale: 2 }).default("0"),
  desconto: numeric("desconto", { precision: 12, scale: 2 }).default("0"),
  observacoes: text("observacoes"),
  descricaoServico: text("descricao_servico"),
  status: text("status").notNull().default("draft"),
  totalValue: numeric("total_value", { precision: 12, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const proposalItemsTable = pgTable("proposal_items", {
  id: serial("id").primaryKey(),
  proposalId: integer("proposal_id").references(() => proposalsTable.id, { onDelete: "cascade" }).notNull(),
  codigoServico: text("codigo_servico"),
  descricao: text("descricao").notNull(),
  ncm: text("ncm"),
  unidade: text("unidade"),
  quantidade: numeric("quantidade", { precision: 12, scale: 4 }).notNull(),
  valorUnitario: numeric("valor_unitario", { precision: 12, scale: 2 }).notNull(),
  valorTotal: numeric("valor_total", { precision: 12, scale: 2 }).notNull(),
});

export const insertProposalSchema = createInsertSchema(proposalsTable).omit({ id: true, createdAt: true });
export const insertProposalItemSchema = createInsertSchema(proposalItemsTable).omit({ id: true });

export type InsertProposal = z.infer<typeof insertProposalSchema>;
export type InsertProposalItem = z.infer<typeof insertProposalItemSchema>;
export type Proposal = typeof proposalsTable.$inferSelect;
export type ProposalItem = typeof proposalItemsTable.$inferSelect;
