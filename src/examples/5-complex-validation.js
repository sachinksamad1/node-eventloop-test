const { z } = require('zod');

console.log("=========================================");
console.log("   EXAMPLE 5: Complex Payload Validation");
console.log("=========================================");
console.log("Why it blocks: Validating a huge array of deeply nested structures requires thousands of synchronous type checks and branch evaluations by the validation library (like Zod, Yup, or Joi).");

// Complex Schema
const schema = z.array(z.object({
    id: z.number(),
    uuid: z.string().uuid(),
    status: z.enum(["active", "pending", "banned"]),
    metadata: z.object({
        tags: z.array(z.string().min(3)),
        timestamp: z.string().datetime(),
        flags: z.record(z.boolean())
    }).strict()
}));

console.log("\nGenerating massive 100,000 item payload to validate...");

// Generate 100k items
const payload = Array.from({ length: 100000 }).map((_, i) => ({
    id: i,
    uuid: "123e4567-e89b-12d3-a456-426614174000",
    status: "active",
    metadata: {
        tags: ["validation", "test", "load"],
        timestamp: new Date().toISOString(),
        flags: { isValid: true, isChecked: false }
    }
}));

console.log("Triggering Zod Schema Validation...");

const start = Date.now();

// Synchronous blocking block checking 100,000 deep objects
schema.safeParse(payload);

const end = Date.now();
console.log(`\n❌ Event Loop was completely frozen for ${end - start}ms!`);
console.log("Validating bulk uploads or huge batch-processing requests directly in your route handler will crash concurrent performance.");
console.log("💡 SOLUTION: Validate line-by-line via Streams, chunk the array into the setImmediate queue, or throw it to a Worker Pool.");
