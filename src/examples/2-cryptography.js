const crypto = require('crypto');

console.log("=========================================");
console.log("   EXAMPLE 2: Cryptography / Key Derivation");
console.log("=========================================");
console.log("Why it blocks: Key derivation functions like PBKDF2, Scrypt, or Argon2 iterate mathematical equations hundreds of thousands of times.");

const start = Date.now();
const userSecrets = ["user_1_secret", "user_2_secret", "user_3_secret"];

console.log(`\nDeriving keys for ${userSecrets.length} secure secrets...`);

for (const secret of userSecrets) {
    // 500,000 iterations! Extremely CPU heavy.
    // pbkdf2Sync blocks the Node Event loop completely.
    crypto.pbkdf2Sync(secret, 'static_salt', 500000, 64, 'sha512');
}

const end = Date.now();
console.log(`\n❌ Event Loop was completely frozen for ${end - start}ms!`);
console.log("💡 SOLUTION: Use crypto.pbkdf2 (the async callback version which uses native libuv threads) OR offload custom cryptography to a Piscina worker pool.");
