import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Lock, User } from "lucide-react"
import api from "../services/api"

export default function Cadastro() {
  const navigate = useNavigate()

  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [confirmarSenha, setConfirmarSenha] = useState("")
  const [erro, setErro] = useState("")
  const [sucesso, setSucesso] = useState("")
  const tipo = "paciente"

  async function cadastrar(e) {
    e.preventDefault()
    setErro("")
    setSucesso("")

    if (!nome.trim() || !email.trim() || !senha || !confirmarSenha) {
      setErro("Preencha todos os campos.")
      return
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas nao conferem.")
      return
    }

    try {
      await api.post("/auth/cadastro", {
        nome,
        email,
        senha,
        tipo
      })

      setSucesso("Cadastro realizado com sucesso.")
      navigate("/login")
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao cadastrar usuario.")
    }
  }

  return (
    <main className="min-h-screen bg-indigo-600 flex items-center justify-center px-6">
      <form
        onSubmit={cadastrar}
        className="w-full max-w-sm text-white"
      >
        <h1 className="text-4xl font-bold text-center mb-11">Cadastre-se</h1>

        <div className="flex flex-col gap-5">
          <label className="h-11 border-2 border-white rounded-xl flex items-center px-4">
            <User size={28} className="mr-3" />
            <input
              type="text"
              placeholder="Nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full bg-transparent outline-none text-white font-bold placeholder:text-white"
            />
          </label>

          <label className="h-11 border-2 border-white rounded-xl flex items-center px-4">
            <User size={28} className="mr-3" />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-transparent outline-none text-white font-bold placeholder:text-white"
            />
          </label>

          <label className="h-11 border-2 border-white rounded-xl flex items-center px-4">
            <Lock size={28} className="mr-3" />
            <input
              type="password"
              placeholder="senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full bg-transparent outline-none text-white font-bold placeholder:text-white"
            />
          </label>

          <label className="h-11 border-2 border-white rounded-xl flex items-center px-4">
            <Lock size={28} className="mr-3" />
            <input
              type="password"
              placeholder="Confirme a senha"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              className="w-full bg-transparent outline-none text-white font-bold placeholder:text-white"
            />
          </label>

          <input type="hidden" value={tipo} readOnly />

          {erro && <p className="text-center font-bold">{erro}</p>}
          {sucesso && <p className="text-center font-bold">{sucesso}</p>}

          <button
            type="submit"
            className="min-h-11 border-2 border-white rounded-xl font-bold transition-all duration-200 hover:bg-white hover:text-indigo-600 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-white/70 px-4"
          >
            Cadastro
          </button>

          <p className="text-center text-sm font-bold">
            Ja tem uma conta?{" "}
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="text-cyan-300 italic inline-flex items-center justify-center rounded-sm px-2 transition-all duration-200 hover:bg-white/10 hover:text-white hover:underline active:scale-95 focus:outline-none focus:ring-2 focus:ring-white/70"
            >
              Login!
            </button>
          </p>

          <button
            type="button"
            onClick={() => navigate("/cadastro-profissional")}
            className="text-cyan-300 italic text-sm font-bold flex items-center justify-center rounded-sm px-3 py-2 transition-all duration-200 hover:bg-white/10 hover:text-white hover:underline active:scale-95 focus:outline-none focus:ring-2 focus:ring-white/70"
          >
            Quero atuar como psicologo
          </button>
        </div>
      </form>
    </main>
  )
}
