# Chemistry Atlas · 1.0.0-rc.4 · Public-Source.zip

**未发布的公开源码候选快照**。本包用于建立独立仓库，保留 RC.4 版本。原私有仓库和私有版交付物均未改写。未添加远端、发布标签、推送代码或部署服务。

## 文件与许可

| 文件范围 | 纳入依据与边界 |
|---|---|
| LICENSE、src/、server.mjs、index.html、sw.js、build.mjs | 所有者指定原创代码采用标准 MIT。保留原贡献者版权行。项目开发记录和源文件对应原生 JS、CSS、HTML、Node 服务和代码生成的矢量图。没有单独引入外部图像资产。 |
| 化学与器材数据 | 保留由项目代码实现的教学规则、常用化学事实、仪器元数据、展示给学习者的操作与题设数值。包括 118 个元素、124 个物质记录、382 条计量规则及 50 种器材。外部教材和数据库的原文、图片及排版未纳入。 |
| README.md、README.en.md、RUN.md、docs/、治理文件 | 公开范围说明、原项目通用文档、周期表说明及测试工具清单。外部文献仅作参考链接。 |
| tests/、scripts/、.github/ | 可公开的项目测试、打包检查、CI、Issue 与 PR 模板。考试接口以临时合成数据测试。包含教学引导的模拟输入、通用计算断言和程序化校验逻辑，不含私有题卡参考解。 |
| THIRD_PARTY、THIRD_PARTY_NOTICES.md、notices/、package-lock.json | 保留独立权利声明和开发工具版本。未打包第三方运行库、测试工具或浏览器。详见 [第三方说明](THIRD_PARTY_NOTICES.md)。 |

[PUBLIC_FILES.txt](PUBLIC_FILES.txt) 列出每个 ZIP 成员。[SHA256SUMS](SHA256SUMS) 记录除校验文件本身外每个成员的 SHA-256。ZIP 不含自身、构建输出、旧版本或 .git。只使用解压根目录中的文件作为新仓库内容，须保留隐藏的 GitHub 配置。

## 隔离及历史检查

- 开发仓库 31 个提交和旧独立快照 1 个提交的当前文件树相同。检查本地引用、对象、身份信息和文件路径，另检查开发库两个不可达文件对象。旧历史可检出试题参考、未核实溶解度表、截图和 8 个含临时路径的旧文件对象。不得直接迁移这些历史。采用白名单从当前源码生成无历史的新副本。
- 整组排除私有题库、评分参考、教师资料、逐题审计、手算答案、隐藏浓度、预填记录、旧报告、依赖这些私有数据的测试用例及旧截图。公开构建不导出题卡。保留通用计量、模板编辑、评分与课堂计算代码。界面没有教师答案导出。
- 排除缺少逐项来源和再分发依据的四种盐插值表。关联结晶、库存浓度和教学入口变化详见 [已知限制](docs/LIMITS.md)。没有用估算表替代原始数据。
- 白名单不接受历史资料、地图、照片、外部图像文件、学生提交物、用户存档、日志、密钥、身份凭据、环境配置、构建缓存或嵌套压缩包。未发现需要随应用分发的授权史料或地图。敏感信息检查依赖规则匹配和人工复核，不能证明绝对无泄漏。
- 开发工具安全公告沿用 RC.4 的已知记录，见 [SECURITY.md](SECURITY.md)。未将先前完整私有版的回归成绩当成本次公开快照成绩。未做外部法律审查、同行化学审阅、托管 CI 或实体设备验收。

## Reproduction and limits

Extract into a new directory. Use Node 24 and Python 3.10+. Run npm run check, then npm run package. The packaging command reads the approved file list and checks each hash. It refuses unreviewed changes. To start the local lab use node server.mjs. See [setup](RUN.md).

This archive is an unpublished source projection of RC.4. It contains no original Git history. Do not merge a private branch or copy old release files into the public tree. The project MIT licence covers original software. Third-party terms, reference works and trademarks remain independent. Reassess any new material before adding it. No legal certification, production approval, live rankings or public hosting is claimed.
