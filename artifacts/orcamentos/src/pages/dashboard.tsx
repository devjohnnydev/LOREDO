import { Link } from "wouter";
import { useGetProposalStats, useListProposals, getGetProposalStatsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatDate, STATUS_LABELS, STATUS_COLORS } from "@/lib/utils";
import { FileText, Building2, TrendingUp, CheckCircle, Plus, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const stats = useGetProposalStats({ query: { queryKey: getGetProposalStatsQueryKey() } });
  const proposals = useListProposals();

  const recentProposals = proposals.data?.slice(0, 5) ?? [];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="dashboard-title">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Visão geral do sistema de orçamentos</p>
        </div>
        <Link
          href="/orcamentos/novo"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          data-testid="button-novo-orcamento"
        >
          <Plus className="w-4 h-4" />
          Novo Orçamento
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total de Orçamentos"
          value={stats.isLoading ? "..." : String(stats.data?.total ?? 0)}
          icon={<FileText className="w-5 h-5 text-primary" />}
          sub={`${stats.data?.sent ?? 0} enviados`}
        />
        <StatCard
          label="Aprovados"
          value={stats.isLoading ? "..." : String(stats.data?.approved ?? 0)}
          icon={<CheckCircle className="w-5 h-5 text-green-600" />}
          sub={formatCurrency(stats.data?.approvedValue ?? 0)}
        />
        <StatCard
          label="Valor Total"
          value={stats.isLoading ? "..." : formatCurrency(stats.data?.totalValue ?? 0)}
          icon={<TrendingUp className="w-5 h-5 text-primary" />}
          sub={`${stats.data?.draft ?? 0} rascunhos`}
        />
        <StatCard
          label="Empresas"
          value="Cadastradas"
          icon={<Building2 className="w-5 h-5 text-primary" />}
          sub={
            <Link href="/empresas" className="text-primary hover:underline text-xs">
              Ver todas
            </Link>
          }
        />
      </div>

      {/* Status breakdown */}
      {stats.data && (
        <div className="bg-card border border-card-border rounded-xl p-5 mb-6 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4">Status dos Orçamentos</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {(["draft","sent","approved","rejected"] as const).map((s) => (
              <div key={s} className="text-center">
                <p className="text-2xl font-bold text-foreground">{stats.data?.[s] ?? 0}</p>
                <span className={cn("inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium", STATUS_COLORS[s])}>
                  {STATUS_LABELS[s]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent proposals */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Orçamentos Recentes</h2>
          <Link href="/orcamentos" className="text-xs text-primary hover:underline flex items-center gap-1" data-testid="link-ver-todos">
            Ver todos <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {proposals.isLoading ? (
          <div className="p-8 text-center text-muted-foreground text-sm">Carregando...</div>
        ) : recentProposals.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground text-sm">
            Nenhum orçamento criado ainda.{" "}
            <Link href="/orcamentos/novo" className="text-primary hover:underline">Criar primeiro</Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {recentProposals.map((p) => (
              <Link
                key={p.id}
                href={`/orcamentos/${p.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-accent/50 transition-colors"
                data-testid={`proposal-row-${p.id}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">Nº {p.numero}</p>
                    <p className="text-xs text-muted-foreground truncate">{p.company?.razaoSocial ?? "—"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0 ml-4">
                  <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", STATUS_COLORS[p.status ?? "draft"])}>
                    {STATUS_LABELS[p.status ?? "draft"]}
                  </span>
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-semibold text-foreground">{formatCurrency(p.totalValue)}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(p.createdAt)}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, sub }: {
  label: string;
  value: string;
  icon: React.ReactNode;
  sub: React.ReactNode;
}) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
        <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center">
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{sub}</p>
    </div>
  );
}
