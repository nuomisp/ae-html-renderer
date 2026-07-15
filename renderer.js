const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

// Simple CLI Argument Parser
function parseArgs() {
    const args = {};
    for (let i = 2; i < process.argv.length; i++) {
        const arg = process.argv[i];
        if (arg.startsWith('--')) {
            const nextArg = process.argv[i + 1];
            // convert kebab-case to camelCase
            const key = arg.slice(2).replace(/-([a-z])/g, g => g[1].toUpperCase());
            if (nextArg && !nextArg.startsWith('--')) {
                args[key] = nextArg;
                i++;
            } else {
                args[key] = true;
            }
        }
    }
    return args;
}

// Find local browser executable (prefer Edge, then Chrome)
function findBrowserPath() {
    const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
    const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
    const chromePathX86 = "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe";

    if (fs.existsSync(edgePath)) return edgePath;
    if (fs.existsSync(chromePath)) return chromePath;
    if (fs.existsSync(chromePathX86)) return chromePathX86;
    return null;
}

async function main() {
    const args = parseArgs();
    
    // Check required arguments
    const htmlPath = args.html;
    const width = parseInt(args.width || '1920');
    const height = parseInt(args.height || '1080');
    const fps = parseInt(args.fps || '30');
    const totalFrames = parseInt(args.totalFrames || '150');
    const jsTemplate = args.jsTemplate || 'window.seekToFrame({frame})';
    const outputDir = args.outputDir || path.join(__dirname, 'output');

    if (!htmlPath) {
        console.error("Error: Missing required argument --html");
        process.exit(1);
    }

    if (!fs.existsSync(htmlPath)) {
        console.error(`Error: HTML file does not exist at: ${htmlPath}`);
        process.exit(1);
    }

    const browserPath = findBrowserPath();
    if (!browserPath) {
        console.error("Error: Could not find local Edge or Google Chrome installation.");
        process.exit(1);
    }

    console.log(`[INFO] Using Browser: ${browserPath}`);
    console.log(`[INFO] Rendering File: ${htmlPath}`);
    console.log(`[INFO] Resolution: ${width}x${height} @ ${fps}fps`);
    console.log(`[INFO] Total Frames to Render: ${totalFrames}`);
    console.log(`[INFO] JS Frame Controller: ${jsTemplate}`);
    console.log(`[INFO] Output Directory: ${outputDir}`);

    // Create output directory if it doesn't exist
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    // Launch headless browser
    const browser = await puppeteer.launch({
        executablePath: browserPath,
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--allow-file-access-from-files',
            '--force-color-profile=srgb',
            '--hide-scrollbars'
        ]
    });

    try {
        const page = await browser.newPage();
        await page.setViewport({ width, height, deviceScaleFactor: 1 });

        // Load the HTML file (convert local file path to file URL)
        const fileUrl = 'file:///' + path.resolve(htmlPath).replace(/\\/g, '/');
        await page.goto(fileUrl, { waitUntil: 'networkidle0' });

        // Force body transparent background to ensure clean alpha channel
        await page.evaluate(() => {
            document.body.style.background = 'transparent';
            if (document.documentElement) {
                document.documentElement.style.background = 'transparent';
            }
        });

        // Frame rendering loop
        for (let frame = 0; frame < totalFrames; frame++) {
            const timeMs = (frame / fps) * 1000;
            
            // Build JS expression by replacing templates
            const jsExpression = jsTemplate
                .replace(/{frame}/g, frame.toString())
                .replace(/{time}/g, timeMs.toString());

            // Run JS code to update animation state to this specific frame
            await page.evaluate((expr) => {
                try {
                    // Execute the dynamic JS expression
                    return eval(expr);
                } catch (e) {
                    console.error("JS Evaluation Error: ", e.message);
                    return e.message;
                }
            }, jsExpression);

            // Give a tiny buffer for WebGL/Canvas/Heavy JS layout to complete drawing
            await new Promise(resolve => setTimeout(resolve, 30));

            // Generate frame file name (zero padded)
            const fileName = `frame_${frame.toString().padStart(5, '0')}.png`;
            const outputPath = path.join(outputDir, fileName);

            // Snapshot viewport with alpha transparency enabled (omitBackground: true)
            await page.screenshot({
                path: outputPath,
                type: 'png',
                omitBackground: true
            });

            const percent = Math.round(((frame + 1) / totalFrames) * 100);
            console.log(`[PROGRESS] Frame ${frame + 1}/${totalFrames} (${percent}%) saved: ${fileName}`);
        }

        console.log(`[SUCCESS] Render finished! All ${totalFrames} frames exported successfully to: ${outputDir}`);

    } catch (err) {
        console.error("[ERROR] Rendering failed:", err);
        process.exit(1);
    } finally {
        await browser.close();
    }
}

main();
