# 本机运行 · Local setup

1. 将 ZIP 解压到新目录，保留 .github 等隐藏文件。使用 Node.js 24。运行与构建无需安装 npm 软件包。
2. 在 package.json 所在目录运行 node server.mjs，访问 http://127.0.0.1:3000/ 。按 Ctrl+C 停止。请使用独立的浏览器配置或与私有版不同的端口，以隔离离线缓存。已有的私有版存档不会自动导入。
3. 使用 npm run build 生成 dist/Chemistry-Atlas.html 和 dist/database.json。允许本地脚本时可直接使用前者。避免双击依赖模块的 index.html。受管设备可能禁止 file URL，请使用本机服务。
4. 进入模式菜单查看教程、独立练习、课堂工具包与模板编辑器。独立练习从教程结束页进入。滴定记录从空白表开始，先添加读数再选择有效行。导出的报告和模板可能包含自行输入的数据。请在分享之前检查。

Extract into a fresh directory and keep hidden files. Use Node 24. Run node server.mjs at the repository root, then open http://127.0.0.1:3000/ and select EN. Stop with Ctrl+C. A separate browser profile or port isolates service worker caches. Existing private sessions are not imported.

Use npm run build to generate the standalone dist/Chemistry-Atlas.html and catalogue dist/database.json. Use the server when local files are blocked. The module entry index.html needs a server. Access practice at the end of the tutorial. Add readings to the blank classroom ledger before selecting rows. Review reports and templates for user input before sharing.
