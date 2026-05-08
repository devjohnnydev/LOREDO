import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "@/components/Layout";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import EmpresasPage from "@/pages/empresas/index";
import NovaEmpresaPage from "@/pages/empresas/nova";
import EditarEmpresaPage from "@/pages/empresas/editar";
import OrcamentosPage from "@/pages/orcamentos/index";
import NovoOrcamentoPage from "@/pages/orcamentos/novo";
import OrcamentoDetalhePage from "@/pages/orcamentos/detalhe";
import EditarOrcamentoPage from "@/pages/orcamentos/editar";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/empresas" component={EmpresasPage} />
        <Route path="/empresas/nova" component={NovaEmpresaPage} />
        <Route path="/empresas/:id/editar" component={EditarEmpresaPage} />
        <Route path="/orcamentos" component={OrcamentosPage} />
        <Route path="/orcamentos/novo" component={NovoOrcamentoPage} />
        <Route path="/orcamentos/:id/editar" component={EditarOrcamentoPage} />
        <Route path="/orcamentos/:id" component={OrcamentoDetalhePage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
