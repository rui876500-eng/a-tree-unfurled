# A Tree Unfurled

**点开一棵圣诞树，送你一整片星河。**

在极光下转动树冠，让枝叶和挂饰散成银河。按住一条旋臂，星尘就会在指尖聚成光球。松开手，看它们慢慢流回去。

![极光下的粒子圣诞树与冰湖倒影](docs/cover.png)

[English](#english) · [操作指南](#操作指南) · [更新日志](#更新日志) · [源码与构建](#源码与构建)

## 开始体验

从仓库的 **Code → Download ZIP** 下载并解压，双击根目录的 [index.html](index.html)，用支持 WebGL 2 的浏览器打开。网页内嵌了音乐、图像和代码，可以离线运行。手机横竖屏均可用；进入页面会默认尝试播放背景音乐，若浏览器限制有声自动播放，首次轻触或拖动画面即自动开启，也可随时点左下角开关静音。

| 金色星尘 | 冰蓝水晶 | 极光丝带 |
| :---: | :---: | :---: |
| ![红金挂饰与灯串](docs/gold.png) | ![冰蓝枝条与雪花](docs/ice.png) | ![青绿飘带与星芒](docs/aurora.png) |

## 操作指南

第一次体验，试试选第三棵树，点右下角的螺旋图标，再用手指沿着星流画一圈。

| 想做什么 | 鼠标或触屏操作 |
| --- | --- |
| 旋转、变换树形 | 拖动树冠。点前三个图标切换树形，变形途中也能改选。 |
| 展开银河 | 点螺旋图标。每棵树对应一种银河，点任意树形图标即可重新聚成树。 |
| 收集星光 | 按住并慢拖，镜头靠近，光球会带走沿途的粒子。 |
| 改变星流 | 顺着旋臂画圈加速，反向画圈减速。连续快划可以搅散旋臂，松手后星尘逐渐回填。 |
| 拍照与听音乐 | 右下角箭头隐藏控件，轻触画面唤回。左下角开关控制背景音乐和切换音效。 |

键盘可用 **1 / 2 / 3** 选树，**4** 展开银河，**← / →** 转动树形，**H** 隐藏或显示控件，**Esc** 恢复控件。

![极光树展开后的青紫色粒子银河](docs/galaxy.png)

## 更新日志

### 2026-12-22 · 柔光过渡、跟手转向与默认音乐

- **树 ↔ 星河柔光过渡**：重做树形与银河的往返过渡，去除旧版向心猛缩过曝、中央强闪光与回拢硬亮柱。展开（约 2.95 秒）改为轻柔微聚气后宽幅旋开，并配一圈向外扩散的低亮淡光环；回拢（约 2.80 秒）改为顺滑旋涡归位配向内收束的淡光环，一呼一吸首尾呼应，并加入粒子密度防过曝补偿与端点归零保护。**树与树之间的切换保持不变。**
- **树冠拖拽跟手转向**：修正树形模式下的横向拖动方向，手指或鼠标左右滑动时树冠正面严格跟随操作方向旋转（从右往左滑为俯视顺时针）。
- **进入默认播放音乐**：打开页面自动尝试开启背景音乐，兼容移动端浏览器与微信内置浏览器（支持 `WeixinJSBridgeReady` 及首次轻触/拖动无感解锁），并同步激活切换树形时的风铃音效；左下角按钮仍可随时静音或恢复。

## 源码与构建

只需在仓库根目录使用 Node.js 运行以下命令，无需安装依赖。

```sh
node build.cjs
```

构建会覆盖 `index.html`。修改时请编辑下面的源文件，重新构建后再提交生成的网页。部署到静态托管服务时，只需把 `index.html` 放在站点根目录。

| 文件 | 用途 |
| --- | --- |
| [forms.js](forms.js) | 生成枝叶、光丝树干、冰下根系、挂饰和银河旋臂的三维分布。 |
| [shaders.js](shaders.js) | 在 GPU 上更新粒子运动，绘制极光、星空、冰湖和倒影。 |
| [world.js](world.js) | 处理屏幕比例、手势和音频。切换时保留当前粒子状态，使下一次变形能接续上一帧。 |
| [index.tpl](index.tpl) · [assets](assets) | 网页模板、图标、山景、冰面纹理和配乐。 |

精细指针设备默认使用 156,000 个粒子，粗指针设备使用 78,000 个。星流采用实时近似模拟，帧率会随 GPU、屏幕分辨率和浏览器变化。上方竖屏截图来自浏览器触控模拟。

## English

**A Tree Unfurled** is an interactive winter scene built with WebGL 2. Three luminous Christmas trees stand on a frozen lake beneath the northern lights. Each tree opens into its own galaxy, and every galaxy can gather back into any of the three trees.

Open the bundled `index.html` in a WebGL 2 browser. No server or network connection is required. Drag to turn the tree in the same direction as your swipe, then select the spiral icon. Hold to gather stardust, trace circles to change the current, or swipe through a spiral arm and watch it reform. Music attempts to start automatically on entry (or unlocks on your first tap/drag where browsers restrict autoplay), and the speaker button toggles music and chimes at any time. Hide the controls with **H** and bring them back with a tap.

**Recent Updates (2026-12-22):**
- **Soft-glow tree ↔ galaxy transitions**: Replaced the harsh inward collapse, central flash spike, and 4-column return pinch with a gentle bloom + outward faint halo (~2.95s) and a wide spiral gather + inward echo halo (~2.80s), paired with density-aware dimming to prevent additive whiteout. Tree-to-tree morphs remain unchanged.
- **Natural drag direction**: Fixed horizontal drag polarity in tree mode so the front ornaments follow your finger or pointer directly.
- **Default music playback**: Enabled automatic music start with seamless first-gesture fallback and chime activation.

To rebuild after editing the source, run `node build.cjs` from the repository root. No packages are required. For static hosting, deploy the generated `index.html` alone.
