const autocannon = require('autocannon');
const { spawn } = require('child_process');
const fs = require('fs');

function runTest(url, title, payloadLength) {
    return new Promise((resolve) => {
        console.log(`Starting load test for ${title} with ${payloadLength} chars payload...`);
        const instance = autocannon({
            url,
            connections: 10,
            duration: 10,
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ input: "a".repeat(payloadLength) })
        }, (err, result) => {
            if (err) {
                console.error(`Error during ${title}:`, err);
                resolve({ title, reqPerSec: 0, avgLatency: 0, p99Latency: 0, errors: 100 });
            } else {
                console.log(`\n--- Results for ${title} ---`);
                console.log(`Requests/sec: ${result.requests.average}`);
                console.log(`Latency average (ms): ${result.latency.average}`);
                console.log(`Latency p99 (ms): ${result.latency.p99}`);
                console.log(`Errors: ${result.errors}`);
                console.log(`Timeouts: ${result.timeouts}`);
                console.log(`Non-2xx Responses: ${result.non2xx}`);

                resolve({
                    title,
                    reqPerSec: result.requests.average,
                    avgLatency: result.latency.average,
                    p99Latency: result.latency.p99,
                    errors: result.errors + result.timeouts + result.non2xx
                });
            }
        });

        autocannon.track(instance, { renderProgressBar: true });
    });
}

function generateHtmlReport(resultsArray) {
    const labels = [...new Set(resultsArray.map(r => r.scenario))];
    const badDataRps = resultsArray.filter(r => r.isBad).map(r => r.reqPerSec);
    const goodDataRps = resultsArray.filter(r => !r.isBad).map(r => r.reqPerSec);

    const badDataLat = resultsArray.filter(r => r.isBad).map(r => r.avgLatency);
    const goodDataLat = resultsArray.filter(r => !r.isBad).map(r => r.avgLatency);

    const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Benchmark Results: Event Loop vs Worker Pool</title>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #f8f9fa; padding: 2rem; color: #333; }
            .container { max-width: 1000px; margin: 0 auto; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            h1 { text-align: center; margin-bottom: 2rem; }
            .header-controls { display: flex; justify-content: flex-end; margin-bottom: 1rem; }
            button { background-color: #0d6efd; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 16px; font-weight: bold; }
            button:hover { background-color: #0b5ed7; }
            .chart-wrapper { display: flex; flex-direction: column; gap: 3rem; }
            .chart-container { position: relative; height: 350px; width: 100%; }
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
            <h1>Server Performance Benchmark Results</h1>
            
            <div class="header-controls">
                <button id="toggleViewBtn" onclick="toggleView()">Switch to Data Table</button>
            </div>

            <div id="graph-view" class="chart-wrapper">
                <div class="chart-container">
                    <canvas id="rpsChart"></canvas>
                </div>
                <div class="chart-container">
                    <canvas id="latencyChart"></canvas>
                </div>
            </div>

            <div id="table-view" class="table-wrapper">
                <h2>Raw Numerical Data</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Scenario</th>
                            <th>Architecture</th>
                            <th>Requests/sec</th>
                            <th>Avg Latency (ms)</th>
                            <th>p99 Latency (ms)</th>
                            <th>Total Errors</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${resultsArray.map(r => `
                        <tr>
                            <td>${r.scenario}</td>
                            <td>${r.title}</td>
                            <td>${r.reqPerSec.toFixed(2)}</td>
                            <td>${r.avgLatency.toFixed(2)}</td>
                            <td>${r.p99Latency.toFixed(2)}</td>
                            <td style="${r.errors > 0 ? 'color: red; font-weight: bold;' : 'color: green;'}">${r.errors}</td>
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

            const ctxRps = document.getElementById('rpsChart').getContext('2d');
            const ctxLatency = document.getElementById('latencyChart').getContext('2d');

             new Chart(ctxRps, {
                type: 'bar',
                data: {
                    labels: ${JSON.stringify(labels)},
                    datasets: [
                        { label: 'Bad Server (Blocked Event Loop)', data: ${JSON.stringify(badDataRps)}, backgroundColor: 'rgba(255, 99, 132, 0.7)', borderColor: 'rgb(255, 99, 132)', borderWidth: 1 },
                        { label: 'Good Server (Worker Pool)', data: ${JSON.stringify(goodDataRps)}, backgroundColor: 'rgba(75, 192, 192, 0.7)', borderColor: 'rgb(75, 192, 192)', borderWidth: 1 }
                    ]
                },
                options: { 
                    responsive: true, maintainAspectRatio: false,
                    plugins: { title: { display: true, text: 'Requests Per Second (Higher is Better)', font: { size: 16 } } },
                    scales: { y: { beginAtZero: true } }
                }
            });

            new Chart(ctxLatency, {
                type: 'bar',
                data: {
                    labels: ${JSON.stringify(labels)},
                    datasets: [
                        { label: 'Bad Server (Blocked Event Loop)', data: ${JSON.stringify(badDataLat)}, backgroundColor: 'rgba(255, 99, 132, 0.7)', borderColor: 'rgb(255, 99, 132)', borderWidth: 1 },
                        { label: 'Good Server (Worker Pool)', data: ${JSON.stringify(goodDataLat)}, backgroundColor: 'rgba(75, 192, 192, 0.7)', borderColor: 'rgb(75, 192, 192)', borderWidth: 1 }
                    ]
                },
                options: { 
                    responsive: true, maintainAspectRatio: false,
                    plugins: { title: { display: true, text: 'Average Latency in ms (Lower is Better)', font: { size: 16 } } },
                    scales: { y: { beginAtZero: true } }
                }
            });
        </script>
    </body>
    </html>
    `;
    return html;
}

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function start() {
    console.log("Starting servers for benchmarking...");

    // Spawn both server processes in the background
    const badServer = spawn('node', ['src/server-bad.js']);
    const goodServer = spawn('node', ['src/server-good.js']);

    // Give servers a short amount of time to bind to their ports
    await wait(2000);

    const scenarios = [
        { name: "Light (10 chars)", length: 10 },
        { name: "Moderate (100 chars)", length: 100 },
        { name: "Heavy (1k chars)", length: 1000 },
        { name: "Collapse (50k chars)", length: 50000 }
    ];

    const results = [];

    try {
        for (const scenario of scenarios) {
            console.log(`\n===========================================`);
            console.log(`   SCENARIO: ${scenario.name}`);
            console.log(`===========================================\n`);

            const badStat = await runTest("http://localhost:3000/test", "Bad Server (Blocking Event Loop)", scenario.length);
            const goodStat = await runTest("http://localhost:3001/test", "Good Server (Worker Pool)", scenario.length);

            results.push({ scenario: scenario.name, isBad: true, ...badStat });
            results.push({ scenario: scenario.name, isBad: false, ...goodStat });
        }
    } finally {
        console.log("\nShutting down servers...");
        badServer.kill();
        goodServer.kill();

        console.log("\nGenerating HTML Report...");
        const html = generateHtmlReport(results);

        const reportsDir = require('path').join(__dirname, '..', 'reports');
        if (!fs.existsSync(reportsDir)) {
            fs.mkdirSync(reportsDir, { recursive: true });
        }

        const reportPath = require('path').join(reportsDir, 'benchmark-report.html');
        fs.writeFileSync(reportPath, html);

        console.log(`Report created at ${reportPath}`);

        try {
            // Use dynamic import for ES module 'open' if available
            const open = (await import('open')).default;
            await open(reportPath);
            console.log("Successfully opened the browser!");
        } catch (e) {
            console.log(`Could not auto-open browser, but you can view the report directly by opening: ${reportPath}`);
        }
    }
}

start();
