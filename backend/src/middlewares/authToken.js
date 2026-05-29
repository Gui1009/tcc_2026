import jwt from "jsonwebtoken"

export function autenticar(req, res, next) {
  const authHeader = req.headers.authorization
  const [, token] = authHeader?.split(" ") || []

  if (!token) {
    return res.status(401).json({ mensagem: "Token nao informado." })
  }

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET)
    return next()
  } catch (error) {
    return res.status(401).json({ mensagem: "Token invalido." })
  }
}

export function exigirAdmin(req, res, next) {
  if (req.usuario?.tipo !== "admin") {
    return res.status(403).json({ mensagem: "Acesso permitido apenas para administradores." })
  }

  return next()
}

export function exigirPsicologoOuAdmin(req, res, next) {
  if (!["psicologo", "admin"].includes(req.usuario?.tipo)) {
    return res.status(403).json({ mensagem: "Acesso permitido apenas para psicologos." })
  }

  return next()
}
