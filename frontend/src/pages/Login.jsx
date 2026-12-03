import { useState } from "react"
import { useNavigate } from "react-router-dom"
import api from "../services/api"
import { desativarNotificacoes } from "../services/notificacoes"

export default function Login() {

  const navigate = useNavigate()

  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState("")
  const [carregando, setCarregando] = useState(false)

  async function logar(e) {
    e.preventDefault()

    setErro("")

    if (!email.trim() || !senha) {
      setErro("Preencha todos os campos.")
      return
    }

    try {
      setCarregando(true)
      const response = await api.post("/auth/login", {
        email,
        senha
      })

      const anterior = JSON.parse(localStorage.getItem("usuario") || "null")
      if (anterior?.id !== response.data.usuario.id) await desativarNotificacoes().catch(() => {})
      localStorage.setItem(
        "usuario",
        JSON.stringify(response.data.usuario)
      )

      localStorage.setItem(
        "token",
        response.data.token
      )

      if (response.data.usuario.tipo === "paciente") {
        navigate("/paciente")

      } else if (response.data.usuario.tipo === "psicologo") {
        navigate("/psicologo")

      } else if (response.data.usuario.tipo === "admin") {
        navigate("/admin")

      } else if (response.data.usuario.tipo === "candidato") {
        navigate("/aguardando-aprovacao")
      }

    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao realizar login.")
    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="min-h-screen bg-white flex items-center justify-center px-6">
      <form
        onSubmit={logar}
        className="w-full max-w-sm"
      >
        <h1 className="text-6xl sm:text-7xl text-indigo-600 mb-16 sm:mb-24 tracking-normal">
          login
        </h1>

        <div className="flex flex-col gap-9">
          <input
            type="email"
            placeholder="Username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border-b-2 border-gray-700 pb-2 outline-none text-lg text-gray-700 placeholder:text-gray-400"
          />

          <input
            type="password"
            placeholder="Password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="border-b-2 border-gray-700 pb-2 outline-none text-lg text-gray-700 placeholder:text-gray-400"
          />

          {erro && <p className="text-red-600">{erro}</p>}

          <button
            type="submit"
            disabled={carregando}
            className="bg-indigo-600 text-white min-h-12 text-lg mt-2 flex items-center justify-center px-4 rounded-sm font-medium transition-all duration-200 hover:bg-indigo-700 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {carregando ? "entrando..." : "login"}
          </button>

          <button
            type="button"
            onClick={() => navigate("/cadastro")}
            className="text-indigo-600 font-bold flex items-center justify-center rounded-sm px-3 py-2 transition-all duration-200 hover:bg-indigo-50 hover:text-indigo-800 hover:underline active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            Criar conta
          </button>

          <button
            type="button"
            onClick={() => navigate("/cadastro-profissional")}
            className="text-indigo-600 font-bold flex items-center justify-center rounded-sm px-3 py-2 transition-all duration-200 hover:bg-indigo-50 hover:text-indigo-800 hover:underline active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            Sou psicologo
          </button>
        </div>
      </form>
    </main>
  )
}
