import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateProposal,
  useUpdateProposal,
  useListCompanies,
  getListProposalsQueryKey,
  getGetProposalStatsQueryKey,
} from "@workspace/api-client-react";
import type { ProposalDetail } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";

const itemSchema = z.object({
  codigoServico: z.string().optional(),
  descricao: z.string().min(1, "Descrição obrigatória"),
  ncm: z.string().optional(),
  unidade: z.string().optional(),
  quantidade: z.coerce.number().min(0.0001, "Informe a quantidade"),
  valorUnitario: z.coerce.number().min(0, "Informe o valor"),
});

const proposalSchema = z.object({
  companyId: z.coerce.number().min(1, "Selecione uma empresa"),
  lojaObra: z.string().optional(),
  chamado: z.string().optional(),
  dataPropostal: z.string().optional(),
  prazoPagamento: z.string().optional(),
  prazoEntrega: z.string().optional(),
  garantiaEquipamentos: z.string().optional(),
  garantiaServicos: z.string().optional(),
  aliquotaInss: z.coerce.number().min(0).max(100).default(0),
  aliquotaIss: z.coerce.number().min(0).max(100).default(0),
  aliquotaPcc: z.coerce.number().min(0).max(100).default(0),
  desconto: z.coerce.number().min(0).default(0),
  observacoes: z.string().optional(),
  descricaoServico: z.string().optional(),
  items: z.array(itemSchema).min(1, "Adicione pelo menos um item"),
});

type FormData = z.infer<typeof proposalSchema>;

interface Props {
  proposal?: ProposalDetail;
  mode: "create" | "edit";
}

export default function ProposalForm({ proposal, mode }: Props) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companies } = useListCompanies();
  const createProposal = useCreateProposal();
  const updateProposal = useUpdateProposal();

  const form = useForm<FormData>({
    resolver: zodResolver(proposalSchema),
    defaultValues: {
      companyId: proposal?.companyId ?? 0,
      lojaObra: proposal?.lojaObra ?? "",
      chamado: proposal?.chamado ?? "",
      dataPropostal: proposal?.dataPropostal ?? new Date().toISOString().split("T")[0],
      prazoPagamento: proposal?.prazoPagamento ?? "28 dias",
      prazoEntrega: proposal?.prazoEntrega ?? "10 úteis",
      garantiaEquipamentos: proposal?.garantiaEquipamentos ?? "1 ano",
      garantiaServicos: proposal?.garantiaServicos ?? "1 ano",
      aliquotaInss: parseFloat(String(proposal?.aliquotaInss ?? 0)),
      aliquotaIss: parseFloat(String(proposal?.aliquotaIss ?? 0)),
      aliquotaPcc: parseFloat(String(proposal?.aliquotaPcc ?? 0)),
      desconto: parseFloat(String(proposal?.desconto ?? 0)),
      observacoes: proposal?.observacoes ?? "",
      descricaoServico: proposal?.descricaoServico ?? "",
      items: proposal?.items?.map((i) => ({
        codigoServico: i.codigoServico ?? "",
        descricao: i.descricao,
        ncm: i.ncm ?? "",
        unidade: i.unidade ?? "Serv",
        quantidade: parseFloat(i.quantidade),
        valorUnitario: parseFloat(i.valorUnitario),
      })) ?? [{ codigoServico: "", descricao: "", ncm: "", unidade: "Serv", quantidade: 1, valorUnitario: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "items" });
  const watchedItems = form.watch("items");
  const watchedDesconto = form.watch("desconto") ?? 0;

  const totalBruto = watchedItems.reduce(
    (sum, item) => sum + (Number(item.quantidade) || 0) * (Number(item.valorUnitario) || 0),
    0
  );
  const totalLiquido = totalBruto - Number(watchedDesconto);

  async function onSubmit(data: FormData) {
    const payload = {
      ...data,
      lojaObra: data.lojaObra || undefined,
      chamado: data.chamado || undefined,
      dataPropostal: data.dataPropostal || undefined,
      prazoPagamento: data.prazoPagamento || undefined,
      prazoEntrega: data.prazoEntrega || undefined,
      garantiaEquipamentos: data.garantiaEquipamentos || undefined,
      garantiaServicos: data.garantiaServicos || undefined,
      observacoes: data.observacoes || undefined,
      descricaoServico: data.descricaoServico || undefined,
    };

    if (mode === "create") {
      createProposal.mutate({ data: payload }, {
        onSuccess: (created) => {
          queryClient.invalidateQueries({ queryKey: getListProposalsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetProposalStatsQueryKey() });
          toast({ title: "Orçamento criado com sucesso!" });
          setLocation(`/orcamentos/${created.id}`);
        },
        onError: () => toast({ title: "Erro ao criar orçamento", variant: "destructive" }),
      });
    } else {
      updateProposal.mutate({ id: proposal!.id, data: payload }, {
        onSuccess: (updated) => {
          queryClient.invalidateQueries({ queryKey: getListProposalsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetProposalStatsQueryKey() });
          toast({ title: "Orçamento atualizado com sucesso!" });
          setLocation(`/orcamentos/${updated.id}`);
        },
        onError: () => toast({ title: "Erro ao atualizar orçamento", variant: "destructive" }),
      });
    }
  }

  const isPending = createProposal.isPending || updateProposal.isPending;

  return (
    <div className="p-6 max-w-5xl mx-auto pb-12">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/orcamentos" className="p-2 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">{mode === "create" ? "Novo Orçamento" : "Editar Orçamento"}</h1>
          <p className="text-muted-foreground text-sm mt-1">Proposta de prestação de serviços</p>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Cabeçalho */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4 pb-2 border-b border-border">Dados da Proposta</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 lg:col-span-3">
              <Field label="Empresa (Fornecedor) *" error={form.formState.errors.companyId?.message}>
                <select {...form.register("companyId")} className={inputClass} data-testid="select-empresa">
                  <option value={0}>Selecione uma empresa...</option>
                  {(companies ?? []).map((c) => (
                    <option key={c.id} value={c.id}>{c.razaoSocial}{c.nomeFantasia ? ` — ${c.nomeFantasia}` : ""}</option>
                  ))}
                </select>
                {companies?.length === 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    <Link href="/empresas/nova" className="text-primary hover:underline">Cadastre uma empresa</Link> primeiro.
                  </p>
                )}
              </Field>
            </div>
            <Field label="Loja / Obra">
              <input {...form.register("lojaObra")} placeholder="Ex: Loja 081 - Mogilar" className={inputClass} data-testid="input-loja-obra" />
            </Field>
            <Field label="Chamado">
              <input {...form.register("chamado")} placeholder="OM, OS..." className={inputClass} data-testid="input-chamado" />
            </Field>
            <Field label="Data da Proposta">
              <input {...form.register("dataPropostal")} type="date" className={inputClass} data-testid="input-data-proposta" />
            </Field>
          </div>
        </div>

        {/* Itens */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Itens do Orçamento</h2>
            <button
              type="button"
              onClick={() => append({ codigoServico: "", descricao: "", ncm: "", unidade: "Serv", quantidade: 1, valorUnitario: 0 })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary border border-primary/30 hover:bg-primary/10 rounded-lg transition-colors"
              data-testid="button-add-item"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar Item
            </button>
          </div>

          {form.formState.errors.items?.root && (
            <p className="text-xs text-destructive mb-3">{form.formState.errors.items.root.message}</p>
          )}

          <div className="space-y-3">
            {fields.map((field, index) => {
              const qty = Number(watchedItems[index]?.quantidade) || 0;
              const unit = Number(watchedItems[index]?.valorUnitario) || 0;
              const total = qty * unit;
              return (
                <div key={field.id} className="border border-border rounded-lg p-4 bg-muted/20" data-testid={`item-row-${index}`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-muted-foreground">Item {index + 1}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-primary">{formatCurrency(total)}</span>
                      {fields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          className="p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors"
                          data-testid={`button-remove-item-${index}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                    <div className="col-span-1">
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Código</label>
                      <input {...form.register(`items.${index}.codigoServico`)} placeholder="Código" className={inputClass} data-testid={`input-codigo-${index}`} />
                    </div>
                    <div className="col-span-2 sm:col-span-3 lg:col-span-2">
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Descrição *</label>
                      <input {...form.register(`items.${index}.descricao`)} placeholder="Descrição do serviço" className={inputClass} data-testid={`input-descricao-${index}`} />
                      {form.formState.errors.items?.[index]?.descricao && (
                        <p className="text-xs text-destructive mt-0.5">{form.formState.errors.items[index]?.descricao?.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">NCM</label>
                      <input {...form.register(`items.${index}.ncm`)} placeholder="NCM" className={inputClass} data-testid={`input-ncm-${index}`} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Unidade</label>
                      <input {...form.register(`items.${index}.unidade`)} placeholder="Serv" className={inputClass} data-testid={`input-unidade-${index}`} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Qtd.</label>
                      <input
                        {...form.register(`items.${index}.quantidade`)}
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="1"
                        className={inputClass}
                        data-testid={`input-quantidade-${index}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Valor Unit. (R$)</label>
                      <input
                        {...form.register(`items.${index}.valorUnitario`)}
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0,00"
                        className={inputClass}
                        data-testid={`input-valor-unit-${index}`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Totals */}
          <div className="mt-4 flex justify-end">
            <div className="bg-muted/40 border border-border rounded-lg px-5 py-3 min-w-56 text-sm">
              <div className="flex justify-between gap-6 mb-1">
                <span className="text-muted-foreground">Total Bruto:</span>
                <span className="font-semibold">{formatCurrency(totalBruto)}</span>
              </div>
              <div className="flex justify-between gap-6 mb-1">
                <span className="text-muted-foreground">Desconto:</span>
                <span className="font-semibold text-destructive">- {formatCurrency(Number(watchedDesconto))}</span>
              </div>
              <div className="border-t border-border pt-2 flex justify-between gap-6">
                <span className="font-semibold text-foreground">TOTAL:</span>
                <span className="font-bold text-primary">{formatCurrency(totalLiquido)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Condições */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4 pb-2 border-b border-border">Condições e Garantias</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Prazo de Pagamento">
              <input {...form.register("prazoPagamento")} placeholder="Ex: 28 dias" className={inputClass} data-testid="input-prazo-pagamento" />
            </Field>
            <Field label="Prazo de Entrega">
              <input {...form.register("prazoEntrega")} placeholder="Ex: 10 úteis" className={inputClass} data-testid="input-prazo-entrega" />
            </Field>
            <Field label="Garantia Equipamentos">
              <input {...form.register("garantiaEquipamentos")} placeholder="Ex: 1 ano" className={inputClass} data-testid="input-garantia-equip" />
            </Field>
            <Field label="Garantia Serviços">
              <input {...form.register("garantiaServicos")} placeholder="Ex: 1 ano" className={inputClass} data-testid="input-garantia-serv" />
            </Field>
          </div>
        </div>

        {/* Impostos */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4 pb-2 border-b border-border">Alíquotas e Desconto</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Field label="INSS (%)" error={form.formState.errors.aliquotaInss?.message}>
              <input {...form.register("aliquotaInss")} type="number" step="0.01" min="0" max="100" placeholder="0.0" className={inputClass} data-testid="input-aliquota-inss" />
            </Field>
            <Field label="ISS (%)" error={form.formState.errors.aliquotaIss?.message}>
              <input {...form.register("aliquotaIss")} type="number" step="0.01" min="0" max="100" placeholder="0.0" className={inputClass} data-testid="input-aliquota-iss" />
            </Field>
            <Field label="PCC (%)" error={form.formState.errors.aliquotaPcc?.message}>
              <input {...form.register("aliquotaPcc")} type="number" step="0.01" min="0" max="100" placeholder="0.0" className={inputClass} data-testid="input-aliquota-pcc" />
            </Field>
            <Field label="Desconto (R$)" error={form.formState.errors.desconto?.message}>
              <input {...form.register("desconto")} type="number" step="0.01" min="0" placeholder="0,00" className={inputClass} data-testid="input-desconto" />
            </Field>
          </div>
        </div>

        {/* Observações */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4 pb-2 border-b border-border">Observações</h2>
          <div className="space-y-4">
            <Field label="Descrição do Serviço">
              <textarea {...form.register("descricaoServico")} rows={3} placeholder="Descrição detalhada do serviço..." className={`${inputClass} h-auto py-2 resize-none`} data-testid="textarea-descricao-servico" />
            </Field>
            <Field label="Observações Gerais">
              <textarea {...form.register("observacoes")} rows={3} placeholder="Observações adicionais..." className={`${inputClass} h-auto py-2 resize-none`} data-testid="textarea-observacoes" />
            </Field>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <Link href="/orcamentos" className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg hover:bg-accent transition-colors">
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
            data-testid="button-submit-orcamento"
          >
            {isPending ? "Salvando..." : mode === "create" ? "Criar Orçamento" : "Salvar Alterações"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
}

const inputClass = "w-full h-10 px-3 text-sm border border-input rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow";
