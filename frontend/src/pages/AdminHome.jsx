import { useCallback, useEffect, useState } from "react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import { ClipboardList, Eye, EyeOff, Filter, Home, LogOut, RefreshCw, Save, Search, Shield, Trash2, UserRoundCog } from "lucide-react"
import api from "../services/api"

export default function AdminHome() {
  const navigate = useNavigate()
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const tipoUsuario = usuario?.tipo
  const [usuarios, setUsuarios] = useState([])
  const [busca, setBusca] = useState("")
  const [filtroTipo, setFiltroTipo] = useState("todos")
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

      return (
        correspondeTipo &&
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

  useEffect(() => {
    if (tipoUsuario !== "admin") {
      return undefined
    }

    const primeiraCarga = setTimeout(carregarUsuarios, 0)
    const atualizacao = setInterval(carregarUsuarios, 10000)

    return () => {
      clearTimeout(primeiraCarga)
      clearInterval(atualizacao)
    }
  }, [carregarUsuarios, tipoUsuario])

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
    setErro("")
    setMensagem("")
    setAcaoCarregando(`salvar-${usuarioEditado.id}`)

    try {
      await api.put(`/auth/usuarios/${usuarioEditado.id}`, {
        tipo: usuarioEditado.tipo
      })

      setMensagem("Usuario atualizado com sucesso.")
      await carregarUsuarios()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao atualizar usuario.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function excluirUsuario(id) {
    setErro("")
    setMensagem("")
    setAcaoCarregando(`excluir-${id}`)

    try {
      await api.delete(`/auth/usuarios/${id}`)
      setMensagem("Usuario excluido com sucesso.")
      await carregarUsuarios()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao excluir usuario.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function alterarVisibilidadePerfil(psicologoId, visivel) {
    setErro("")
    setMensagem("")
    setAcaoCarregando(`visibilidade-${psicologoId}`)

    try {
      await api.put(`/auth/psicologos/${psicologoId}/visibilidade`, {
        visivel
      })
      setMensagem(visivel ? "Perfil exibido." : "Perfil ocultado.")
      await carregarUsuarios()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao alterar visibilidade.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  function sair() {
    localStorage.removeItem("token")
    localStorage.removeItem("usuario")
    navigate("/login")
  }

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
          <Shield size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10">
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
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 w-full lg:w-auto">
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
                    {item.nome}
                  </td>
                  <td className="p-3 text-gray-700">
                    {item.email}
                  </td>
                  <td className="p-3">
                    <select
                      value={item.tipo}
                      onChange={(e) => atualizarCampo(item.id, "tipo", e.target.value)}
                      className="w-full border border-indigo-100 rounded-lg px-3 py-2 outline-none"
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
                        disabled={acaoCarregando === `salvar-${item.id}`}
                        className="bg-indigo-600 text-white p-2 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                        title="Salvar"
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
                        onClick={() => excluirUsuario(item.id)}
                        disabled={acaoCarregando === `excluir-${item.id}`}
                        className="bg-red-600 text-white p-2 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                        title="Excluir"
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
      </section>
    </main>
  )
}
