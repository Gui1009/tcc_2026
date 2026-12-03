import { useEffect, useState } from "react"
import api from "../services/api"

const nomes = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"]
export default function DisponibilidadeSemanal() {
  const [grade, setGrade] = useState(null)
  const [horarios, setHorarios] = useState([])
  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")
  const [salvando, setSalvando] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api.get("/auth/psicologo/agenda", { signal: controller.signal, timeout: 12000 }).then(({ data }) => {
      setGrade(data.dias); setHorarios(data.horarios); setErro("")
    }).catch(error => { if (!controller.signal.aborted) setErro(error.response?.data?.mensagem || "Não foi possível carregar sua disponibilidade.") })
    return () => controller.abort()
  }, [tentativa])
  async function salvar(event) {
    event.preventDefault(); setSalvando(true); setErro(""); setAviso("")
    try { const { data } = await api.put("/auth/psicologo/agenda", { dias: grade }, { timeout: 12000 }); setGrade(data.dias); setAviso(data.mensagem) }
    catch (error) { setErro(error.response?.data?.mensagem || "Não foi possível salvar os horários.") }
    finally { setSalvando(false) }
  }
  return <section className="rounded-xl bg-white border border-indigo-100 p-6">
    <h2 className="text-xl font-bold">Meus dias e horários de atendimento</h2>
    <p className="text-slate-600 my-3">Marque os horários em que aceita novas consultas, no horário de Cuiabá. Um dia sem horários fica fechado. Consultas já marcadas são mantidas.</p>
    {erro && <p role="alert" className="text-red-700 mb-3">{erro} {!grade && <button className="underline" onClick={() => setTentativa(v => v + 1)}>Tentar novamente</button>}</p>}
    {aviso && <p role="status" className="text-green-700 mb-3">{aviso}</p>}
    {!grade && !erro && <p>Carregando disponibilidade…</p>}
    {grade && <form onSubmit={salvar}>
      <fieldset disabled={salvando} className="space-y-4">{nomes.map((nome, dia) => <fieldset key={dia} className="border-t pt-3"><legend className="font-semibold px-1">{nome}</legend><div className="flex flex-wrap gap-3">{horarios.map(h => <label key={h} className="inline-flex items-center gap-2 border rounded-lg p-3 cursor-pointer"><input type="checkbox" checked={grade[dia].includes(h)} onChange={e => { setAviso(""); setGrade(atual => ({ ...atual, [dia]: e.target.checked ? [...atual[dia], h].sort() : atual[dia].filter(v => v !== h) })) }} />{h}</label>)}</div></fieldset>)}</fieldset>
      <button disabled={salvando} className="mt-5 bg-indigo-600 text-white rounded-lg px-5 py-3 disabled:opacity-50">{salvando ? "Salvando…" : "Salvar disponibilidade"}</button>
    </form>}
  </section>
}
