console.log("=========================================");
console.log("   EXAMPLE 3: Image / Video Processing");
console.log("=========================================");
console.log("Why it blocks: Manipulating pixels requires iterating over massive data buffers. A single 1080p image contains >8,000,000 data points.");

const width = 1920;
const height = 1080;
// 4 channels (RGBA)
const pixels = new Uint8Array(width * height * 4);

// Populate with dummy bytes
for (let i = 0; i < pixels.length; i++) pixels[i] = Math.random() * 255;

console.log(`\nApplying complex color convolution filter to a ${width}x${height} image buffer (8.2M array elements)...`);

const start = Date.now();

// Heavy pixel math across millions of array bounds
for (let i = 0; i < pixels.length; i += 4) {
    // Modifying Red, Green, Blue channels with math
    pixels[i] = (pixels[i] * 1.2) % 255;
    pixels[i + 1] = (pixels[i + 1] + 50) % 255;
    pixels[i + 2] = Math.max(0, pixels[i + 2] - 20);
}

const end = Date.now();
console.log(`\n❌ Event Loop was completely frozen for ${end - start}ms!`);
console.log("If you do this directly in Express, video transcoders or image resizers will kill your API response times.");
console.log("💡 SOLUTION: Offload canvas/image manipulation to a Worker Pool.");
