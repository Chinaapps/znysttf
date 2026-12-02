# znysttf · 原神元素图标字体

把 **火 冰 水 风 岩 雷 草** 七个汉字直接变成原神元素图标的字体，以及围绕它做的一个展示站。

在线地址：https://chinaapps.github.io/znysttf/

## 这是什么

在完整中文字体 `zh-cn.ttf`（Default_SC Heavy，33554 个字形）里，把 7 个元素 SVG 做成字形合并进去，组成一套新字体。打「火」出来的是火元素图标，其余汉字照旧正常显示。

每套元素都提供 **两套等价码位**：

| 元素 | 字符 | 原码位 | 兼容 PUA | 官方色 |
|---|---|---|---|---|
| 风 Anemo | 风 | U+98CE | U+E000 | #74C2A8 |
| 岩 Geo | 岩 | U+5CA9 | U+E001 | #FAB632 |
| 雷 Electro | 雷 | U+96F7 | U+E002 | #AF8EC1 |
| 草 Dendro | 草 | U+8349 | U+E003 | #A5C83B |
| 水 Hydro | 水 | U+6C34 | U+E004 | #4CC2F1 |
| 火 Pyro | 火 | U+706B | U+E005 | #EF7938 |
| 冰 Cryo | 冰 | U+51B0 | U+E006 | #9FD6E3 |

- 直接用「火」当图标 → 改文字颜色图标跟着变色，适合标题、卡面、徽章。
- 想保留正文汉字 → 用 PUA 私用区 `U+E000–U+E006`。

## 站点内容

一个零依赖的静态页，把字体包里的说明、演示、预览图整合到一起：

0. **首屏** — 玻璃面板里的七元素环形轨道，核心字形自动轮播
1. **字形总览** — 七元素卡片，点击复制字符
2. **排版试用台** — 可编辑文字、字号、元素色、PUA 切换、辉光，实时预览
3. **码位与参数** — 码位对照表 + 字体度量说明
4. **三行接入** — 网页 / 桌面 / 移动端 / JS 批量转 PUA，代码可一键复制
5. **文件清单** — TTF、WOFF2、预览图、原说明文档直链下载

## 目录结构

```
znysttf/
├── index.html              页面结构
├── style.css               样式（暗色 + 元素色 + 玻璃质感）
├── script.js               交互（字形卡、试用台、Tabs、复制）
├── liquid-glass.js         液态玻璃折射模块（Canvas 位移贴图 → SVG filter）
├── README.md
└── assets/
    ├── fonts/
    │   ├── 元素图标字体.ttf              完整版 11 MB
    │   └── 元素图标字体-网页版.woff2      精简版 18 KB
    ├── img/preview.png      七元素字形总览
    └── 原字体说明.md         原字体包说明（码位、参数、构建脚本）
```

## 界面：苹果液态玻璃

界面参考 [xiaojiaenen/liquid-glass](https://github.com/xiaojiaenen/liquid-glass)（MIT）重做：

- `liquid-glass.js` 把该库的核心算法移植为原生 JS，不引入 React —— 按斯涅尔折射算出圆角矩形位移图，铺成 RGBA 位移贴图 + 镜面高光贴图，注入隐藏 `<svg><filter>`，再给元素挂 `backdrop-filter: url(#id)`；`pill / control / card / panel` 四档预设沿用其 φ=1.618 比例。
- 出于合成性能考虑，只对导航胶囊、首屏面板等 7 个大块做真实折射，其余元素走 `blur + saturate + 顶部高光` 的毛玻璃降级，视觉一致但不吃 GPU。
- 配色改为 iOS 系统色（#0a84ff / #bf5af2 / #ff9f0a / #40c8e0 …）+ 弹簧曲线，背景是 5 团缓慢漂移的彩色光斑和一层颗粒噪点。

## 本地预览

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

> 注意：中文字体文件名带中文，URL 中会被自动百分号编码，浏览器与 GitHub Pages 均可正常访问；如需嵌入其他站点，建议把字体文件重命名为 `yuansu-icons.woff2`。

## 网页接入

```html
<style>
@font-face {
  font-family: "YuansuElementIcons";
  src: url("assets/fonts/元素图标字体-网页版.woff2") format("woff2");
  font-display: swap;
}
.icon { font-family: "YuansuElementIcons", sans-serif; color: #EF7938; }
</style>
<span class="icon">火</span>
```

## 字体参数

- unitsPerEm 1000，与基础字体一致；图标字宽 1000（全角），可直接排在中文行里不掉队。
- 图形主体高 780 单位，底边距基线 30，视觉高度与汉字对齐；最宽 880，超宽自动等比缩小。
- SVG 三次贝塞尔已用 cu2qu 转成二次曲线（误差 ≤ 0.4 单位），标准 glyf 轮廓。
- 保留基础字体的 GSUB/GPOS/GDEF，改名后家族名为「元素图标字体 / Yuansu Element Icons」，不与系统 Default_SC 冲突。

## 部署

仓库根目录即站点根目录，GitHub Pages 直接以 `main` 分支根路径发布。

## 版权

- 元素图形参考 [Sacr3d/genshin-icons](https://github.com/Sacr3d/genshin-icons)（MIT），此处仅作二创参考。
- 原神及相关素材版权归米哈游所有，本项目为非官方二创，仅用于学习与个人创作。
- 基础字体 `zh-cn.ttf` 仅新增 7 个字形与 cmap 指向，未改动原有字形轮廓。
