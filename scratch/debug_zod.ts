import { BillSchema } from "./src/lib/schemas"
import * as z from "zod"

type InferType = z.infer<typeof BillSchema>
const test: InferType = {
    title: "test",
    amount: 100,
    dueDate: new Date(),
    status: "UNPAID"
}
console.log("Inferred type title:", typeof test.title)
console.log("Inferred type amount:", typeof test.amount)
