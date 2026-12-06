import TelaVizualizacaoAgendamento from "./telasCadastro/TelaVizualizacaoAgendamento";
import TelaCadastroProduto from "./telasCadastro/TelaCadastroProduto";
import TelaCadastroCompra from "./telasCadastro/TelaCadastroCompra";
import TelaCadastroVenda from "./telasCadastro/TelaCadastroVenda";
import TelaCadastroLocacao from "./telasCadastro/TelaCadastroLocacao";
import TelaCadastroCliente from "./telasCadastro/TelaCadastroCliente";
import TelaCadastroFornecedor from "./telasCadastro/TelaCadastroFornecedor";
import TelaCadastroFinanceiro from "./telasCadastro/TelaCadastroFinanceiro";
import TelaCadastroCategoriaGrupo from "./telasCadastro/TelaCadastroCategoriaGrupo";
import TelaCadastroCategoriaSubGrupo from "./telasCadastro/TelaCadastroCategoriaSubGrupo";
import TelaCadastroCacamba from "./telasCadastro/TelaCadastroCacamba";
import TelaCadastroTipoCacamba from "./telasCadastro/TelaCadastroTipoCacamba";
import TelaCadastroUsuario from './telasCadastro/TelaCadastroUsuario.jsx';
import TelaRelatorioVenda from './telasCadastro/TelaRelatorioVenda.jsx';
import TelaRelatorioSaldo from './telasCadastro/TelaRelatorioSaldo.jsx';
import TelaRelatorioCompra from './telasCadastro/TelaRelatorioCompra.jsx';
import TelaRelatorioLocacao from './telasCadastro/TelaRelatorioLocacao.jsx';
import TelaMenu from './telasCadastro/TelaMenu.jsx';
import TelaLogin from './telasCadastro/TelaLogin.jsx';
import Tela404 from './telasCadastro/Tela404.jsx';
import store from "./redux/store";
import { Provider } from "react-redux";
import { ToastContainer, toast } from "react-toastify";
import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom';
import { AuthProvider, useAuth } from './contexto/AuthContext';

import 'react-toastify/dist/ReactToastify.css';
import 'leaflet/dist/leaflet.css';

function PrivateRoute({ children }) {
    const { isLogged} = useAuth();
    return isLogged ? children : <Navigate to="/login" />;
}

function App() {
  const { user } = useAuth();
  const isAdmin = user?.nivel === "ADMIN";
  return (
    <div className="App">
      <AuthProvider></AuthProvider>
        <Provider store={store}>
          <BrowserRouter>
            <Routes>
              
              <Route path="/login" element={<TelaLogin />} />
              <Route path="*" element={<Navigate to="/login" />} />

              {isAdmin && (<Route path="/Sistema/usuarios" element={<PrivateRoute> <TelaCadastroUsuario/> </PrivateRoute> } />)}
              <Route path="/Sistema/fornecedores" element={<PrivateRoute> <TelaCadastroFornecedor/> </PrivateRoute> } />
              <Route path="/Sistema/clientes" element={<PrivateRoute> <TelaCadastroCliente/> </PrivateRoute> } />
              <Route path="/Sistema/compras" element={<PrivateRoute> <TelaCadastroCompra/> </PrivateRoute> } />
              <Route path="/Sistema/vendas" element={<PrivateRoute> <TelaCadastroVenda/> </PrivateRoute> } />
              <Route path="/Sistema/financeiros" element={<PrivateRoute> <TelaCadastroFinanceiro/> </PrivateRoute> } />
              <Route path="/Sistema/locacoes" element={<PrivateRoute> <TelaCadastroLocacao/> </PrivateRoute> } />
              <Route path="/Sistema/cacambas" element={<PrivateRoute> <TelaCadastroCacamba/> </PrivateRoute>} />
              <Route path="/Sistema/produtos" element={<PrivateRoute> <TelaCadastroProduto/> </PrivateRoute> } />
              <Route path="/Sistema/tipos/cacambas" element={<PrivateRoute> <TelaCadastroTipoCacamba/> </PrivateRoute>} />
              <Route path="/Sistema/categorias/grupo" element={<PrivateRoute> <TelaCadastroCategoriaGrupo/> </PrivateRoute>} />
              <Route path="/Sistema/categorias/sub-grupo" element={<PrivateRoute> <TelaCadastroCategoriaSubGrupo/> </PrivateRoute>} />
              <Route path="/Sistema/vizualizacao-agendamento" element={<PrivateRoute> <TelaVizualizacaoAgendamento/> </PrivateRoute>} />
              <Route path="/Sistema/relatorio-vendas" element={<PrivateRoute> <TelaRelatorioVenda/> </PrivateRoute>} />
              <Route path="/Sistema/relatorio-saldos" element={<PrivateRoute> <TelaRelatorioSaldo/> </PrivateRoute>} />
              <Route path="/Sistema/relatorio-compras" element={<PrivateRoute> <TelaRelatorioCompra/> </PrivateRoute>} />
              <Route path="/Sistema/relatorio-locacoes" element={<PrivateRoute> <TelaRelatorioLocacao/> </PrivateRoute>} />
              <Route path="/Sistema" element={<PrivateRoute> <TelaMenu/> </PrivateRoute>} />
              <Route path="/Sistema/*" element={<PrivateRoute> <Tela404/> </PrivateRoute>} />
            </Routes>
          </BrowserRouter>
        </Provider>
      
      <ToastContainer/>
    </div>
  );
}

export default App;