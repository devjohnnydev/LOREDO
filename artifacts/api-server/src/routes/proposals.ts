import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, companiesTable, proposalsTable, proposalItemsTable } from "@workspace/db";
import {
  CreateProposalBody,
  UpdateProposalBody,
  GetProposalParams,
  UpdateProposalParams,
  DeleteProposalParams,
  SendProposalEmailParams,
  SendProposalEmailBody,
} from "@workspace/api-zod";
import nodemailer from "nodemailer";

const router: IRouter = Router();

function generateProposalNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `${year}${month}${day}${rand}`;
}

router.get("/proposals/stats", async (_req, res): Promise<void> => {
  const rows = await db.select().from(proposalsTable);
  const total = rows.length;
  const draft = rows.filter((r) => r.status === "draft").length;
  const sent = rows.filter((r) => r.status === "sent").length;
  const approved = rows.filter((r) => r.status === "approved").length;
  const rejected = rows.filter((r) => r.status === "rejected").length;
  const totalValue = rows.reduce((sum, r) => sum + parseFloat(r.totalValue ?? "0"), 0);
  const approvedValue = rows
    .filter((r) => r.status === "approved")
    .reduce((sum, r) => sum + parseFloat(r.totalValue ?? "0"), 0);
  res.json({ total, draft, sent, approved, rejected, totalValue, approvedValue });
});

router.get("/proposals", async (_req, res): Promise<void> => {
  const proposals = await db
    .select({
      id: proposalsTable.id,
      numero: proposalsTable.numero,
      companyId: proposalsTable.companyId,
      lojaObra: proposalsTable.lojaObra,
      chamado: proposalsTable.chamado,
      dataPropostal: proposalsTable.dataPropostal,
      prazoPagamento: proposalsTable.prazoPagamento,
      prazoEntrega: proposalsTable.prazoEntrega,
      garantiaEquipamentos: proposalsTable.garantiaEquipamentos,
      garantiaServicos: proposalsTable.garantiaServicos,
      aliquotaInss: proposalsTable.aliquotaInss,
      aliquotaIss: proposalsTable.aliquotaIss,
      aliquotaPcc: proposalsTable.aliquotaPcc,
      desconto: proposalsTable.desconto,
      observacoes: proposalsTable.observacoes,
      descricaoServico: proposalsTable.descricaoServico,
      status: proposalsTable.status,
      totalValue: proposalsTable.totalValue,
      createdAt: proposalsTable.createdAt,
      company: {
        id: companiesTable.id,
        razaoSocial: companiesTable.razaoSocial,
        nomeFantasia: companiesTable.nomeFantasia,
        cnpj: companiesTable.cnpj,
        ie: companiesTable.ie,
        optanteSimples: companiesTable.optanteSimples,
        contato: companiesTable.contato,
        telefone: companiesTable.telefone,
        email: companiesTable.email,
        endereco: companiesTable.endereco,
        bairro: companiesTable.bairro,
        cep: companiesTable.cep,
        municipio: companiesTable.municipio,
        uf: companiesTable.uf,
        createdAt: companiesTable.createdAt,
      },
    })
    .from(proposalsTable)
    .leftJoin(companiesTable, eq(proposalsTable.companyId, companiesTable.id))
    .orderBy(desc(proposalsTable.createdAt));
  res.json(proposals);
});

router.post("/proposals", async (req, res): Promise<void> => {
  const parsed = CreateProposalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { items, ...proposalData } = parsed.data;

  const totalValue = items.reduce(
    (sum: number, item: { quantidade: number; valorUnitario: number }) =>
      sum + item.quantidade * item.valorUnitario,
    0
  );
  const desconto = proposalData.desconto ?? 0;
  const finalTotal = totalValue - Number(desconto);

  const [proposal] = await db
    .insert(proposalsTable)
    .values({
      ...proposalData,
      numero: generateProposalNumber(),
      totalValue: String(finalTotal),
    })
    .returning();

  if (items && items.length > 0) {
    await db.insert(proposalItemsTable).values(
      items.map((item: { codigoServico?: string; descricao: string; ncm?: string; unidade?: string; quantidade: number; valorUnitario: number }) => ({
        proposalId: proposal.id,
        codigoServico: item.codigoServico,
        descricao: item.descricao,
        ncm: item.ncm,
        unidade: item.unidade,
        quantidade: String(item.quantidade),
        valorUnitario: String(item.valorUnitario),
        valorTotal: String(item.quantidade * item.valorUnitario),
      }))
    );
  }

  const [fullProposal] = await db
    .select()
    .from(proposalsTable)
    .where(eq(proposalsTable.id, proposal.id));

  const propItems = await db
    .select()
    .from(proposalItemsTable)
    .where(eq(proposalItemsTable.proposalId, proposal.id));

  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.id, proposalData.companyId));

  res.status(201).json({ ...fullProposal, company, items: propItems });
});

router.get("/proposals/:id", async (req, res): Promise<void> => {
  const params = GetProposalParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [proposal] = await db
    .select()
    .from(proposalsTable)
    .where(eq(proposalsTable.id, params.data.id));

  if (!proposal) {
    res.status(404).json({ error: "Orçamento não encontrado" });
    return;
  }

  const items = await db
    .select()
    .from(proposalItemsTable)
    .where(eq(proposalItemsTable.proposalId, proposal.id));

  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.id, proposal.companyId));

  res.json({ ...proposal, company, items });
});

router.put("/proposals/:id", async (req, res): Promise<void> => {
  const params = UpdateProposalParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateProposalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { items, ...proposalData } = parsed.data;

  let totalValue: number | undefined;
  if (items) {
    totalValue = items.reduce(
      (sum: number, item: { quantidade: number; valorUnitario: number }) =>
        sum + item.quantidade * item.valorUnitario,
      0
    );
    const desconto = proposalData.desconto ?? 0;
    totalValue = totalValue - Number(desconto);
  }

  const [proposal] = await db
    .update(proposalsTable)
    .set({
      ...proposalData,
      ...(totalValue !== undefined ? { totalValue: String(totalValue) } : {}),
    })
    .where(eq(proposalsTable.id, params.data.id))
    .returning();

  if (!proposal) {
    res.status(404).json({ error: "Orçamento não encontrado" });
    return;
  }

  if (items) {
    await db
      .delete(proposalItemsTable)
      .where(eq(proposalItemsTable.proposalId, proposal.id));

    await db.insert(proposalItemsTable).values(
      items.map((item: { codigoServico?: string; descricao: string; ncm?: string; unidade?: string; quantidade: number; valorUnitario: number }) => ({
        proposalId: proposal.id,
        codigoServico: item.codigoServico,
        descricao: item.descricao,
        ncm: item.ncm,
        unidade: item.unidade,
        quantidade: String(item.quantidade),
        valorUnitario: String(item.valorUnitario),
        valorTotal: String(item.quantidade * item.valorUnitario),
      }))
    );
  }

  const propItems = await db
    .select()
    .from(proposalItemsTable)
    .where(eq(proposalItemsTable.proposalId, proposal.id));

  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.id, proposal.companyId));

  res.json({ ...proposal, company, items: propItems });
});

router.delete("/proposals/:id", async (req, res): Promise<void> => {
  const params = DeleteProposalParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [proposal] = await db
    .delete(proposalsTable)
    .where(eq(proposalsTable.id, params.data.id))
    .returning();
  if (!proposal) {
    res.status(404).json({ error: "Orçamento não encontrado" });
    return;
  }
  res.sendStatus(204);
});

router.post("/proposals/:id/send-email", async (req, res): Promise<void> => {
  const params = SendProposalEmailParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = SendProposalEmailBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [proposal] = await db
    .select()
    .from(proposalsTable)
    .where(eq(proposalsTable.id, params.data.id));

  if (!proposal) {
    res.status(404).json({ error: "Orçamento não encontrado" });
    return;
  }

  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.id, proposal.companyId));

  const items = await db
    .select()
    .from(proposalItemsTable)
    .where(eq(proposalItemsTable.proposalId, proposal.id));

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT ?? "587");
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpHost || !smtpUser || !smtpPass) {
    res.status(500).json({
      success: false,
      message: "Configuração de email não encontrada. Configure SMTP_HOST, SMTP_USER e SMTP_PASS.",
    });
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  const itemsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px;border:1px solid #ddd">${item.codigoServico ?? ""}</td>
        <td style="padding:8px;border:1px solid #ddd">${item.descricao}</td>
        <td style="padding:8px;border:1px solid #ddd">${item.unidade ?? "Serv"}</td>
        <td style="padding:8px;border:1px solid #ddd">${item.quantidade}</td>
        <td style="padding:8px;border:1px solid #ddd">R$ ${parseFloat(item.valorUnitario).toFixed(2)}</td>
        <td style="padding:8px;border:1px solid #ddd">R$ ${parseFloat(item.valorTotal).toFixed(2)}</td>
      </tr>`
    )
    .join("");

  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:800px;margin:0 auto">
      <h2 style="color:#1e40af">Proposta de Orçamento Nº ${proposal.numero}</h2>
      <p><strong>Data:</strong> ${proposal.dataPropostal ?? new Date().toLocaleDateString("pt-BR")}</p>
      ${proposal.lojaObra ? `<p><strong>Loja/Obra:</strong> ${proposal.lojaObra}</p>` : ""}
      ${proposal.chamado ? `<p><strong>Chamado:</strong> ${proposal.chamado}</p>` : ""}

      <h3>Dados do Fornecedor</h3>
      <p><strong>Razão Social:</strong> ${company?.razaoSocial ?? ""}</p>
      ${company?.nomeFantasia ? `<p><strong>Nome Fantasia:</strong> ${company.nomeFantasia}</p>` : ""}
      <p><strong>CNPJ:</strong> ${company?.cnpj ?? ""}</p>
      ${company?.email ? `<p><strong>Email:</strong> ${company.email}</p>` : ""}
      ${company?.telefone ? `<p><strong>Telefone:</strong> ${company.telefone}</p>` : ""}

      <h3>Itens</h3>
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr style="background:#1e40af;color:white">
            <th style="padding:8px;border:1px solid #ddd">Código</th>
            <th style="padding:8px;border:1px solid #ddd">Descrição</th>
            <th style="padding:8px;border:1px solid #ddd">Unidade</th>
            <th style="padding:8px;border:1px solid #ddd">Qtd</th>
            <th style="padding:8px;border:1px solid #ddd">Valor Unit.</th>
            <th style="padding:8px;border:1px solid #ddd">Valor Total</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>

      <div style="margin-top:16px;text-align:right">
        <p><strong>Desconto:</strong> R$ ${parseFloat(String(proposal.desconto ?? 0)).toFixed(2)}</p>
        <p style="font-size:18px"><strong>TOTAL DA PROPOSTA: R$ ${parseFloat(proposal.totalValue).toFixed(2)}</strong></p>
      </div>

      ${proposal.prazoPagamento ? `<p><strong>Prazo de Pagamento:</strong> ${proposal.prazoPagamento}</p>` : ""}
      ${proposal.prazoEntrega ? `<p><strong>Prazo de Entrega:</strong> ${proposal.prazoEntrega}</p>` : ""}
      ${proposal.observacoes ? `<p><strong>Observações:</strong> ${proposal.observacoes}</p>` : ""}
      ${body.data.message ? `<p><strong>Mensagem:</strong> ${body.data.message}</p>` : ""}
    </div>
  `;

  try {
    await transporter.sendMail({
      from: smtpUser,
      to: body.data.toEmail,
      subject: `Proposta de Orçamento Nº ${proposal.numero} - ${company?.razaoSocial ?? ""}`,
      html: htmlBody,
    });

    await db
      .update(proposalsTable)
      .set({ status: "sent" })
      .where(eq(proposalsTable.id, proposal.id));

    res.json({ success: true, message: "Email enviado com sucesso!" });
  } catch (err) {
    res.status(500).json({ success: false, message: `Erro ao enviar email: ${String(err)}` });
  }
});

export default router;
