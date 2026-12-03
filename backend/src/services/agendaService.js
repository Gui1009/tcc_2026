export const HORARIOS = ["09:00", "10:30", "14:00", "15:30", "17:00"]
export const FUSO = "America/Cuiaba"

export function gradePadrao() { return Object.fromEntries(Array.from({ length: 7 }, (_, dia) => [String(dia), [...HORARIOS]])) }
export function validarGrade(dias) {
  if (!dias || typeof dias !== "object" || Array.isArray(dias) || Object.keys(dias).length !== 7) throw Object.assign(new Error("Informe os sete dias da semana."), { status: 400 })
  const grade = {}
  for (let dia = 0; dia < 7; dia++) {
    const horarios = dias[dia]
    if (!Array.isArray(horarios) || horarios.length > HORARIOS.length || horarios.some(h => !HORARIOS.includes(h)) || new Set(horarios).size !== horarios.length) throw Object.assign(new Error("Horarios invalidos na grade semanal."), { status: 400 })
    grade[dia] = [...horarios].sort()
  }
  return grade
}
export function lerGrade(agenda) {
  if (!agenda) return gradePadrao()
  try { return validarGrade(JSON.parse(agenda.disponibilidade)) }
  catch { return Object.fromEntries(Array.from({ length: 7 }, (_, dia) => [String(dia), []])) }
}
export function horariosDoDia(grade, dia) {
  return grade[new Date(`${dia}T12:00:00Z`).getUTCDay()] || []
}

export function dataConsulta(dia, horario, agora = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia || "") || !HORARIOS.includes(horario)) {
    throw Object.assign(new Error("Escolha uma data e um horario validos."), { status: 400 })
  }
  const data = new Date(`${dia}T${horario}:00-04:00`)
  if (!Number.isFinite(data.getTime()) || new Date(`${dia}T12:00:00Z`).toISOString().slice(0, 10) !== dia || data <= agora || data - agora > 90 * 86400000) {
    throw Object.assign(new Error("Escolha um horario futuro nos proximos 90 dias."), { status: 400 })
  }
  return data
}

function utc(data) {
  return new Date(data).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
}

export function calendarioConsulta(consulta) {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TCC//Agenda//PT-BR", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:consulta-${consulta.id}@tcc-agenda`, `DTSTAMP:${utc(consulta.criadoEm)}`,
    `DTSTART:${utc(consulta.data)}`, `DTEND:${utc(new Date(new Date(consulta.data).getTime() + 3600000))}`,
    "SUMMARY:Consulta agendada", "DESCRIPTION:Confira os detalhes no sistema de atendimento.",
    "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:Consulta em 30 minutos",
    "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n")
}
