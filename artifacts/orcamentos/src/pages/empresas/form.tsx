import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateCompany, useUpdateCompany, getListCompaniesQueryKey } from "@workspace/api-client-react";
import type { Company } from "@workspace/api-client-react";
import { UF_LIST } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

const companySchema = z.object({
  razaoSocial: z.string().min(1, "Razão Social é obrigatória"),
  nomeFantasia: z.string().optional(),
  cnpj: z.string().min(1, "CNPJ é obrigatório"),
  ie: z.string().optional(),
  optanteSimples: z.boolean().default(false),
  contato: z.string().optional(),
  telefone: z.string().optional(),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  endereco: z.string().optional(),
  bairro: z.string().optional(),
  cep: z.string().optional(),
  municipio: z.string().optional(),
  uf: z.string().optional(),
});

type CompanyFormData = z.infer<typeof companySchema>;

interface Props {
  company?: Company;
  mode: "create" | "edit";
}

export default function CompanyForm({ company, mode }: Props) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();

  const form = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      razaoSocial: company?.razaoSocial ?? "",
      nomeFantasia: company?.nomeFantasia ?? "",
      cnpj: company?.cnpj ?? "",
      ie: company?.ie ?? "",
      optanteSimples: company?.optanteSimples ?? false,
      contato: company?.contato ?? "",
      telefone: company?.telefone ?? "",
      email: company?.email ?? "",
      endereco: company?.endereco ?? "",
      bairro: company?.bairro ?? "",
      cep: company?.cep ?? "",
      municipio: company?.municipio ?? "",
      uf: company?.uf ?? "",
    },
  });

  async function onSubmit(data: CompanyFormData) {
    const payload = {
      ...data,
      nomeFantasia: data.nomeFantasia || undefined,
      ie: data.ie || undefined,
      contato: data.contato || undefined,
      telefone: data.telefone || undefined,
      email: data.email || undefined,
      endereco: data.endereco || undefined,
      bairro: data.bairro || undefined,
      cep: data.cep || undefined,
      municipio: data.municipio || undefined,
      uf: data.uf || undefined,
    };

    if (mode === "create") {
      createCompany.mutate({ data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
          toast({ title: "Empresa cadastrada com sucesso!" });
          setLocation("/empresas");
        },
        onError: () => toast({ title: "Erro ao cadastrar empresa", variant: "destructive" }),
      });
    } else {
      updateCompany.mutate({ id: company!.id, data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
          toast({ title: "Empresa atualizada com sucesso!" });
          setLocation("/empresas");
        },
        onError: () => toast({ title: "Erro ao atualizar empresa", variant: "destructive" }),
      });
    }
  }

  const isPending = createCompany.isPending || updateCompany.isPending;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/empresas" className="p-2 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">{mode === "create" ? "Nova Empresa" : "Editar Empresa"}</h1>
          <p className="text-muted-foreground text-sm mt-1">Dados de faturamento do fornecedor</p>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Dados principais */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4 pb-2 border-b border-border">Dados Principais</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Field label="Razão Social *" error={form.formState.errors.razaoSocial?.message}>
                <input {...form.register("razaoSocial")} placeholder="Razão Social da empresa" className={inputClass} data-testid="input-razao-social" />
              </Field>
            </div>
            <Field label="Nome Fantasia">
              <input {...form.register("nomeFantasia")} placeholder="Nome fantasia" className={inputClass} data-testid="input-nome-fantasia" />
            </Field>
            <Field label="CNPJ *" error={form.formState.errors.cnpj?.message}>
              <input {...form.register("cnpj")} placeholder="00.000.000/0000-00" className={inputClass} data-testid="input-cnpj" />
            </Field>
            <Field label="Inscrição Estadual">
              <input {...form.register("ie")} placeholder="I.E." className={inputClass} data-testid="input-ie" />
            </Field>
            <Field label="Optante Simples Nacional">
              <div className="flex items-center gap-3 h-10">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" value="true" {...form.register("optanteSimples")} onChange={() => form.setValue("optanteSimples", true)} checked={form.watch("optanteSimples") === true} className="text-primary" data-testid="radio-simples-sim" />
                  <span className="text-sm text-foreground">SIM</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" value="false" {...form.register("optanteSimples")} onChange={() => form.setValue("optanteSimples", false)} checked={form.watch("optanteSimples") === false} className="text-primary" data-testid="radio-simples-nao" />
                  <span className="text-sm text-foreground">NÃO</span>
                </label>
              </div>
            </Field>
          </div>
        </div>

        {/* Contato */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4 pb-2 border-b border-border">Contato</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Contato">
              <input {...form.register("contato")} placeholder="Nome do contato" className={inputClass} data-testid="input-contato" />
            </Field>
            <Field label="Telefone">
              <input {...form.register("telefone")} placeholder="(00) 00000-0000" className={inputClass} data-testid="input-telefone" />
            </Field>
            <Field label="E-mail" error={form.formState.errors.email?.message}>
              <input {...form.register("email")} type="email" placeholder="email@empresa.com" className={inputClass} data-testid="input-email" />
            </Field>
          </div>
        </div>

        {/* Endereço */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4 pb-2 border-b border-border">Endereço</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Field label="Endereço">
                <input {...form.register("endereco")} placeholder="Rua, número" className={inputClass} data-testid="input-endereco" />
              </Field>
            </div>
            <Field label="Bairro">
              <input {...form.register("bairro")} placeholder="Bairro" className={inputClass} data-testid="input-bairro" />
            </Field>
            <Field label="CEP">
              <input {...form.register("cep")} placeholder="00000-000" className={inputClass} data-testid="input-cep" />
            </Field>
            <Field label="Município">
              <input {...form.register("municipio")} placeholder="Cidade" className={inputClass} data-testid="input-municipio" />
            </Field>
            <Field label="UF">
              <select {...form.register("uf")} className={inputClass} data-testid="select-uf">
                <option value="">Selecione</option>
                {UF_LIST.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </Field>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <Link href="/empresas" className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg hover:bg-accent transition-colors">
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
            data-testid="button-submit-empresa"
          >
            {isPending ? "Salvando..." : mode === "create" ? "Cadastrar Empresa" : "Salvar Alterações"}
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
