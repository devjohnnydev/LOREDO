import { useGetProposal, getGetProposalQueryKey } from "@workspace/api-client-react";
import ProposalForm from "./form";

interface Props {
  params: { id: string };
}

export default function EditarOrcamentoPage({ params }: Props) {
  const id = parseInt(params.id, 10);
  const { data: proposal, isLoading } = useGetProposal(id, {
    query: { enabled: !!id, queryKey: getGetProposalQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-64">
        <p className="text-muted-foreground text-sm">Carregando orçamento...</p>
      </div>
    );
  }

  if (!proposal) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Orçamento não encontrado.</p>
      </div>
    );
  }

  return <ProposalForm proposal={proposal} mode="edit" />;
}
