export function textoValido(valor, { min = 1, max = 255 } = {}) {
  return typeof valor === "string" && valor.trim().length >= min && valor.trim().length <= max
}

export function emailValido(email) {
  return textoValido(email, { max: 255 }) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}
