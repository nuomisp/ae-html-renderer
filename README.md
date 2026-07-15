# LiveCraft HTML-to-Video AE Extension

**LiveCraft HTML-to-Video** 是一个专门针对 Adobe After Effects (AE) 开发的本地 CEP 扩展面板插件。它能够将本地 HTML 网页（包含 CSS 动画、JavaScript、Lottie 甚至 Canvas/WebGL 等）逐帧高清渲染，并自动作为透明通道素材（Alpha）导入至您的 AE 合成时间轴中。

对于经常需要制作动态数据图表、网页特效、科幻 HUD 仪表盘或网页动效的前期/后期制作人员，该工具能够无缝连接 Web 前端与视频编辑世界。

## ✨ 主要特性

- 📱 **完美的透明通道 (Alpha Channel)**：基于无头浏览器逐帧截取 `.png` 序列，完美支持网页透明背景，导入 AE 即可直接与其他图层混合叠加。
- ⏱️ **精准寻帧控制**：摆脱录屏的掉帧和不确定性。支持通过您自定义的 JavaScript 寻帧表达式（如 `window.seekToFrame({frame})`），让浏览器配合插件精准“卡点”渲染，画质丝滑不丢帧。
- ⚙️ **完全本地运行**：直接对接您电脑自带的 Microsoft Edge 浏览器，渲染和转码逻辑 100% 本地执行，无需安装庞大的独立浏览器，安全高效。
- ⚡ **一键极速安装**：内置自动化配置脚本，双击即可完成注册表提权与插件部署。

## 🛠️ 安装方法

1. 下载或克隆本项目。
2. 双击运行项目目录下的 **`install.bat`** 脚本。
3. 脚本会自动启用系统 CEP 调试模式并把插件部署到您的 Adobe Extensions 目录。
4. 重启您的 After Effects 软件。
5. 在上方菜单栏依次点击：**窗口 (Window)** -> **扩展 (Extensions)** -> **LiveCraft HTML Renderer** 即可打开面板。

## ⚙️ 网页动画编写规范

为了让插件在截图时能够“命令”您的网页跳转到指定的时刻，您的 HTML 页面中需要暴露一个用于更新动画状态的 JS 函数。

**Canvas 示例：**
```html
<script>
    // 暴露全局函数供插件调用
    window.seekToFrame = function(frameIndex) {
        // 1. 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 2. 根据 frameIndex 渲染当前画面的图形
        drawMyAnimation(frameIndex);
    };
</script>
```
在插件面板的 **“帧控制 JS 表达式”** 输入框中，填写 `window.seekToFrame({frame})` 即可。插件在运行时会自动将 `{frame}` 替换为当前的数字并让网页渲染，随后进行截图。

## 🚀 启动开发

如果您需要修改本插件：
1. 本插件依赖 Node.js，请确保本地已安装 [Node.js](https://nodejs.org/)。
2. 在项目根目录运行 `npm install` 安装 `puppeteer-core`。
3. 打开 AE 进行调试。
