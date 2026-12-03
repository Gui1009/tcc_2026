import { desativarNotificacoes } from "../services/notificacoes"
import { useCallback, useEffect, useState } from "react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import { Activity, ClipboardList, Eye, EyeOff, Filter, Home, Info, LogOut, RefreshCw, Save, Search, Shield, Trash2, UserRoundCog, X } from "lucide-react"
import api from "../services/api"
import UserAvatar from "../components/UserAvatar"
import UserAvatarLink from "../components/UserAvatarLink"

function formatarData(data) {
  return new Date(data).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  })
}

export default function AdminHome() {
  const navigate = useNavigate()
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const tipoUsuario = usuario?.tipo
  const [usuarios, setUsuarios] = useState([])
  const [busca, setBusca] = useState("")
  const [filtroTipo, setFiltroTipo] = useState("todos")
  const [filtroStatus, setFiltroStatus] = useState("todos")
  const [resumo, setResumo] = useState(null)
  const [logs, setLogs] = useState([])
  const [detalhes, setDetalhes] = useState(null)
  const [carregandoDetalhes, setCarregandoDetalhes] = useState(false)
  const [mensagem, setMensagem] = useState("")
  const [erro, setErro] = useState("")
  const [acaoCarregando, setAcaoCarregando] = useState(null)
  const ordemAcesso = {
    paciente: 1,
    candidato: 2,
    psicologo: 3,
    admin: 4
  }
  const usuariosFiltrados = [...usuarios]
    .filter((item) => {
      const termo = busca.toLowerCase()
      const correspondeTipo = filtroTipo === "todos" || item.tipo === filtroTipo
      const correspondeStatus =
        filtroStatus === "todos" ||
        (filtroStatus === "imutaveis" && item.imutavel) ||
        (filtroStatus === "psicologos_visiveis" && item.psicologo?.visivel) ||
        (filtroStatus === "psicologos_ocultos" && item.psicologo && !item.psicologo.visivel) ||
        (filtroStatus === "sem_perfil_psicologo" && item.tipo === "psicologo" && !item.psicologo)

      return (
        correspondeTipo &&
        correspondeStatus &&
        (
          item.nome.toLowerCase().includes(termo) ||
          item.email.toLowerCase().includes(termo)
        )
      )
    })
    .sort((a, b) => {
      const ordemTipo = (ordemAcesso[a.tipo] || 99) - (ordemAcesso[b.tipo] || 99)

      if (ordemTipo !== 0) {
        return ordemTipo
      }

      return a.nome.localeCompare(b.nome)
    })

  const carregarUsuarios = useCallback(async () => {
    setErro("")

    try {
      const response = await api.get("/auth/usuarios")
      setUsuarios(response.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar usuarios.")
    }
  }, [])

  const carregarPainelAdmin = useCallback(async () => {
    try {
      const [resumoResponse, logsResponse] = await Promise.all([
        api.get("/auth/admin/resumo"),
        api.get("/auth/admin/logs")
      ])

      setResumo(resumoResponse.data)
      setLogs(logsResponse.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar painel administrativo.")
    }
  }, [])

  useEffect(() => {
    if (tipoUsuario !== "admin") {
      return undefined
    }

    const primeiraCarga = setTimeout(carregarUsuarios, 0)
    const primeiraCargaPainel = setTimeout(carregarPainelAdmin, 0)
    const atualizacao = setInterval(carregarUsuarios, 10000)
    const atualizacaoPainel = setInterval(carregarPainelAdmin, 15000)

    return () => {
      clearTimeout(primeiraCarga)
      clearTimeout(primeiraCargaPainel)
      clearInterval(atualizacao)
      clearInterval(atualizacaoPainel)
    }
  }, [carregarPainelAdmin, carregarUsuarios, tipoUsuario])

  if (!usuario || tipoUsuario !== "admin") {
    return <Navigate to="/login" />
  }

  function atualizarCampo(id, campo, valor) {
    setUsuarios((usuariosAtuais) =>
      usuariosAtuais.map((item) =>
        item.id === id ? { ...item, [campo]: valor } : item
      )
    )
  }

  async function salvarUsuario(usuarioEditado) {
    const confirmar = window.confirm(`Deseja alterar o acesso de ${usuarioEditado.nome} para ${usuarioEditado.tipo}?`)

    if (!confirmar) {
      return
    }

    setErro("")
    setMensagem("")
    setAcaoCarregando(`salvar-${usuarioEditado.id}`)

    try {
      await api.put(`/auth/usuarios/${usuarioEditado.id}`, {
        tipo: usuarioEditado.tipo
      })

      setMensagem("Usuario atualizado com sucesso.")
      await carregarUsuarios()
      await carregarPainelAdmin()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao atualizar usuario.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function excluirUsuario(id) {
    const usuarioSelecionado = usuarios.find((item) => item.id === id)
    const confirmar = window.confirm(`Deseja excluir ${usuarioSelecionado?.nome || "este usuario"}? Esta acao nao pode ser desfeita.`)

    if (!confirmar) {
      return
    }

    setErro("")
    setMensagem("")
    setAcaoCarregando(`excluir-${id}`)

    try {
      await api.delete(`/auth/usuarios/${id}`)
      setMensagem("Usuario excluido com sucesso.")
      await carregarUsuarios()
      await carregarPainelAdmin()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao excluir usuario.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function alterarVisibilidadePerfil(psicologoId, visivel) {
    const confirmar = window.confirm(visivel ? "Deseja exibir este perfil publicamente?" : "Deseja ocultar este perfil?")

    if (!confirmar) {
      return
    }

    setErro("")
    setMensagem("")
    setAcaoCarregando(`visibilidade-${psicologoId}`)

    try {
      await api.put(`/auth/psicologos/${psicologoId}/visibilidade`, {
        visivel
      })
      setMensagem(visivel ? "Perfil exibido." : "Perfil ocultado.")
      await carregarUsuarios()
      await carregarPainelAdmin()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao alterar visibilidade.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function sair() {
    await desativarNotificacoes().catch(() => {})
    localStorage.removeItem("token")
    localStorage.removeItem("usuario")
    navigate("/login")
  }

  async function abrirDetalhesUsuario(id) {
    setErro("")
    setCarregandoDetalhes(true)

    try {
      const response = await api.get(`/auth/admin/usuarios/${id}`)
      setDetalhes(response.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar detalhes do usuario.")
    } finally {
      setCarregandoDetalhes(false)
    }
  }

  const cardsResumo = resumo
    ? [
        ["Usuarios", resumo.totalUsuarios],
        ["Pacientes", resumo.pacientes],
        ["Psicologos", resumo.psicologos],
        ["Solicitacoes", resumo.solicitacoesPendentes],
        ["Casos pendentes", resumo.casosPendentes],
        ["Casos aceitos", resumo.casosAceitos],
        ["Perfis visiveis", resumo.perfisVisiveis],
        ["Conversas", resumo.conversas]
      ]
    : []

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div>
          <h1 className="text-3xl font-bold">Administracao</h1>
          <p className="font-bold">Controle de acessos</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={sair}
            className="border border-white text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-white hover:text-indigo-600 active:scale-95"
          >
            <LogOut size={18} />
            Log out
          </button>
          <UserAvatarLink usuario={usuario} size={56} />
          <Shield size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10">
        {cardsResumo.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
            {cardsResumo.map(([label, valor]) => (
              <div key={label} className="border border-indigo-100 rounded-lg p-4">
                <p className="text-sm font-bold text-gray-500">{label}</p>
                <p className="text-3xl font-bold text-indigo-600 mt-2">{valor}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
          <div className="flex flex-col md:flex-row gap-3 max-w-3xl w-full">
            <div className="border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3 flex-1">
              <Search size={20} className="text-indigo-600" />
              <input
                placeholder="Pesquisar por nome ou email"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="outline-none w-full text-indigo-600"
              />
            </div>

            <div className="border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3 md:w-64">
              <Filter size={20} className="text-indigo-600" />
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                className="outline-none w-full text-indigo-600 bg-white"
                title="Filtrar por tipo de acesso"
              >
                <option value="todos">Todos</option>
                <option value="paciente">Pacientes</option>
                <option value="candidato">Candidatos</option>
                <option value="psicologo">Psicologos</option>
                <option value="admin">Administradores</option>
              </select>
            </div>

            <div className="border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3 md:w-72">
              <Activity size={20} className="text-indigo-600" />
              <select
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value)}
                className="outline-none w-full text-indigo-600 bg-white"
                title="Filtrar por status"
              >
                <option value="todos">Todos os status</option>
                <option value="imutaveis">Admin principal</option>
                <option value="psicologos_visiveis">Psicologos visiveis</option>
                <option value="psicologos_ocultos">Psicologos ocultos</option>
                <option value="sem_perfil_psicologo">Psicologos sem perfil</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 w-full lg:w-auto">
            <Link to="/indicadores" className="border border-indigo-300 text-indigo-600 px-5 py-3 rounded-lg font-bold flex items-center justify-center gap-2"><ClipboardList size={18} /> Indicadores</Link>
            <Link
              to="/admin/solicitacoes"
              className="border border-indigo-300 text-indigo-600 px-5 py-3 rounded-lg font-bold flex items-center justify-center gap-2"
            >
              <ClipboardList size={18} />
              Solicitacoes
            </Link>
            <Link
              to="/paciente"
              className="border border-indigo-300 text-indigo-600 px-5 py-3 rounded-lg font-bold flex items-center justify-center gap-2"
            >
              <Home size={18} />
              Home paciente
            </Link>
            <Link
              to="/psicologo"
              className="border border-indigo-300 text-indigo-600 px-5 py-3 rounded-lg font-bold flex items-center justify-center gap-2"
            >
              <UserRoundCog size={18} />
              Home psicologo
            </Link>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-2xl font-bold text-indigo-600">Usuarios</h2>
          <button
            type="button"
            onClick={carregarUsuarios}
            className="text-indigo-600 font-bold flex items-center justify-center gap-2 w-full sm:w-auto"
          >
            <RefreshCw size={18} />
            Atualizar
          </button>
        </div>

        {erro && <p className="text-red-600 font-bold mb-4">{erro}</p>}
        {mensagem && <p className="text-green-600 font-bold mb-4">{mensagem}</p>}

        <div className="overflow-x-auto border border-indigo-100 rounded-lg">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-indigo-600 text-white">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Nome</th>
                <th className="p-3">Email</th>
                <th className="p-3">Acesso</th>
                <th className="p-3">Acoes</th>
              </tr>
            </thead>
            <tbody>
              {usuariosFiltrados.map((item) => (
                <tr key={item.id} className="border-t border-indigo-100">
                  <td className="p-3 font-bold text-indigo-600">{item.id}</td>
                  <td className="p-3 text-gray-700">
                    <div className="flex items-center gap-3">
                      <UserAvatar usuario={item} size={40} />
                      <div className="flex flex-col gap-1">
                        <span>{item.nome}</span>
                        {item.imutavel && (
                          <span className="text-xs font-bold text-indigo-600">Admin principal</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="p-3 text-gray-700">
                    {item.email}
                  </td>
                  <td className="p-3">
                    <select
                      value={item.tipo}
                      onChange={(e) => atualizarCampo(item.id, "tipo", e.target.value)}
                      disabled={item.imutavel}
                      className="w-full border border-indigo-100 rounded-lg px-3 py-2 outline-none disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed"
                      title={item.imutavel ? "Administrador principal imutavel" : "Alterar tipo de acesso"}
                    >
                      <option value="paciente">Paciente</option>
                      <option value="candidato">Candidato</option>
                      <option value="psicologo">Psicologo</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => salvarUsuario(item)}
                        disabled={item.imutavel || acaoCarregando === `salvar-${item.id}`}
                        className="bg-indigo-600 text-white p-2 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                        title={item.imutavel ? "Administrador principal imutavel" : "Salvar"}
                      >
                        <Save size={18} />
                      </button>
                      {item.psicologo && (
                        <button
                          type="button"
                          onClick={() => alterarVisibilidadePerfil(item.psicologo.id, !item.psicologo.visivel)}
                          disabled={acaoCarregando === `visibilidade-${item.psicologo.id}`}
                          className="bg-gray-700 text-white p-2 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                          title={item.psicologo.visivel ? "Ocultar perfil" : "Exibir perfil"}
                        >
                          {item.psicologo.visivel ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => abrirDetalhesUsuario(item.id)}
                        disabled={carregandoDetalhes}
                        className="bg-white border border-indigo-300 text-indigo-600 p-2 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                        title="Ver detalhes"
                      >
                        <Info size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => excluirUsuario(item.id)}
                        disabled={item.imutavel || acaoCarregando === `excluir-${item.id}`}
                        className="bg-red-600 text-white p-2 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                        title={item.imutavel ? "Administrador principal imutavel" : "Excluir"}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="mt-10">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-2xl font-bold text-indigo-600">Logs recentes</h2>
            <button
              type="button"
              onClick={carregarPainelAdmin}
              className="text-indigo-600 font-bold flex items-center justify-center gap-2"
            >
              <RefreshCw size={18} />
              Atualizar logs
            </button>
          </div>

          <div className="border border-indigo-100 rounded-lg overflow-hidden">
            {logs.length === 0 && (
              <p className="p-4 text-gray-600 font-bold">Nenhuma acao administrativa registrada ainda.</p>
            )}
            {logs.map((log) => (
              <article key={log.id} className="border-t first:border-t-0 border-indigo-100 p-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
                  <p className="font-bold text-indigo-600">{log.acao}</p>
                  <p className="text-sm text-gray-500">{formatarData(log.criadoEm)}</p>
                </div>
                <p className="text-gray-700 mt-2">{log.descricao}</p>
                <p className="text-sm text-gray-500 mt-1">
                  Admin: {log.adminUsuario?.nome || "Usuario removido"}
                </p>
              </article>
            ))}
          </div>
        </section>
      </section>

      {detalhes && (
        <div className="fixed inset-0 bg-black/40 p-4 flex items-center justify-center">
          <section className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-indigo-600">{detalhes.nome}</h2>
                <p className="text-gray-600">{detalhes.email}</p>
                <p className="font-bold text-gray-500 mt-1">{detalhes.tipo}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetalhes(null)}
                className="border border-indigo-200 text-indigo-600 p-2 rounded-lg"
                title="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              <p className="border border-indigo-100 rounded-lg p-3 text-gray-600">
                <strong className="text-indigo-600">Criado:</strong> {formatarData(detalhes.criadoEm)}
              </p>
              <p className="border border-indigo-100 rounded-lg p-3 text-gray-600">
                <strong className="text-indigo-600">Atualizado:</strong> {formatarData(detalhes.atualizadoEm)}
              </p>
            </div>

            {detalhes.psicologo && (
              <div className="border border-indigo-100 rounded-lg p-4 mb-6">
                <h3 className="font-bold text-indigo-600 mb-2">Perfil psicologo</h3>
                <p className="text-gray-600">Especialidade: {detalhes.psicologo.especialidade}</p>
                <p className="text-gray-600">CRP: {detalhes.psicologo.crp}</p>
                <p className="text-gray-600">Visivel: {detalhes.psicologo.visivel ? "Sim" : "Nao"}</p>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div>
                <h3 className="font-bold text-indigo-600 mb-2">Casos</h3>
                {detalhes.casosEnviados.length === 0 && <p className="text-gray-500">Nenhum caso.</p>}
                {detalhes.casosEnviados.map((caso) => (
                  <p key={caso.id} className="border-t border-indigo-100 py-2 text-gray-600">
                    {caso.titulo} - {caso.status}
                  </p>
                ))}
              </div>
              <div>
                <h3 className="font-bold text-indigo-600 mb-2">Conversas</h3>
                {detalhes.conversasPaciente.length === 0 && <p className="text-gray-500">Nenhuma conversa.</p>}
                {detalhes.conversasPaciente.map((conversa) => (
                  <p key={conversa.id} className="border-t border-indigo-100 py-2 text-gray-600">
                    {conversa.psicologo.usuario.nome}
                  </p>
                ))}
              </div>
              <div>
                <h3 className="font-bold text-indigo-600 mb-2">Solicitacoes</h3>
                {detalhes.solicitacoesPsicologo.length === 0 && <p className="text-gray-500">Nenhuma solicitacao.</p>}
                {detalhes.solicitacoesPsicologo.map((solicitacao) => (
                  <p key={solicitacao.id} className="border-t border-indigo-100 py-2 text-gray-600">
                    {solicitacao.especialidade} - {solicitacao.status}
                  </p>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
