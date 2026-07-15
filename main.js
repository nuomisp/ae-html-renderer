// Node.js integrations (available inside CEP since Node.js is enabled)
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const csInterface = new CSInterface();
let currentRenderProcess = null;

// UI Elements
const htmlPathInput = document.getElementById('html-path');
const outputPathInput = document.getElementById('output-path');
const browseHtmlBtn = document.getElementById('browse-html-btn');
const browseOutputBtn = document.getElementById('browse-output-btn');
const startBtn = document.getElementById('start-btn');
const cancelBtn = document.getElementById('cancel-btn');

// Form inputs
const widthInput = document.getElementById('width-val');
const heightInput = document.getElementById('height-val');
const fpsInput = document.getElementById('fps-val');
const framesInput = document.getElementById('frames-val');
const jsTemplateInput = document.getElementById('js-template-val');

// Hidden Pickers
const htmlFileInput = document.getElementById('html-file-input');
const folderFileInput = document.getElementById('folder-file-input');

// Loading Overlay
const overlay = document.getElementById('loading-overlay');
const loaderTitle = document.getElementById('loader-title');
const loaderStatus = document.getElementById('loader-status');
const progressBarFill = document.getElementById('progress-bar-fill');

// Drag and drop HTML file support
document.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
});

document.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        if (file.name.endsWith('.html') || file.name.endsWith('.htm')) {
            htmlPathInput.value = file.path;
            
            // Auto generate an output folder if empty
            if (!outputPathInput.value) {
                const folderDir = path.dirname(file.path);
                const baseName = path.basename(file.path, path.extname(file.path));
                outputPathInput.value = path.join(folderDir, baseName + '_frames');
            }
        }
    }
});

// Browsing HTML files
browseHtmlBtn.addEventListener('click', () => {
    htmlFileInput.click();
});

htmlFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        const file = e.target.files[0];
        htmlPathInput.value = file.path;
        
        // Auto generate output folder path in same folder
        if (!outputPathInput.value) {
            const folderDir = path.dirname(file.path);
            const baseName = path.basename(file.path, path.extname(file.path));
            outputPathInput.value = path.join(folderDir, baseName + '_frames');
        }
    }
});

// Browsing Output folder
browseOutputBtn.addEventListener('click', () => {
    folderFileInput.click();
});

folderFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        const folder = e.target.files[0];
        outputPathInput.value = folder.path;
    }
});

// Start Rendering Action
startBtn.addEventListener('click', () => {
    const htmlPath = htmlPathInput.value.trim();
    let outputPath = outputPathInput.value.trim();
    const width = widthInput.value.trim();
    const height = heightInput.value.trim();
    const fps = fpsInput.value.trim();
    const totalFrames = framesInput.value.trim();
    const jsTemplate = jsTemplateInput.value.trim();

    if (!htmlPath) {
        alert("请选择 HTML 网页文件！");
        return;
    }

    if (!outputPath) {
        // Fallback: create in same dir as html file
        const folderDir = path.dirname(htmlPath);
        const baseName = path.basename(htmlPath, path.extname(htmlPath));
        outputPath = path.join(folderDir, baseName + '_frames');
        outputPathInput.value = outputPath;
    }

    // Reset loader UI and show overlay
    progressBarFill.style.width = '0%';
    loaderTitle.textContent = "正在启动 Chromium 浏览器...";
    loaderStatus.textContent = `帧 0/${totalFrames} (0%)`;
    overlay.classList.add('active');

    // Run renderer.js subprocess
    const rendererScriptPath = path.join(__dirname, 'renderer.js');
    
    // We launch 'node' directly. CEP has access to system PATH Node.js.
    currentRenderProcess = spawn('node', [
        rendererScriptPath,
        '--html', htmlPath,
        '--width', width,
        '--height', height,
        '--fps', fps,
        '--total-frames', totalFrames,
        '--js-template', jsTemplate,
        '--output-dir', outputPath
    ]);

    currentRenderProcess.stdout.on('data', (data) => {
        const output = data.toString();
        console.log("Renderer stdout: " + output);

        // Regex to match progress logs: [PROGRESS] Frame 1/150 (1%) saved...
        const match = output.match(/\[PROGRESS\] Frame (\d+)\/(\d+) \((\d+)%\)/);
        if (match) {
            const currentFrame = match[1];
            const total = match[2];
            const percent = match[3];

            loaderTitle.textContent = "正在截取 HTML 动画序列帧...";
            loaderStatus.textContent = `帧 ${currentFrame}/${total} (${percent}%)`;
            progressBarFill.style.width = `${percent}%`;
        }
    });

    currentRenderProcess.stderr.on('data', (data) => {
        console.error("Renderer stderr: " + data.toString());
    });

    currentRenderProcess.on('close', (code) => {
        overlay.classList.remove('active');
        const processRef = currentRenderProcess;
        currentRenderProcess = null;

        if (code === 0) {
            // Render succeeded! Trigger ExtendScript import
            loaderTitle.textContent = "正在导入 AE 时间轴...";
            
            // Double escape Windows paths
            const escapedPath = outputPath.replace(/\\/g, '/');
            const footageName = path.basename(htmlPath, path.extname(htmlPath));
            
            const jsxScript = `importHTMLFootage("${escapedPath}", ${fps}, "${footageName}", ${width}, ${height})`;
            
            csInterface.evalScript(jsxScript, (result) => {
                console.log("ExtendScript output: " + result);
                if (result.indexOf("ERROR") !== -1) {
                    alert("导入 AE 失败，请检查 ExtendScript 错误信息: " + result);
                } else {
                    alert("🎉 渲染并导入成功！素材已添加到当前合成时间轴中。");
                }
            });
        } else {
            // Process failed or was killed
            if (processRef && !processRef.killed) {
                alert("渲染失败！请检查 Node.js 环境或控制台日志。");
            }
        }
    });
});

// Cancel Rendering Action
cancelBtn.addEventListener('click', () => {
    if (currentRenderProcess) {
        currentRenderProcess.kill();
        currentRenderProcess = null;
        overlay.classList.remove('active');
        alert("已取消渲染。");
    }
});
