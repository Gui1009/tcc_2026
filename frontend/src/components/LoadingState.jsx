export default function LoadingState({ texto = "Carregando..." }) {
  return (
    <main className="min-h-screen bg-white flex items-center justify-center p-6">
      <p className="text-indigo-600 text-xl font-bold">{texto}</p>
    </main>
  )
}
