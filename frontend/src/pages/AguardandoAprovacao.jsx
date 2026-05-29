import { Link } from "react-router-dom"
import { Clock } from "lucide-react"

export default function AguardandoAprovacao() {
  return (
    <main className="min-h-screen bg-white flex items-center justify-center px-6">
      <section className="max-w-lg text-center">
        <Clock size={72} className="text-indigo-600 mx-auto mb-6" />
        <h1 className="text-3xl font-bold text-indigo-600 mb-4">
          Cadastro em analise
        </h1>
        <p className="text-gray-600 mb-8">
          Seu cadastro profissional foi enviado para o administrador. Quando for aprovado,
          seu proximo login dara acesso a home de psicologo. Enquanto isso, voce pode usar
          a plataforma como paciente.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Link
            to="/paciente"
            className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold flex items-center justify-center"
          >
            Entrar como paciente por enquanto
          </Link>
          <Link
            to="/login"
            className="border border-indigo-300 text-indigo-600 px-8 py-3 rounded-lg font-bold flex items-center justify-center"
          >
            Sair
          </Link>
        </div>
      </section>
    </main>
  )
}
