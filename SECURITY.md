# 安全与隐私 · Security policy

当前维护目标为 1.0.0-rc.4 候选线。旧构建尚无长期支持承诺。The current RC is the review target. No guaranteed support period or response time is offered.

## Private reporting / 私下报告

请勿在公开 Issue、截图或日志披露漏洞、真实存档、邀请码、访问令牌或学生信息。仓库所有者应在公开前启用 GitHub 私密漏洞报告并验证接收渠道。启用后使用 Security → Report a vulnerability。若未启用，请通过已确认的项目所有者私密渠道联系，或只请求建立私密联络方式，不公开细节。本离线包未配置对外联络地址。

Use GitHub private vulnerability reporting when enabled. Otherwise contact the owner privately through a verified channel. If none exists, request a private contact without posting technical details. Include the version, affected feature, browser, minimal synthetic reproducer, impact and any proposed fix. The owner should acknowledge privately, reproduce in isolation, assess supported builds, prepare a tested fix and coordinate disclosure.

## Trust boundaries / 使用边界

- 浏览器本地存储没有加密。共用设备请使用独立配置。校验值帮助发现意外损坏，不提供身份认证。导出 JSON 可能含完整历史，分享前须检查。
- Import only trusted templates. Files have size and field checks but no assurance of instructional validity. Do not distribute personal records or assume client-side scoring is tamper-proof. A locally authored template may contain private answers.
- The room server is for controlled private use. Its default listener is loopback. Room codes and seat tokens grant access. Keep them private. Participants can see results and, after finishing, action logs. Room storage is ephemeral. No accounts, built-in TLS or per-school access control are provided. There is no built-in exam bank or active ranking service in this snapshot.
- 使用独立来源，避免同源第三方脚本。不要将演示服务直接暴露到公网。发生邀请码泄露时停止使用该房间。重启会清空全部房间，需先告知参与者。
- Verify release hashes against a trusted copy. Checksums detect changes but do not authenticate the publisher. The RC has no signed provenance or third-party security certification.

## RC.4 · Development advisories / 测试工具公告

Playwright 1.66.0 和 1.66.1 的内嵌组件包括 [hono 4.13.16, low](https://github.com/advisories/GHSA-fchq-xxfc-3c5m) 和 [semver 6.3.1, moderate](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)。两者已打包进测试工具，仅修改 npm overrides 无法替换。现将测试工具锁定为 1.67.0-alpha-2026-12-28，内嵌版本分别为 4.13.27 和 6.3.2。应用和离线包均不包含这些依赖。

Playwright is pinned to a prerelease for browser tests only. Its bundled hono and semver versions are outside the affected ranges of the two advisories above. Prefer a stable release once it includes both fixes. Review the lockfile and notices, run `npm audit --audit-level=low` and `python3 scripts/audit-tools.py --online`, then repeat the browser suites before switching.

The development advisory job remains a release gate. It is separate from the functional checks. No upstream advisory was silenced. This is a local engineering review, without external security certification.
