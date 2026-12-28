# 已知限制 · Known limitations · 1.0.0-rc.4

## 此快照的范围 / Public scope

- 私有教学、考试与解谜数据共同包含题文、路线和评分参考。整组隔离后，内置 174 项题卡、关联排行榜和房间不能使用。自编模板功能仍可运行。没有公开联机服务。
- 未知浓度两套隐藏参数、预填测次、相关导入及教师评分版已隔离。课堂计算、空白记录表和自行填写题设仍可使用。模板可以包含用户自填答案，导出前请自行复核。
- KNO₃、NaCl、CuSO₄、KCl 的温度插值表尚未逐项确认出处与再分发依据。快照不含这些表，不提供相应的结晶与饱和判断。四种盐的试剂瓶只允许原有默认浓度，液相按理想溶液记账。容器提示未应用溶解度表。高浓度和降温结果不可视为实测溶解度。
- 内置规则使用理想化学计量，反应进度取限制物的 n/ν。多种规则按顺序匹配。沉淀为简化近似，未统一求解活度、溶度积、络合、副反应或真实动力学。pH 使用 25 °C 教学常数，部分体系无读数。未匹配规则不能推出真实物质不反应。原子与形式电荷核对不能证明现实反应可行。
- 公开副本不读取私有版存档。浏览器存储受来源、配额与清理策略影响。单文件与本机服务的存储可能不同。真实设备、打印机、长期运行、学习效果均未在本次快照验收。托管 CI 结果以对应提交的运行记录为准。先前受管 Chromium 曾阻止 file URL。未验证实体 iPad Safari。
- 为修复两项内嵌依赖公告，浏览器测试暂用锁定的 Playwright 预发布版。见 [安全说明](../SECURITY.md)。兼容性、模型与权属复核并非外部认证。未声称完成正式版验收。

## English

The private catalogue, its grading data, built-in rooms and rankings, confidential titration presets, sample rows, challenge import and marking export are omitted. Use custom templates, manual readings and student sheets. Protect answers you add to a local template.

Four salt tables lack confirmed redistribution provenance. These stocks use their default bottle concentrations only. Saturation and table-dependent crystallization are unavailable. Treat the aqueous calculation as ideal. The engine uses limiting stoichiometry and ordered rule matching, illustrative precipitation and 25 °C pH assumptions. Unsupported mixtures and physical hazards cannot be predicted. Measurements and animations are educational approximations.

The browser stores work locally. Clearing data or changing origin can make it inaccessible. Physical tablets, Safari, other operating systems, printers, and long-term use were not verified for this snapshot. Check hosted CI results for the specific commit. Some managed browsers block local file navigation. Browser tests temporarily use a pinned Playwright prerelease to address two bundled dependency advisories. There is no claim of independent legal, scientific or production approval.
