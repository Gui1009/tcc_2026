import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import api from "../services/api"

export default function CadastroProfissional() {
  const navigate = useNavigate()
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [confirmarSenha, setConfirmarSenha] = useState("")
  const [especialidade, setEspecialidade] = useState("")
  const [experiencia, setExperiencia] = useState("")
  const [crp, setCrp] = useState("")
  const [biografia, setBiografia] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [erro, setErro] = useState("")

  async function cadastrar(e) {
    e.preventDefault()
    setMensagem("")
    setErro("")

    if (
      !nome.trim() ||
      !email.trim() ||
      !senha ||
      !confirmarSenha ||
      !especialidade.trim() ||
      !experiencia ||
      !crp.trim() ||
      !biografia.trim()
    ) {
      setErro("Preencha todos os campos.")
      return
    }

    if (Number(experiencia) < 0) {
      setErro("Informe uma experiencia valida.")
      return
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas nao conferem.")
      return
    }

    try {
      await api.post("/auth/cadastro-profissional", {
        nome,
        email,
        senha,
        especialidade,
        experiencia,
        crp,
        biografia
      })

      setMensagem("Cadastro profissional enviado para analise.")
      setTimeout(() => navigate("/login"), 1200)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao enviar cadastro profissional.")
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div>
          <h1 className="text-3xl font-bold">Cadastro profissional</h1>
          <p className="font-bold">Solicite acesso como psicologo</p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="border border-white text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-white hover:text-indigo-600 active:scale-95"
          >
            <ArrowLeft size={18} />
            Sair
          </Link>
          <ShieldCheck size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10 max-w-3xl">
        <form onSubmit={cadastrar} className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <input
            placeholder="Nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none"
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none"
          />
          <input
            type="password"
            placeholder="Senha"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none"
          />
          <input
            type="password"
            placeholder="Confirme a senha"
            value={confirmarSenha}
            onChange={(e) => setConfirmarSenha(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none"
          />
          <input
            placeholder="Especialidade"
            value={especialidade}
            onChange={(e) => setEspecialidade(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Anos de experiencia"
            value={experiencia}
            onChange={(e) => setExperiencia(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none"
          />
          <input
            placeholder="CRP"
            value={crp}
            onChange={(e) => setCrp(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none md:col-span-2"
          />
          <textarea
            placeholder="Biografia profissional"
            rows={7}
            value={biografia}
            onChange={(e) => setBiografia(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none resize-none md:col-span-2"
          />

          {erro && <p className="text-red-600 font-bold md:col-span-2">{erro}</p>}
          {mensagem && <p className="text-green-600 font-bold md:col-span-2">{mensagem}</p>}

          <div className="flex flex-col sm:flex-row gap-4 md:col-span-2">
            <button
              type="submit"
              className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold flex items-center justify-center"
            >
              Enviar para analise
            </button>
            <Link
              to="/cadastro"
              className="border border-indigo-300 text-indigo-600 px-8 py-3 rounded-lg font-bold flex items-center justify-center"
            >
              Cadastro paciente
            </Link>
          </div>
        </form>
      </section>
    </main>
  )
}
