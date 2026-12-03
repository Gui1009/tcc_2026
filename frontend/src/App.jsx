import { BrowserRouter, Routes, Route } from "react-router-dom"
import Agenda from "./pages/Agenda"
import Indicadores from "./pages/Indicadores"
import AguardandoAprovacao from "./pages/AguardandoAprovacao"
import CadastroProfissional from "./pages/CadastroProfissional"
import Chat from "./pages/Chat"
import Conta from "./pages/Conta"
import DescricaoCaso from "./pages/DescricaoCaso"
import Login from "./pages/Login"
import AdminHome from "./pages/AdminHome"
import AdminSolicitacoes from "./pages/AdminSolicitacoes"
import Cadastro from "./pages/Cadastro"
import PacienteHome from "./pages/PacienteHome"
import PerfilPsicologo from "./pages/PerfilPsicologo"
import MeuPerfilPsicologo from "./pages/MeuPerfilPsicologo"
import PsicologoCasos from "./pages/PsicologoCasos"
import PsicologoHome from "./pages/PsicologoHome"
import PsicologoMeusRelatorios from "./pages/PsicologoMeusRelatorios"
import PsicologoMensagens from "./pages/PsicologoMensagens"
import PsicologoRelatorios from "./pages/PsicologoRelatorios"
import Psicologos from "./pages/Psicologos"

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/cadastro-profissional" element={<CadastroProfissional />} />
        <Route path="/conta" element={<Conta />} />
        <Route path="/aguardando-aprovacao" element={<AguardandoAprovacao />} />
        <Route path="/paciente" element={<PacienteHome />} />
        <Route path="/psicologos" element={<Psicologos />} />
        <Route path="/psicologos/:id" element={<PerfilPsicologo />} />
        <Route path="/descricao-caso/:psicologoId" element={<DescricaoCaso />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/mensagens" element={<PsicologoMensagens />} />
        <Route path="/chat/conversa/:conversaId" element={<Chat />} />
        <Route path="/chat/:psicologoId" element={<Chat />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/indicadores" element={<Indicadores />} />
        <Route path="/agenda/:psicologoId" element={<Agenda />} />
        <Route path="/psicologo" element={<PsicologoHome />} />
        <Route path="/psicologo/casos" element={<PsicologoCasos />} />
        <Route path="/psicologo/meus-relatorios" element={<PsicologoMeusRelatorios />} />
        <Route path="/psicologo/mensagens" element={<PsicologoMensagens />} />
        <Route path="/psicologo/perfil" element={<MeuPerfilPsicologo />} />
        <Route path="/psicologo/relatorios" element={<PsicologoRelatorios />} />
        <Route path="/admin" element={<AdminHome />} />
        <Route path="/admin/solicitacoes" element={<AdminSolicitacoes />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
