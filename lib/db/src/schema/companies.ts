import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const companiesTable = pgTable("companies", {
  id: serial("id").primaryKey(),
  razaoSocial: text("razao_social").notNull(),
  nomeFantasia: text("nome_fantasia"),
  cnpj: text("cnpj").notNull(),
  ie: text("ie"),
  optanteSimples: boolean("optante_simples").notNull().default(false),
  contato: text("contato"),
  telefone: text("telefone"),
  email: text("email"),
  endereco: text("endereco"),
  bairro: text("bairro"),
  cep: text("cep"),
  municipio: text("municipio"),
  uf: text("uf"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCompanySchema = createInsertSchema(companiesTable).omit({ id: true, createdAt: true });
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companiesTable.$inferSelect;
