import multer from "multer"
import path from "path"

const tiposPermitidos = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4"
]

const storage = multer.diskStorage({
  destination: "uploads",
  filename: (req, file, cb) => {
    const extensao = path.extname(file.originalname)
    const nomeArquivo = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extensao}`

    cb(null, nomeArquivo)
  }
})

export const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (!tiposPermitidos.includes(file.mimetype)) {
      cb(new Error("Tipo de arquivo nao permitido."))
      return
    }

    cb(null, true)
  },
  limits: {
    fileSize: 10 * 1024 * 1024
  }
})
