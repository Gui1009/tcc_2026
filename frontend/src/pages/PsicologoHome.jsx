import { Calendar, ClipboardList, FileArchive, FileText, LogOut, MessageCircle, User, UserPen } from "lucide-react"
import { Link, Navigate, useNavigate } from "react-router-dom"

export default function PsicologoHome() {
  const navigate = useNavigate()
  const usuario = JSON.parse(localStorage.getItem("usuario"))

  if (!usuario || !["psicologo", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  function sair() {
    localStorage.removeItem("token")
    localStorage.removeItem("usuario")
    navigate("/login")
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="min-h-36 bg-indigo-600 flex items-center justify-between gap-4 px-6 py-6 sm:px-12 text-white">
        <h1 className="text-3xl sm:text-4xl font-bold">Nome Empresa</h1>
        <div className="flex flex-wrap items-center justify-end gap-4 sm:gap-6">
          {usuario.tipo === "admin" && (
            <Link to="/admin" className="font-bold border border-white rounded-lg px-4 py-2 flex items-center justify-center">
              Sair
            </Link>
          )}
          <button
            type="button"
            onClick={sair}
            className="font-bold border border-white rounded-lg px-4 py-2 flex items-center justify-center gap-2 transition-all duration-200 hover:bg-white hover:text-indigo-600 active:scale-95"
          >
            <LogOut size={18} />
            Log out
          </button>
          <User size={70} />
        </div>
      </header>

      <main className="p-6 sm:p-12">
        <h2 className="text-3xl font-bold text-indigo-600 mb-10">
          Bem-vindo, {usuario.nome}
        </h2>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-10 mb-12">
          <Link
            to="/psicologo/perfil"
            className="w-full min-h-48 border border-indigo-200 rounded-xl flex flex-col items-center justify-center text-indigo-600 text-center p-5"
          >
            <UserPen size={48} className="mb-4" />
            <h3 className="text-xl font-bold">Meu perfil</h3>
          </Link>

          <div className="w-full min-h-48 border border-indigo-200 rounded-xl flex flex-col items-center justify-center text-indigo-600 text-center p-5">
            <Calendar size={48} className="mb-4" />
            <h3 className="text-xl font-bold">Agenda</h3>
          </div>

          <Link
            to="/psicologo/mensagens"
            className="w-full min-h-48 border border-indigo-200 rounded-xl flex flex-col items-center justify-center text-indigo-600 text-center p-5"
          >
            <MessageCircle size={48} className="mb-4" />
            <h3 className="text-xl font-bold">Mensagens</h3>
          </Link>

          <Link
            to="/psicologo/casos"
            className="w-full min-h-48 border border-indigo-200 rounded-xl flex flex-col items-center justify-center text-indigo-600 text-center p-5"
          >
            <ClipboardList size={48} className="mb-4" />
            <h3 className="text-xl font-bold">Casos recebidos</h3>
          </Link>

          <Link
            to="/psicologo/relatorios"
            className="w-full min-h-48 border border-indigo-200 rounded-xl flex flex-col items-center justify-center text-indigo-600 text-center p-5"
          >
            <FileText size={48} className="mb-4" />
            <h3 className="text-xl font-bold">Gerar relatorios</h3>
          </Link>

          <Link
            to="/psicologo/meus-relatorios"
            className="w-full min-h-48 border border-indigo-200 rounded-xl flex flex-col items-center justify-center text-indigo-600 text-center p-5"
          >
            <FileArchive size={48} className="mb-4" />
            <h3 className="text-xl font-bold">Meus relatorios</h3>
          </Link>
        </section>

        <section className="max-w-3xl border border-indigo-100 rounded-lg p-5">
          <h3 className="text-2xl font-bold text-indigo-600 mb-3">Postagens do perfil</h3>
          <p className="text-gray-600">
            Para criar postagens reais com imagem ou video, entre em <strong>Meu perfil</strong>.
          </p>
        </section>
      </main>
    </div>
  )
}
