const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const examplesDir = path.join(__dirname, 'examples');
const files = fs.readdirSync(examplesDir).filter(f => f.endsWith('.js')).sort();

const results = [];

console.log('Running Target Scenarios to Measure Direct Event Loop Blocking...\n');

for (const file of files) {
    console.log(`Executing ${file}...`);
    try {
        const out = execSync(`node ${path.join(examplesDir, file)}`, { encoding: 'utf-8' });
        console.log(out);

        // Match the "Event Loop was completely frozen for {X}ms!" log
        const match = out.match(/frozen for (\d+)ms/);
        const time = match ? parseInt(match[1]) : 0;

        // Format file name into a readable chart label (e.g. 1-password-hashing.js -> Password Hashing)
        const name = file.replace(/^\d+-/, '').replace('.js', '').split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        results.push({ name, time });
    } catch (err) {
        console.error(`Failed to execute ${file}:`, err.message);
    }
}

function generateHtmlReport(data) {
    const labels = data.map(r => r.name);
    const times = data.map(r => r.time);

    const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Benchmark Results: Event Loop Blockers</title>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #f8f9fa; padding: 2rem; color: #333; }
            .container { max-width: 1000px; margin: 0 auto; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            h1 { text-align: center; margin-bottom: 2rem; }
            .header-controls { display: flex; justify-content: flex-end; margin-bottom: 1rem; }
            button { background-color: #0d6efd; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 16px; font-weight: bold; }
            button:hover { background-color: #0b5ed7; }
            .chart-wrapper { display: flex; flex-direction: column; gap: 3rem; }
            .chart-container { position: relative; height: 450px; width: 100%; }
            .table-wrapper { display: none; margin-top: 1rem; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #dee2e6; padding: 12px; text-align: right; }
            th { background-color: #f1f3f5; }
            th:first-child, td:first-child { text-align: left; }
            tr:nth-child(even) { background-color: #f8f9fa; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>Event Loop Blocking Time (ms) by Task</h1>

            <div class="header-controls">
                <button id="toggleViewBtn" onclick="toggleView()">Switch to Data Table</button>
            </div>

            <div id="graph-view" class="chart-wrapper">
                <div class="chart-container">
                    <canvas id="blockChart"></canvas>
                </div>
                <p style="text-align: center; color: #666; margin-top: 1rem;">
                    Values represent the exact number of consecutive milliseconds the Node.js main thread was <b>completely frozen</b> for each simulated CPU task.<br>
                    During this time, the server cannot accept any new TCP connections or process HTTP requests.
                </p>
            </div>

            <div id="table-view" class="table-wrapper">
                <h2>Raw Numerical Data</h2>
                <table>
                    <thead>
                        <tr>
                            <th>CPU Simulation Task</th>
                            <th>Event Loop Frozen Time (ms)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.map(r => `
                        <tr>
                            <td>${r.name}</td>
                            <td style="color: #dc3545; font-weight: bold;">${r.time} ms</td>
                        </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
        <script>
            let isGraphView = true;
            function toggleView() {
                isGraphView = !isGraphView;
                document.getElementById('graph-view').style.display = isGraphView ? 'flex' : 'none';
                document.getElementById('table-view').style.display = isGraphView ? 'none' : 'block';
                document.getElementById('toggleViewBtn').innerText = isGraphView ? 'Switch to Data Table' : 'Switch to Graph View';
            }

            const ctxBlock = document.getElementById('blockChart').getContext('2d');

             new Chart(ctxBlock, {
                type: 'bar',
                data: {
                    labels: ${JSON.stringify(labels)},
                    datasets: [
                        { 
                            label: 'Event Loop Frozen Time (ms)', 
                            data: ${JSON.stringify(times)}, 
                            backgroundColor: 'rgba(220, 53, 69, 0.7)', 
                            borderColor: 'rgb(220, 53, 69)', 
                            borderWidth: 1 
                        }
                    ]
                },
                options: { 
                    responsive: true, maintainAspectRatio: false,
                    plugins: { 
                        title: { display: true, text: 'Milliseconds Frozen', font: { size: 16 } }, 
                        legend: { display: false } 
                    },
                    scales: { 
                        y: { beginAtZero: true, title: { display: true, text: 'Time (ms)' } } 
                    }
                }
            });
        </script>
    </body>
    </html>
    `;
    return html;
}

const html = generateHtmlReport(results);

const reportsDir = path.join(__dirname, '..', 'reports');
if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
}

const reportPath = path.join(reportsDir, 'examples-report.html');
fs.writeFileSync(reportPath, html);

console.log(`\n===========================================`);
console.log(`Report created at: ${reportPath}`);
console.log(`===========================================\n`);

(async () => {
    try {
        // Use dynamic import for ES module 'open'
        const open = (await import('open')).default;
        await open(reportPath);
        console.log("Successfully opened the browser with graphical test results!");
    } catch (e) {
        console.log("Could not auto-open browser.");
    }
})();
