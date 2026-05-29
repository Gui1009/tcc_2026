import multer from "multer"
import path from "path"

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
  limits: {
    fileSize: 50 * 1024 * 1024
  }
})
