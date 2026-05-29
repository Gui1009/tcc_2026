import express from "express"
import cors from "cors"
import path from "path"

import authRoutes from "./routes/authRoutes.js"

const app = express()

app.use(cors())
app.use(express.json())
app.use("/uploads", express.static(path.resolve("uploads")))

app.use("/auth", authRoutes)

export default app
