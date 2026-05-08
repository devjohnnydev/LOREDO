import { useState } from "react";
import { Link } from "wouter";
import { useListProposals, useDeleteProposal, getListProposalsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate, STATUS_LABELS, STATUS_COLORS } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Plus, Search, FileText, Pencil, Trash2, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function OrcamentosPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const { data: proposals, isLoading } = useListProposals();
  const deleteProposal = useDeleteProposal();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = (proposals ?? []).filter((p) => {
    const matchesSearch =
      p.numero?.toLowerCase().includes(search.toLowerCase()) ||
      (p.company?.razaoSocial ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (p.lojaObra ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  async function handleDelete(id: number, numero: string) {
    if (!confirm(`Deseja excluir o orçamento Nº ${numero}?`)) return;
    deleteProposal.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProposalsQueryKey() });
        toast({ title: "Orçamento excluído com sucesso" });
      },
      onError: () => toast({ title: "Erro ao excluir orçamento", variant: "destructive" }),
    });
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Orçamentos</h1>
          <p className="text-muted-foreground text-sm mt-1">{proposals?.length ?? 0} orçamentos cadastrados</p>
        </div>
        <Link
          href="/orcamentos/novo"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity shrink-0"
          data-testid="button-novo-orcamento"
        >
          <Plus className="w-4 h-4" />
          Novo Orçamento
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="search"
            placeholder="Buscar por número, empresa ou loja/obra..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid="input-search-orcamento"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          data-testid="select-status-filter"
        >
          <option value="">Todos os status</option>
          <option value="draft">Rascunho</option>
          <option value="sent">Enviado</option>
          <option value="approved">Aprovado</option>
          <option value="rejected">Rejeitado</option>
        </select>
      </div>

      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground text-sm">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">
              {search || statusFilter ? "Nenhum orçamento encontrado." : "Nenhum orçamento criado."}
            </p>
            {!search && !statusFilter && (
              <Link href="/orcamentos/novo" className="mt-3 inline-block text-primary text-sm hover:underline">
                Criar primeiro orçamento
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Nº / Empresa</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Loja/Obra</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Total</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Data</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-accent/30 transition-colors" data-testid={`orcamento-row-${p.id}`}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">Nº {p.numero}</p>
                      <p className="text-xs text-muted-foreground">{p.company?.razaoSocial ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{p.lojaObra || "—"}</td>
                    <td className="px-4 py-3">
                      <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", STATUS_COLORS[p.status ?? "draft"])}>
                        {STATUS_LABELS[p.status ?? "draft"]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-foreground hidden sm:table-cell">
                      {formatCurrency(p.totalValue)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">{formatDate(p.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <Link
                          href={`/orcamentos/${p.id}`}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                          data-testid={`button-view-orcamento-${p.id}`}
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/orcamentos/${p.id}/editar`}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                          data-testid={`button-edit-orcamento-${p.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(p.id, p.numero ?? "")}
                          className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                          data-testid={`button-delete-orcamento-${p.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
