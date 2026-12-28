# 元素周期表查询 / Periodic lookup

在试剂仓库选择「周期表」。可直接输入化学式，或点击元素后设置所选片段的下标。选中片段后，箭头可交换相邻片段，新增元素放在所选片段之后。对右括号设置下标可修改整个基团的倍数。对中点设置数字可输入水合物的结晶水系数。缩小面板可保留匹配结果。领取仍须符合当前任务权限。

Tap Elements in the stock panel. Type a formula or tap symbols, then set a multiplier on an element, closing bracket or hydrate separator. Tap any token and use the arrows to reorder. Compact view keeps the result available. Stock limits and tool requirements still apply.

## 规则 / Rules

- 元素符号区分大小写。普通数字与 Unicode 下标均可用。支持圆括号、方括号和中点。例如 Ca(OH)₂、K₄[Fe(CN)₆] 和 CuSO₄·5H₂O。也接受 CuSO4.5H2O 这类以水结尾的输入。单个系数为 1 到 9999，括号最多嵌套 12 层，总长最多 160 字符。未支持电荷、同位素、反应式或前置配平系数。
- Matching compares exact atom counts. It does not infer bonding, reaction products, physical existence or uniqueness. An empirical ratio alone cannot identify a molecule. A composition shared by several recorded identities requires an explicit choice. For example, C₂H₆O yields ethanol and dimethyl ether. Only the recorded ethanol stock can be dispensed.
- 语法错误、未收录的组成、已知但不支持模拟的物质、仅作反应产物的气体和任务中受限的试剂分别显示。查询不会生成物质。查询资料不计入模拟物质或反应条数。
- Reference identities supplement the stock database only for lookup. These include ammonia, nitrogen, silicon dioxide, hydrogen peroxide and named examples of isomerism. The reference list is illustrative and incomplete.

## 数据核对来源 / Data references

Element numbering and names follow the [IUPAC periodic table](https://iupac.org/what-we-do/periodic-table-of-elements/). Formula references can be checked against PubChem entries for [dimethyl ether](https://pubchem.ncbi.nlm.nih.gov/compound/8254), [methyl formate](https://pubchem.ncbi.nlm.nih.gov/compound/7865), [butyric acid](https://pubchem.ncbi.nlm.nih.gov/compound/264), [glucose](https://pubchem.ncbi.nlm.nih.gov/compound/5793) and [fructose](https://pubchem.ncbi.nlm.nih.gov/compound/5984). No external scripts, images or data requests are used at runtime.
