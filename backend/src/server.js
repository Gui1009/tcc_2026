import dotenv from "dotenv"
import http from "http"
import app from "./app.js"
import { initChatWebSocket } from "./websocket/chatSocket.js"
import { iniciarLembretes } from "./services/pushService.js"

dotenv.config()

const server = http.createServer(app)

initChatWebSocket(server)
iniciarLembretes()

server.listen(3000, () => {
  console.log("Servidor rodando na porta 3000")
})
