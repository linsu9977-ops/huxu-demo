# 护序 · 静态演示版

> 纯前端静态站点。规则质控、知识库、护理诊断、护理计划、评价分析、自主质控、补正助手、计划执行均可离线使用。
> AI 功能需要本地 Node 代理（`start.bat` / `server.js`，端口 8765），静态托管下自动降级并提示"静态演示版不可用，本地运行可启用"。

## 内容

- `index.html`：单页应用入口
- `assets/css/`、`assets/js/`：样式与全部前端逻辑（零外部依赖、无 CDN、无外部字体）
- `kb/data/`：知识库与证据注解（随页面分发，供核对；运行时使用编译后的 `assets/js/kb-data.js`）
- 不包含：`server.js`、`.env`、`docs/`、`.dispatch/`、`.git/`、测试与日志

## 本地预览

任选一种（不需要安装项目依赖）：

```bash
# Python 3
python -m http.server 8080 --directory dist-demo

# 或 Node 任意静态服务器，例如
node -e "const h=require('http'),f=require('fs'),p=require('path');h.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const a=p.join(process.cwd(),u);f.readFile(a,(e,d)=>{if(e){r.writeHead(404);r.end('not found');}else{r.writeHead(200);r.end(d);}});}).listen(8080,()=>console.log('http://localhost:8080'))"
```

打开 <http://localhost:8080>。首次访问默认选中演示病例「吴某（DEMO-WU）」；顶部会显示静态演示横幅，AI 入口置灰。

## 部署到 GitHub Pages

1. 在 GitHub 新建仓库（或使用现有仓库）。
2. 把 `dist-demo/` 内的**全部内容**（不是 dist-demo 文件夹本身）提交到仓库根目录，或提交到 `gh-pages` 分支。
   ```bash
   cd dist-demo
   git init
   git add .
   git commit -m "static demo"
   git branch -M gh-pages
   git remote add origin https://github.com/<用户名>/<仓库名>.git
   git push -u origin gh-pages
   ```
3. 仓库 Settings → Pages → Build and deployment：
   - Source 选 **Deploy from a branch**
   - Branch 选 `gh-pages` / `(root)`，保存。
4. 等待 1–2 分钟，访问 `https://<用户名>.github.io/<仓库名>/`。

> 若部署在子路径（如 `/repo-name/`），本项目使用相对路径（`assets/...`），无需修改配置。
> 不需要 Jekyll 构建；如遇下划线开头的文件被忽略，可在发布目录添加空文件 `.nojekyll`（本项目当前不需要）。

## 部署到 Netlify Drop

1. 打开 <https://app.netlify.com/drop>。
2. 直接把 `dist-demo` **文件夹**拖入页面。
3. 等待上传完成，得到 `https://xxxx.netlify.app` 地址。
4. 之后可在 Netlify 站点设置中绑定自定义域名或重新部署。

也可用 Netlify CLI：`netlify deploy --dir dist-demo --prod`。

## 安全与边界

- `dist-demo/` **不包含** `.env`、API Key、服务端代码或日志；可安全公开。
- 页面只使用内置模拟病例，**不接收真实患者数据**。
- 不输出诊断、鉴别诊断、药物剂量调整建议；所有提示仅供参考，需护士核对。
- AI 不可用时不会用模板文字冒充 AI 结论：静态模式只运行规则层，并在界面明确标注。

## 重新构建

在项目根目录执行：

```bash
node scripts/build-static-demo.js
```

脚本会清空并重建 `dist-demo/`，检查体积不超过 5 MB，并拒绝任何 `.env` / 服务端文件混入。
