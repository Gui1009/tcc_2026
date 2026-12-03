import { useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import api from "../services/api"

function periodoInicial() {
  const fim = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(new Date())
  const inicio = new Date(new Date(`${fim}T12:00:00Z`).getTime() - 29 * 86400000).toISOString().slice(0, 10)
  return { inicio, fim }
}
export default function Indicadores() {
  const usuario = JSON.parse(localStorage.getItem("usuario") || "null")
  const permitido = ["psicologo", "admin"].includes(usuario?.tipo)
  const [periodo, setPeriodo] = useState(periodoInicial)
  const [aplicado, setAplicado] = useState(periodo)
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState("")
  const [carregando, setCarregando] = useState(true)
  useEffect(() => {
    if (!permitido) return
    const controller = new AbortController()
    async function carregar() {
      setCarregando(true); setErro(""); setDados(null)
      try { const { data } = await api.get("/auth/indicadores", { params: aplicado, signal: controller.signal, timeout: 15000 }); setDados(data) }
      catch (error) { if (!controller.signal.aborted) setErro(error.response?.data?.mensagem || "Não foi possível carregar os indicadores.") }
      finally { if (!controller.signal.aborted) setCarregando(false) }
    }
    carregar()
    return () => controller.abort()
  }, [aplicado, permitido])
  if (!usuario) return <Navigate to="/login" />
  if (!permitido) return <Navigate to="/paciente" />
  const cartoes = dados ? [
    ["Consultas no período", dados.total], ["Realizadas", dados.realizadas], ["Faltas", dados.faltas],
    ["Canceladas", dados.canceladas], ["Agendadas / sem resultado", dados.agendadas],
    ["Comparecimento", dados.comparecimento === null ? "—" : `${dados.comparecimento.toLocaleString("pt-BR")}%`]
  ] : []
  return <main className="min-h-screen bg-slate-50">
    <header className="bg-indigo-600 text-white px-6 py-8"><div className="max-w-6xl mx-auto"><h1 className="text-3xl font-bold">Indicadores de atendimento</h1><p className="mt-2">{usuario.tipo === "admin" ? "Visão geral da plataforma" : "Seus atendimentos"} · Horário de Cuiabá</p></div></header>
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex gap-5"><Link className="text-indigo-700 font-semibold" to={usuario.tipo === "admin" ? "/admin" : "/psicologo"}>← Voltar ao painel</Link><Link className="text-indigo-700 font-semibold" to="/agenda">Abrir agenda</Link></div>
      <form onSubmit={e => { e.preventDefault(); setAplicado({ ...periodo }) }} className="bg-white rounded-xl border p-5 flex flex-wrap items-end gap-4">
        <label className="font-semibold">De<input required type="date" value={periodo.inicio} max={periodo.fim} onChange={e => setPeriodo({ ...periodo, inicio: e.target.value })} className="block border rounded-lg p-2 mt-1" /></label>
        <label className="font-semibold">Até<input required type="date" value={periodo.fim} min={periodo.inicio} onChange={e => setPeriodo({ ...periodo, fim: e.target.value })} className="block border rounded-lg p-2 mt-1" /></label>
        <button disabled={carregando} className="bg-indigo-600 text-white rounded-lg px-5 py-3 disabled:opacity-50">{carregando ? "Carregando…" : "Aplicar período"}</button>
        <p className="text-sm text-slate-500">Até 366 dias. Contagem pela data da consulta.</p>
      </form>
      {erro && <p role="alert" className="bg-red-50 text-red-700 p-4 rounded-lg">{erro}</p>}
      {carregando && <p role="status">Buscando indicadores…</p>}
      {dados && <>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{cartoes.map(([titulo, valor]) => <article key={titulo} className="bg-white border border-indigo-100 rounded-xl p-5"><h2 className="text-slate-600 text-sm font-semibold">{titulo}</h2><p className="text-3xl text-indigo-700 font-bold mt-2">{valor}</p></article>)}</div>
        <p className="text-sm text-slate-600">Comparecimento = realizadas ÷ (realizadas + faltas). Cancelamentos e consultas sem resultado não entram no cálculo. “—” indica que ainda não há resultados registrados.</p>
        <section className="bg-amber-50 border border-amber-100 rounded-xl p-5"><h2 className="font-bold">Pendências</h2><p className="mt-2">{dados.semResultado} consulta(s) do período já terminaram e aguardam registro do resultado.</p><p className="mt-1">{dados.casosPendentes} caso(s) aguardam resposta na fila atual, independentemente do período selecionado.</p></section>
        {!dados.total && <p className="bg-white border rounded-xl p-6">Nenhuma consulta encontrada no período. Os indicadores aparecerão conforme a agenda for utilizada.</p>}
        {dados.total > 0 && <section className="bg-white border rounded-xl p-5"><h2 className="font-bold text-xl mb-4">Consultas por dia</h2><div className="overflow-x-auto"><table className="w-full text-sm text-left"><caption className="text-left text-slate-500 mb-3">Dias com consultas no período escolhido. Apenas totais, sem nomes ou conteúdo clínico.</caption><thead><tr>{["Data", "Total", "Realizadas", "Faltas", "Canceladas", "Agendadas"].map(t => <th key={t} scope="col" className="p-3 border-b">{t}</th>)}</tr></thead><tbody>{dados.dias.filter(d => d.total > 0).map(d => <tr key={d.dia}><th scope="row" className="p-3 border-b font-normal">{d.dia.split("-").reverse().join("/")}</th>{[d.total, d.realizadas, d.faltas, d.canceladas, d.agendadas].map((v, i) => <td key={i} className="p-3 border-b">{v}</td>)}</tr>)}</tbody></table></div></section>}
      </>}
    </div>
  </main>
}
