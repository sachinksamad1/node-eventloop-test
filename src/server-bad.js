const express = require("express")
const { z } = require("zod")

const app = express()

app.use(express.json({ limit: "50mb" }))

function cpuHeavyCheck(str) {
    // simulate expensive CPU work
    let sum = 0
    for (let i = 0; i < str.length * 100000; i++) {
        sum += i
    }
    return sum % 2 === 0
}

const schema = z.object({
    input: z
        .string()
        .refine((val) => cpuHeavyCheck(val), {
            message: "failed heavy validation",
        })
        .max(50000)
})

app.post("/test", (req, res) => {
    try {
        schema.parse(req.body)
        res.json({ status: "ok" })
    } catch (e) {
        res.status(400).json({ error: e.message })
    }
})

app.listen(3000, () => {
    console.log("BAD server running on port 3000")
})