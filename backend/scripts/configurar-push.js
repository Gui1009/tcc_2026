import { readFileSync, appendFileSync } from "node:fs"
import webpush from "web-push"
import dotenv from "dotenv"

const arquivo = new URL("../.env", import.meta.url)
let atual = ""
try { atual = readFileSync(arquivo, "utf8") } catch (error) { if (error.code !== "ENOENT") throw error }
const env = dotenv.parse(atual)
if (env.VAPID_PUBLIC_KEY || env.VAPID_PRIVATE_KEY) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) throw new Error("Configuracao VAPID incompleta. Corrija o par de chaves no .env.")
  console.log("Chaves VAPID existentes preservadas.")
} else {
  const chaves = webpush.generateVAPIDKeys()
  appendFileSync(arquivo, `\nVAPID_PUBLIC_KEY=${chaves.publicKey}\nVAPID_PRIVATE_KEY=${chaves.privateKey}\n`)
  console.log("Chaves VAPID salvas apenas no .env local.")
}
if (!env.VAPID_SUBJECT) {
  appendFileSync(arquivo, "\nVAPID_SUBJECT=https://localhost\n")
  console.log("Antes de publicar, configure VAPID_SUBJECT com o dominio HTTPS ou mailto de contato do projeto.")
}
