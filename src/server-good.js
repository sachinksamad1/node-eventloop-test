const express = require("express")
const { z } = require("zod")
const Piscina = require("piscina")
const path = require("path")

const piscina = new Piscina({
  filename: path.resolve(__dirname, 'worker.js')
});

const app = express()

app.use(express.json({ limit: "1mb" }))

const schema = z.object({
  input: z
    .string()
    .min(1)
    .max(50000)
})

app.post("/test", async (req, res) => {
  try {
    const data = schema.parse(req.body)

    const result = await piscina.run(data.input)

    res.json({ status: "ok", result })
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

app.listen(3001, () => {
  console.log("GOOD server (Pool) running on port 3001")
})