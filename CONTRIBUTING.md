# 贡献与测试 · Contributing

请保留 MIT 正文和第三方声明。提交前说明新增内容的权属、测试范围和未通过项。请勿附教师答案、学生记录、真实房间代码、密钥、设备路径或未经许可资料。参阅[行为准则](CODE_OF_CONDUCT.md)及[安全说明](SECURITY.md)。

Use Node 24, Python 3.10+ and a clean source tree. The first command builds locally, runs public tests, independently checks formulae and validates the source. The second creates the allowlisted snapshot under release/.

~~~sh
npm run check
npm run package
~~~

For browser testing only, use a separate development environment. The lockfile and upstream notices describe the test tools. Review [known advisories](SECURITY.md) first.

~~~sh
npm ci --ignore-scripts --no-audit
python3 scripts/audit-tools.py
./node_modules/.bin/playwright install chromium webkit
npm run test:browser
TEST_WEBKIT=1 node tests/ui.browser.cjs
node scripts/tablet.cjs
~~~

软件变更后执行 node build.mjs --refresh 并核对 sw.js。独立核实新文件的授权后，才可将路径加入 PUBLIC_FILES.txt。先检查全部改动，再重新生成 SHA256SUMS。请勿从带有旧私有历史的分支直接推送。严禁将排除的数据、答案或含答案的测试重新写入公开快照。

Review source and changes before refreshing the checksums. The allowlist excludes generated outputs and local files. Keep private history separate. Browser tests cover only the public subset. CI also checks the test-tool inventory and advisories. Use the supplied Issue and PR templates. Never post sensitive details in a public issue.
