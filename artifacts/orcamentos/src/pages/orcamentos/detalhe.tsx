import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  useGetProposal,
  getGetProposalQueryKey,
  useSendProposalEmail,
  useUpdateProposal,
  getListProposalsQueryKey,
  getGetProposalStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate, STATUS_LABELS, STATUS_COLORS } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { ArrowLeft, Printer, Mail, Pencil, CheckCircle, XCircle, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props {
  params: { id: string };
}

export default function OrcamentoDetalhePage({ params }: Props) {
  const id = parseInt(params.id, 10);
  const [, setLocation] = useLocation();
  const { data: proposal, isLoading } = useGetProposal(id, {
    query: { enabled: !!id, queryKey: getGetProposalQueryKey(id) },
  });
  const sendEmail = useSendProposalEmail();
  const updateProposal = useUpdateProposal();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [emailModal, setEmailModal] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailName, setEmailName] = useState("");
  const [emailMsg, setEmailMsg] = useState("");

  function handlePrint() {
    window.print();
  }

  function handleSendEmail() {
    if (!emailTo) return;
    sendEmail.mutate(
      { id, data: { toEmail: emailTo, toName: emailName || undefined, message: emailMsg || undefined } },
      {
        onSuccess: (res) => {
          if (res.success) {
            toast({ title: "Email enviado com sucesso!" });
            setEmailModal(false);
            setEmailTo("");
            setEmailName("");
            setEmailMsg("");
            queryClient.invalidateQueries({ queryKey: getGetProposalQueryKey(id) });
            queryClient.invalidateQueries({ queryKey: getListProposalsQueryKey() });
          } else {
            toast({ title: res.message, variant: "destructive" });
          }
        },
        onError: () => toast({ title: "Erro ao enviar email", variant: "destructive" }),
      }
    );
  }

  function handleStatusChange(status: string) {
    if (!proposal) return;
    updateProposal.mutate(
      { id, data: { companyId: proposal.companyId, items: [], status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProposalQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getListProposalsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetProposalStatsQueryKey() });
          toast({ title: `Status atualizado para ${STATUS_LABELS[status]}` });
        },
      }
    );
  }

  if (isLoading) {
    return <div className="p-6 text-center text-muted-foreground">Carregando orçamento...</div>;
  }

  if (!proposal) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground mb-4">Orçamento não encontrado.</p>
        <Link href="/orcamentos" className="text-primary hover:underline">Voltar</Link>
      </div>
    );
  }

  const company = proposal.company;
  const items = proposal.items ?? [];
  const totalBruto = items.reduce((s, i) => s + parseFloat(i.valorTotal), 0);
  const desconto = parseFloat(String(proposal.desconto ?? 0));
  const totalNota = totalBruto - desconto;

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      {/* Actions bar - no print */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/orcamentos" className="p-2 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-foreground">Orçamento Nº {proposal.numero}</h1>
            <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mt-1", STATUS_COLORS[proposal.status ?? "draft"])}>
              {STATUS_LABELS[proposal.status ?? "draft"]}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {proposal.status === "draft" && (
            <button
              onClick={() => handleStatusChange("approved")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-700 bg-green-100 hover:bg-green-200 border border-green-200 rounded-lg transition-colors"
              data-testid="button-approve"
            >
              <CheckCircle className="w-3.5 h-3.5" /> Aprovar
            </button>
          )}
          {(proposal.status === "draft" || proposal.status === "sent") && (
            <button
              onClick={() => handleStatusChange("rejected")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-100 hover:bg-red-200 border border-red-200 rounded-lg transition-colors"
              data-testid="button-reject"
            >
              <XCircle className="w-3.5 h-3.5" /> Rejeitar
            </button>
          )}
          <Link
            href={`/orcamentos/${id}/editar`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground border border-border hover:bg-accent rounded-lg transition-colors"
            data-testid="button-edit"
          >
            <Pencil className="w-3.5 h-3.5" /> Editar
          </Link>
          <button
            onClick={() => setEmailModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary border border-primary/30 hover:bg-primary/10 rounded-lg transition-colors"
            data-testid="button-send-email"
          >
            <Send className="w-3.5 h-3.5" /> Enviar Email
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground hover:opacity-90 rounded-lg transition-opacity"
            data-testid="button-print"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Proposal document */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden print:shadow-none print:border-0 print:rounded-none">
        {/* Header with logo */}
        <div className="bg-primary px-6 py-5 print:bg-white print:border-b-2 print:border-gray-800">
          <div className="flex items-center justify-between gap-4">
            {/* Logo + company name */}
            <div className="flex items-center gap-4">
              <img
                src="/logo-loredo.png"
                alt="Loredo Manutenções"
                className="w-20 h-20 object-contain shrink-0 drop-shadow-sm print:w-16 print:h-16"
              />
              <div>
                <h2 className="text-lg font-bold text-primary-foreground print:text-gray-900 leading-tight">LOREDO MANUTENÇÕES</h2>
                <p className="text-primary-foreground/70 text-xs print:text-gray-500 mt-0.5">Atendimento de Qualidade</p>
                <p className="text-primary-foreground/60 text-xs print:text-gray-500">Tel: +55 11 96902-9360</p>
              </div>
            </div>
            {/* Proposal number */}
            <div className="text-right shrink-0">
              <p className="text-primary-foreground/60 text-xs print:text-gray-500 uppercase tracking-wide">Proposta de Orçamento</p>
              <p className="text-primary-foreground font-bold text-2xl print:text-gray-900">Nº {proposal.numero}</p>
              <p className="text-primary-foreground/70 text-xs print:text-gray-500 mt-1">{proposal.dataPropostal || formatDate(proposal.createdAt)}</p>
            </div>
          </div>

          {(proposal.lojaObra || proposal.chamado) && (
            <div className="mt-4 pt-3 border-t border-primary-foreground/20 print:border-gray-300 flex flex-wrap gap-6">
              {proposal.lojaObra && (
                <div>
                  <p className="text-xs text-primary-foreground/50 print:text-gray-500 uppercase tracking-wide">Loja / Obra</p>
                  <p className="text-sm font-medium text-primary-foreground print:text-gray-900">{proposal.lojaObra}</p>
                </div>
              )}
              {proposal.chamado && (
                <div>
                  <p className="text-xs text-primary-foreground/50 print:text-gray-500 uppercase tracking-wide">Chamado</p>
                  <p className="text-sm font-medium text-primary-foreground print:text-gray-900">{proposal.chamado}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Company data */}
        {company && (
          <div className="px-6 py-4 bg-muted/30 border-b border-border">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Dados de Faturamento (Fornecedor)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <InfoRow label="Razão Social" value={company.razaoSocial} />
              {company.nomeFantasia && <InfoRow label="Nome Fantasia" value={company.nomeFantasia} />}
              <InfoRow label="CNPJ" value={company.cnpj} />
              {company.ie && <InfoRow label="I.E." value={company.ie} />}
              <InfoRow label="Simples Nacional" value={company.optanteSimples ? "SIM" : "NÃO"} />
              {company.contato && <InfoRow label="Contato" value={company.contato} />}
              {company.telefone && <InfoRow label="Telefone" value={company.telefone} />}
              {company.email && <InfoRow label="E-mail" value={company.email} />}
              {company.endereco && <InfoRow label="Endereço" value={company.endereco} />}
              {company.bairro && <InfoRow label="Bairro" value={company.bairro} />}
              {company.cep && <InfoRow label="CEP" value={company.cep} />}
              {company.municipio && <InfoRow label="Município" value={`${company.municipio}${company.uf ? `/${company.uf}` : ""}`} />}
            </div>
          </div>
        )}

        {/* Payment conditions */}
        {(proposal.prazoPagamento || proposal.prazoEntrega) && (
          <div className="px-6 py-4 bg-muted/20 border-b border-border">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Condições</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {proposal.prazoPagamento && <InfoRow label="Prazo de Pagamento" value={proposal.prazoPagamento} />}
              {proposal.prazoEntrega && <InfoRow label="Prazo de Entrega" value={proposal.prazoEntrega} />}
              {proposal.garantiaEquipamentos && <InfoRow label="Garantia Equipamentos" value={proposal.garantiaEquipamentos} />}
              {proposal.garantiaServicos && <InfoRow label="Garantia Serviços" value={proposal.garantiaServicos} />}
            </div>
          </div>
        )}

        {/* Items table */}
        <div className="px-6 py-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Itens do Orçamento</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-border rounded-lg overflow-hidden">
              <thead>
                <tr className="bg-primary/10 print:bg-gray-100">
                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground border-b border-border">Código</th>
                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground border-b border-border">Descrição</th>
                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground border-b border-border hidden sm:table-cell">NCM</th>
                  <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground border-b border-border">Unid.</th>
                  <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground border-b border-border">Qtd.</th>
                  <th className="text-right px-3 py-2.5 text-xs font-semibold text-muted-foreground border-b border-border">Valor Unit.</th>
                  <th className="text-right px-3 py-2.5 text-xs font-semibold text-muted-foreground border-b border-border">Valor Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={item.id} className={i % 2 === 0 ? "bg-card" : "bg-muted/20"}>
                    <td className="px-3 py-2 text-muted-foreground border-b border-border/50">{item.codigoServico || "—"}</td>
                    <td className="px-3 py-2 text-foreground border-b border-border/50">{item.descricao}</td>
                    <td className="px-3 py-2 text-muted-foreground border-b border-border/50 hidden sm:table-cell">{item.ncm || "—"}</td>
                    <td className="px-3 py-2 text-center text-muted-foreground border-b border-border/50">{item.unidade || "Serv"}</td>
                    <td className="px-3 py-2 text-center text-foreground border-b border-border/50">{parseFloat(item.quantidade).toFixed(2)}</td>
                    <td className="px-3 py-2 text-right text-foreground border-b border-border/50">{formatCurrency(item.valorUnitario)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-foreground border-b border-border/50">{formatCurrency(item.valorTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Taxes & Totals */}
        <div className="px-6 py-4 border-t border-border">
          <div className="flex flex-col sm:flex-row gap-6 justify-between">
            {/* Taxes */}
            {(parseFloat(String(proposal.aliquotaInss ?? 0)) > 0 || parseFloat(String(proposal.aliquotaIss ?? 0)) > 0 || parseFloat(String(proposal.aliquotaPcc ?? 0)) > 0) && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Alíquotas</h3>
                <div className="space-y-1 text-sm">
                  <div className="flex gap-4">
                    <span className="text-muted-foreground">INSS:</span>
                    <span className="font-medium">{parseFloat(String(proposal.aliquotaInss ?? 0)).toFixed(1)}%</span>
                  </div>
                  <div className="flex gap-4">
                    <span className="text-muted-foreground">ISS:</span>
                    <span className="font-medium">{parseFloat(String(proposal.aliquotaIss ?? 0)).toFixed(1)}%</span>
                  </div>
                  <div className="flex gap-4">
                    <span className="text-muted-foreground">PCC:</span>
                    <span className="font-medium">{parseFloat(String(proposal.aliquotaPcc ?? 0)).toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Totals */}
            <div className="sm:text-right">
              <div className="inline-block bg-muted/40 border border-border rounded-lg p-4 min-w-56">
                <div className="flex justify-between gap-6 text-sm mb-1">
                  <span className="text-muted-foreground">Total Bruto:</span>
                  <span className="font-medium">{formatCurrency(totalBruto)}</span>
                </div>
                {desconto > 0 && (
                  <div className="flex justify-between gap-6 text-sm mb-1">
                    <span className="text-muted-foreground">Desconto:</span>
                    <span className="font-medium text-destructive">- {formatCurrency(desconto)}</span>
                  </div>
                )}
                <div className="border-t border-border mt-2 pt-2 flex justify-between gap-6">
                  <span className="text-sm font-semibold text-foreground">TOTAL DA NOTA:</span>
                  <span className="text-lg font-bold text-primary">{formatCurrency(totalNota)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Observations */}
        {(proposal.observacoes || proposal.descricaoServico) && (
          <div className="px-6 py-4 border-t border-border bg-muted/20">
            {proposal.descricaoServico && (
              <div className="mb-3">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Descrição do Serviço</h3>
                <p className="text-sm text-foreground">{proposal.descricaoServico}</p>
              </div>
            )}
            {proposal.observacoes && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Observações</h3>
                <p className="text-sm text-foreground">{proposal.observacoes}</p>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/logo-loredo.png" alt="Loredo" className="w-8 h-8 object-contain opacity-60" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">Loredo Manutenções</p>
              <p className="text-xs text-muted-foreground/60">Tel: +55 11 96902-9360</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground/50 text-right">Este conteúdo é CONFIDENCIAL</p>
        </div>
      </div>

      {/* Email modal */}
      {emailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-card-border rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-border">
              <Mail className="w-5 h-5 text-primary" />
              <h3 className="font-semibold text-foreground">Enviar Orçamento por E-mail</h3>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">E-mail do destinatário *</label>
                <input
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="destinatario@email.com"
                  className="w-full h-10 px-3 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                  data-testid="input-email-to"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Nome do destinatário</label>
                <input
                  type="text"
                  value={emailName}
                  onChange={(e) => setEmailName(e.target.value)}
                  placeholder="Nome do destinatário"
                  className="w-full h-10 px-3 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                  data-testid="input-email-name"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Mensagem adicional</label>
                <textarea
                  value={emailMsg}
                  onChange={(e) => setEmailMsg(e.target.value)}
                  placeholder="Mensagem opcional..."
                  rows={3}
                  className="w-full px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  data-testid="textarea-email-message"
                />
              </div>
            </div>
            <div className="px-5 py-4 border-t border-border flex gap-3 justify-end">
              <button
                onClick={() => setEmailModal(false)}
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg hover:bg-accent transition-colors"
                data-testid="button-cancel-email"
              >
                Cancelar
              </button>
              <button
                onClick={handleSendEmail}
                disabled={!emailTo || sendEmail.isPending}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
                data-testid="button-confirm-send-email"
              >
                <Send className="w-3.5 h-3.5" />
                {sendEmail.isPending ? "Enviando..." : "Enviar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground font-medium">{value}</p>
    </div>
  );
}
