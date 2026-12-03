export default function EmptyState({ icon: Icon, titulo, texto, acao }) {
  return (
    <div className="border border-indigo-100 rounded-lg p-6 text-center text-gray-600">
      {Icon && <Icon className="mx-auto mb-3 text-indigo-600" size={42} />}
      <p className="font-bold text-indigo-600">{titulo}</p>
      {texto && <p className="mt-2">{texto}</p>}
      {acao && <div className="mt-5 flex justify-center">{acao}</div>}
    </div>
  )
}
