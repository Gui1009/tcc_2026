import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowLeft, Camera, KeyRound, Save, User } from "lucide-react"
import api from "../services/api"
import LoadingState from "../components/LoadingState"

function urlArquivo(caminho) {
  if (!caminho) return ""
  return `http://localhost:3000${caminho}`
}

function rotaVoltar(tipo) {
  if (tipo === "admin") return "/admin"
  if (tipo === "psicologo") return "/psicologo"
  return "/paciente"
}

export default function Conta() {
  const usuarioLocal = JSON.parse(localStorage.getItem("usuario"))
  const [conta, setConta] = useState(null)
  const [nome, setNome] = useState("")
  const [foto, setFoto] = useState(null)
  const [senhaAtual, setSenhaAtual] = useState("")
  const [novaSenha, setNovaSenha] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [erro, setErro] = useState("")
  const [acaoCarregando, setAcaoCarregando] = useState(null)

  const carregarConta = useCallback(async () => {
    try {
      const response = await api.get("/auth/me")
      setConta(response.data)
      setNome(response.data.nome || "")
      localStorage.setItem("usuario", JSON.stringify(response.data))
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar conta.")
    }
  }, [])

  useEffect(() => {
    if (usuarioLocal) {
      const primeiraCarga = setTimeout(carregarConta, 0)

      return () => {
        clearTimeout(primeiraCarga)
      }
    }

    return undefined
  }, [carregarConta, usuarioLocal])

  if (!usuarioLocal) {
    return <Navigate to="/login" />
  }

  if (!conta && !erro) {
    return <LoadingState texto="Carregando configuracoes..." />
  }

  async function salvarConta(e) {
    e.preventDefault()
    setErro("")
    setMensagem("")

    if (!nome.trim()) {
      setErro("Informe seu nome.")
      return
    }

    try {
      setAcaoCarregando("conta")
      const formData = new FormData()
      formData.append("nome", nome)

      if (foto) {
        formData.append("foto", foto)
      }

      const response = await api.put("/auth/me", formData)
      localStorage.setItem("usuario", JSON.stringify(response.data.usuario))
      setConta(response.data.usuario)
      setFoto(null)
      setMensagem("Conta atualizada com sucesso.")
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao atualizar conta.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function trocarSenha(e) {
    e.preventDefault()
    setErro("")
    setMensagem("")

    if (!senhaAtual || novaSenha.length < 6) {
      setErro("Informe a senha atual e uma nova senha com pelo menos 6 caracteres.")
      return
    }

    try {
      setAcaoCarregando("senha")
      const response = await api.put("/auth/me/senha", {
        senhaAtual,
        novaSenha
      })
      setSenhaAtual("")
      setNovaSenha("")
      setMensagem(response.data.mensagem)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao trocar senha.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div>
          <h1 className="text-3xl font-bold">Configuracoes</h1>
          <p className="font-bold">{conta?.email}</p>
        </div>
        <Link
          to={rotaVoltar(conta?.tipo || usuarioLocal.tipo)}
          className="border border-white text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-white hover:text-indigo-600 active:scale-95"
        >
          <ArrowLeft size={18} />
          Sair
        </Link>
      </header>

      <section className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl">
        <form onSubmit={salvarConta} className="border border-indigo-100 rounded-lg p-5">
          <h2 className="text-2xl font-bold text-indigo-600 mb-6">Dados da conta</h2>

          <div className="flex flex-col sm:flex-row sm:items-center gap-5 mb-6">
            <div className="w-28 h-28 rounded-full border border-indigo-200 overflow-hidden flex items-center justify-center">
              {conta?.fotoUrl ? (
                <img src={urlArquivo(conta.fotoUrl)} alt={conta.nome} className="w-full h-full object-cover" />
              ) : (
                <User size={58} className="text-indigo-600" />
              )}
            </div>
            <label className="border border-indigo-200 text-indigo-600 px-4 py-3 rounded-lg font-bold inline-flex items-center justify-center gap-2 cursor-pointer w-fit">
              <Camera size={18} />
              Escolher foto
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setFoto(e.target.files[0])}
                className="hidden"
              />
            </label>
          </div>

          <label>
            <p className="text-sm font-bold text-indigo-600 mb-2">Nome</p>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={acaoCarregando === "conta"}
            className="mt-6 bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Save size={18} />
            {acaoCarregando === "conta" ? "Salvando..." : "Salvar conta"}
          </button>
        </form>

        <form onSubmit={trocarSenha} className="border border-indigo-100 rounded-lg p-5">
          <h2 className="text-2xl font-bold text-indigo-600 mb-6">Trocar senha</h2>

          <label>
            <p className="text-sm font-bold text-indigo-600 mb-2">Senha atual</p>
            <input
              type="password"
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
            />
          </label>

          <label className="block mt-4">
            <p className="text-sm font-bold text-indigo-600 mb-2">Nova senha</p>
            <input
              type="password"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={acaoCarregando === "senha"}
            className="mt-6 bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <KeyRound size={18} />
            {acaoCarregando === "senha" ? "Alterando..." : "Alterar senha"}
          </button>
        </form>

        {(erro || mensagem) && (
          <div className="lg:col-span-2">
            {erro && <p className="text-red-600 font-bold">{erro}</p>}
            {mensagem && <p className="text-green-600 font-bold">{mensagem}</p>}
          </div>
        )}
      </section>
    </main>
  )
}
