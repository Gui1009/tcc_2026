const DIA = 86400000
export function periodoIndicadores(inicio, fim) {
  function converter(valor) {
    if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) throw new Error("Informe as datas inicial e final.")
    const data = new Date(`${valor}T00:00:00-04:00`)
    if (!Number.isFinite(data.getTime()) || new Date(`${valor}T12:00:00Z`).toISOString().slice(0, 10) !== valor) throw new Error("Data invalida.")
    return data
  }
  const de = converter(inicio)
  const ate = converter(fim)
  if (ate < de || ate - de >= 366 * DIA) throw new Error("Escolha um periodo de ate 366 dias, com inicio anterior ou igual ao fim.")
  return { de, ateExclusivo: new Date(ate.getTime() + DIA) }
}

export function resumirConsultas(consultas, periodo, agora = new Date()) {
  const totais = { total: 0, agendadas: 0, realizadas: 0, faltas: 0, canceladas: 0, semResultado: 0 }
  const dias = new Map()
  for (let tempo = periodo.de.getTime(); tempo < periodo.ateExclusivo.getTime(); tempo += DIA) {
    const dia = new Date(tempo - 4 * 3600000).toISOString().slice(0, 10)
    dias.set(dia, { dia, total: 0, realizadas: 0, faltas: 0, canceladas: 0, agendadas: 0 })
  }
  const chaves = { agendado: "agendadas", realizado: "realizadas", falta: "faltas", cancelado: "canceladas" }
  for (const consulta of consultas) {
    const dia = new Date(new Date(consulta.data).getTime() - 4 * 3600000).toISOString().slice(0, 10)
    const linha = dias.get(dia)
    if (!linha) continue
    totais.total++; linha.total++
    const chave = chaves[consulta.status]
    if (chave) { totais[chave]++; linha[chave]++ }
    if (consulta.status === "agendado" && new Date(consulta.data).getTime() + 3600000 <= agora.getTime()) totais.semResultado++
  }
  const resultados = totais.realizadas + totais.faltas
  return { ...totais, comparecimento: resultados ? Math.round(totais.realizadas / resultados * 1000) / 10 : null, dias: [...dias.values()] }
}
