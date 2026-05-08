import { useState } from "react";
import { Link } from "wouter";
import { useListCompanies, useDeleteCompany, getListCompaniesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate } from "@/lib/utils";
import { Plus, Search, Building2, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function EmpresasPage() {
  const [search, setSearch] = useState("");
  const { data: companies, isLoading } = useListCompanies();
  const deleteCompany = useDeleteCompany();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = (companies ?? []).filter((c) =>
    c.razaoSocial.toLowerCase().includes(search.toLowerCase()) ||
    (c.nomeFantasia ?? "").toLowerCase().includes(search.toLowerCase()) ||
    c.cnpj.includes(search)
  );

  async function handleDelete(id: number, name: string) {
    if (!confirm(`Deseja excluir a empresa "${name}"?`)) return;
    deleteCompany.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
        toast({ title: "Empresa excluída com sucesso" });
      },
      onError: () => {
        toast({ title: "Erro ao excluir empresa", variant: "destructive" });
      },
    });
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Empresas</h1>
          <p className="text-muted-foreground text-sm mt-1">Cadastro de fornecedores</p>
        </div>
        <Link
          href="/empresas/nova"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity shrink-0"
          data-testid="button-nova-empresa"
        >
          <Plus className="w-4 h-4" />
          Nova Empresa
        </Link>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="search"
          placeholder="Buscar por razão social, nome fantasia ou CNPJ..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          data-testid="input-search-empresa"
        />
      </div>

      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground text-sm">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">
              {search ? "Nenhuma empresa encontrada." : "Nenhuma empresa cadastrada."}
            </p>
            {!search && (
              <Link href="/empresas/nova" className="mt-3 inline-block text-primary text-sm hover:underline">
                Cadastrar primeira empresa
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Razão Social</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">CNPJ</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Contato</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Cidade/UF</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Cadastro</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((company) => (
                  <tr key={company.id} className="hover:bg-accent/30 transition-colors" data-testid={`empresa-row-${company.id}`}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{company.razaoSocial}</p>
                      {company.nomeFantasia && (
                        <p className="text-xs text-muted-foreground">{company.nomeFantasia}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{company.cnpj}</td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      {company.email && <p className="text-foreground">{company.email}</p>}
                      {company.telefone && <p className="text-xs text-muted-foreground">{company.telefone}</p>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">
                      {company.municipio && company.uf ? `${company.municipio}/${company.uf}` : company.municipio || company.uf || "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">{formatDate(company.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <Link
                          href={`/empresas/${company.id}/editar`}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                          data-testid={`button-edit-empresa-${company.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(company.id, company.razaoSocial)}
                          className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                          data-testid={`button-delete-empresa-${company.id}`}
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
