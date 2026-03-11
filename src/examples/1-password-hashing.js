const bcrypt = require('bcryptjs');

console.log("=========================================");
console.log("   EXAMPLE 1: Password Hashing");
console.log("=========================================");
console.log("Why it blocks: Cryptographic hashing algorithms like bcrypt are intentionally designed to be slow and CPU-intensive to prevent brute-force attacks.");
console.log("Using pure JS implementations (like bcryptjs) synchronously will freeze the Event Loop for the entire duration of the hash.");

const start = Date.now();
const passwords = ["password123", "admin123", "letmein", "qwerty", "supersecret"];

console.log(`\nHashing ${passwords.length} passwords...`);

for (const pass of passwords) {
    // This is synchronous CPU work! The event loop is blocked here.
    const salt = bcrypt.genSaltSync(12); // Cost factor of 12 is quite heavy
    bcrypt.hashSync(pass, salt);
}

const end = Date.now();
console.log(`\n❌ Event Loop was completely frozen for ${end - start}ms!`);
console.log("If an HTTP server processes 5 logins at once with this code, every other user on the site would experience a timeout/lag spike.");
console.log("💡 SOLUTION: Move password hashing to a Worker Pool, or use the native async bindings of the C++ 'bcrypt' module (which uses libuv's hidden thread pool).");
