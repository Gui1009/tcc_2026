import { describe, expect, it } from "vitest"
import { periodoIndicadores, resumirConsultas } from "../../src/services/indicadoresService.js"

describe("indicadores de atendimento", () => {
  it("inclui o dia final completo no horario de Cuiaba", () => {
    const p = periodoIndicadores("2026-10-01", "2026-10-02")
    expect(p.de.toISOString()).toBe("2026-10-01T04:00:00.000Z")
    expect(p.ateExclusivo.toISOString()).toBe("2026-10-03T04:00:00.000Z")
  })
  it.each([["2026-02-30", "2026-03-01"], ["2026-10-02", "2026-10-01"], ["2025-01-01", "2026-10-01"], ["", "2026-10-01"]])("rejeita periodo invalido %s %s", (inicio, fim) => {
    expect(() => periodoIndicadores(inicio, fim)).toThrow()
  })
  it("exclui canceladas e sem resultado do denominador de comparecimento", () => {
    const p = periodoIndicadores("2026-10-01", "2026-10-02")
    const consultas = ["realizado", "realizado", "falta", "cancelado", "agendado"].map(status => ({ status, data: new Date("2026-10-01T13:00:00Z") }))
    const r = resumirConsultas(consultas, p, new Date("2026-10-02T13:00:00Z"))
    expect(r).toMatchObject({ total: 5, realizadas: 2, faltas: 1, canceladas: 1, agendadas: 1, semResultado: 1, comparecimento: 66.7 })
    expect(r.dias[1].total).toBe(0)
  })
  it("nao transforma consulta em andamento em pendencia nem ausencia de dados em zero por cento", () => {
    const p = periodoIndicadores("2026-10-01", "2026-10-01")
    const r = resumirConsultas([{ status: "agendado", data: new Date("2026-10-01T13:00:00Z") }], p, new Date("2026-10-01T13:30:00Z"))
    expect(r.semResultado).toBe(0)
    expect(r.comparecimento).toBeNull()
  })
  it("atribui madrugada UTC ao dia local correto e ignora registros fora do periodo", () => {
    const r = resumirConsultas([{status:"realizado",data:new Date("2026-10-02T03:59:59Z")},{status:"falta",data:new Date("2026-10-02T04:00:00Z")}], periodoIndicadores("2026-10-01","2026-10-01"))
    expect(r.total).toBe(1)
    expect(r.dias[0].dia).toBe("2026-10-01")
  })
})
