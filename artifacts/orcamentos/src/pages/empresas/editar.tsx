import { useGetCompany, getGetCompanyQueryKey } from "@workspace/api-client-react";
import CompanyForm from "./form";

interface Props {
  params: { id: string };
}

export default function EditarEmpresaPage({ params }: Props) {
  const id = parseInt(params.id, 10);
  const { data: company, isLoading } = useGetCompany(id, {
    query: { enabled: !!id, queryKey: getGetCompanyQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-64">
        <p className="text-muted-foreground text-sm">Carregando empresa...</p>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Empresa não encontrada.</p>
      </div>
    );
  }

  return <CompanyForm company={company} mode="edit" />;
}
