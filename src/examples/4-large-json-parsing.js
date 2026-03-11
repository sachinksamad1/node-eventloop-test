console.log("=========================================");
console.log("   EXAMPLE 4: Large JSON Parsing");
console.log("=========================================");
console.log("Why it blocks: JSON.parse() and JSON.stringify() are fully synchronous in V8. Parsing massive JSON strings forces V8 to halt the event loop to traverse and allocate the nested object structures in memory.");

console.log("\nGenerating massive mock JSON string (simulating an enormous API response or database dump)...");

const massiveObject = { data: [] };
for (let i = 0; i < 500000; i++) {
    massiveObject.data.push({ id: i, payload: "some_data", nested: { flag: true } });
}
const hugeJsonString = JSON.stringify(massiveObject);
console.log(`String generated! Size: ${(hugeJsonString.length / 1024 / 1024).toFixed(2)} MB`);

console.log("\nParsing back to object...");

const start = Date.now();

// This strictly blocks the thread while the AST parses 500,000 nodes
const obj = JSON.parse(hugeJsonString);

const end = Date.now();
console.log(`\n❌ Event Loop was completely frozen for ${end - start}ms!`);
console.log(`Successfully parsed ${obj.data.length} keys.`);
console.log("💡 SOLUTION: Use streaming parsers (like 'JSONStream' or 'stream-json') to chunk the parsing, OR delegate it to a Worker Pool so the main thread never misses an HTTP request.");
