# Third-party notices · 第三方许可清单

本快照按照项目所有者的指示，将原创软件按 [MIT](LICENSE) 分发。第三方授权、版权和署名独立保留，详见 [THIRD_PARTY](THIRD_PARTY)。应用与构建不需要第三方 npm 包。保留原测试工具清单与声明，未再分发工具实现或其内嵌代码。

The project uses original programmatic drawings and system font references. Neither third-party images nor font files are included. The [periodic lookup](docs/periodic.md) cites IUPAC and PubChem for nomenclature and examples. Other scientific context includes [CIAAW](https://ciaaw.org/abridged-atomic-weights.htm), [NIST](https://physics.nist.gov/cgi-bin/cuu/Value?f) and [OpenStax Chemistry 2e](https://openstax.org/books/chemistry-2e/pages/4-3-reaction-stoichiometry). No contents of those publications are licensed by this project. No Cambridge examination paper, textbook, syllabus PDF or official logo is included. No endorsement is claimed.

The [shared Apache 2.0 text](notices/Playwright-LICENSE) and common Playwright NOTICE are preserved for the two listed test packages. This inventory makes no claim of full legal clearance for material outside the snapshot.

## Development and CI only / 仅开发与持续集成

| Component | Version or pin | Licence and evidence |
|---|---|---|
| [Playwright](https://www.npmjs.com/package/playwright/v/1.67.0-alpha-2026-12-28) | 1.67.0-alpha-2026-12-28 | Apache-2.0, Microsoft. LICENSE and NOTICE in installed package. |
| [playwright-core](https://www.npmjs.com/package/playwright-core/v/1.67.0-alpha-2026-12-28) | 1.67.0-alpha-2026-12-28 | Apache-2.0. Both NOTICE files credit Puppeteer under Apache-2.0. |
| [actions/checkout](https://github.com/actions/checkout/blob/d23441a48e516b6c34aea4fa41551a30e30af803/LICENSE) | d23441a48e516b6c34aea4fa41551a30e30af803 | MIT. Workflow reference only. |
| [actions/setup-node](https://github.com/actions/setup-node/blob/249970729cb0ef3589644e2896645e5dc5ba9c38/LICENSE) | 249970729cb0ef3589644e2896645e5dc5ba9c38 | MIT. Workflow reference only. |
| WebP codec in the test tool | playwright-core/lib/webp_codec.LICENSE | libwebp BSD-3-Clause plus patent notice, Emscripten MIT or NCSA, musl MIT. Tooling only. |

The source package contains a lockfile and inventory, no installed dependencies. The runtime package has no install dependencies. Apache-2.0 test tooling runs separately. It does not become MIT code. If redistributing the tools, retain applicable licences, notices, attributions and modification notices including the upstream sidecar files.

在源码包的 docs/test-components.csv 中逐项列出 Playwright 两个包的五份 JS 许可旁文件中标记的 165 个不同 npm 包版本。按 npm 注册表声明汇总为 MIT 144、ISC 12、BSD-3-Clause 4、BlueOak-1.0.0 2、BSD-2-Clause 1、Apache-2.0 1、CC-BY-4.0 1。最后一项为 caniuse-lite 的兼容性资料。上述代码和资料均未复制进应用或截图。若改为随包分发工具，须保留对应的著作权、许可、数据署名及其他声明，不得仅附项目 MIT 文本。

After npm ci, inspect LICENSE, NOTICE, ThirdPartyNotices.txt and lib/**/*.LICENSE under both packages. Run python3 scripts/audit-tools.py to compare the version inventory with the installed notice headings. The separate online check uses npm's public advisory service. Neither check proves every upstream file was attributed correctly.
