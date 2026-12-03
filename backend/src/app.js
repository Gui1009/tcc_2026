import express from "express"
import cors from "cors"
import path from "path"

import authRoutes from "./routes/authRoutes.js"

const app = express()

app.use(cors({
  origin(origin, callback) {
    const frontendUrl = process.env.FRONTEND_URL

    if (!origin || origin === frontendUrl || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
      callback(null, true)
      return
    }

    callback(new Error("Origem nao permitida pelo CORS."))
  }
}))
app.use(express.json({
  limit: "1mb"
}))
app.use("/uploads", express.static(path.resolve("uploads")))

app.use("/auth", authRoutes)

export default app
