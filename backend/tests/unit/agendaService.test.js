import { describe, it, expect } from "vitest"
import { dataConsulta, calendarioConsulta, validarGrade, gradePadrao, horariosDoDia } from "../../src/services/agendaService.js"

describe("horarios e calendario", () => {
  it("respeita dias fechados e horarios escolhidos", () => {
    const grade = gradePadrao()
    grade[1] = []
    grade[2] = ["14:00"]
    expect(horariosDoDia(validarGrade(grade), "2026-10-26")).toEqual([])
    expect(horariosDoDia(grade, "2026-10-27")).toEqual(["14:00"])
  })
  it("rejeita grade incompleta ou horarios fora dos intervalos de uma hora", () => {
    expect(() => validarGrade({})).toThrow()
    expect(() => validarGrade({ ...gradePadrao(), 1: ["09:15"] })).toThrow()
    expect(() => validarGrade({ ...gradePadrao(), 1: ["09:00", "09:00"] })).toThrow()
  })
  const agora = new Date("2026-10-26T10:00:00Z")
  it("converte o horario de Cuiaba para UTC", () => {
    expect(dataConsulta("2026-10-27", "09:00", agora).toISOString()).toBe("2026-10-27T13:00:00.000Z")
  })
  it.each([["2026-02-30", "09:00"], ["2026-10-25", "09:00"], ["2026-10-27", "09:15"], ["2027-10-26", "09:00"], [null, "09:00"]])("rejeita data/horario invalido %s %s", (dia, horario) => {
    expect(() => dataConsulta(dia, horario, agora)).toThrow()
  })
  it("exporta instante UTC e alarme de 30 minutos sem dados clinicos", () => {
    const ics = calendarioConsulta({ id: 4, data: new Date("2026-10-27T13:00:00Z"), criadoEm: agora })
    expect(ics).toContain("DTSTART:20261027T130000Z\r\nDTEND:20261027T140000Z")
    expect(ics).toContain("TRIGGER:-PT30M")
    expect(ics).toContain("UID:consulta-4@tcc-agenda")
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true)
  })
})
