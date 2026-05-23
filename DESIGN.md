# 俄罗斯方块 — 完整设计方案

## 技术栈

- **语言**: TypeScript
- **渲染**: Canvas API
- **样式**: CSS3
- **依赖**: 零框架零依赖，编译为单文件运行
- **字体**: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`

---

## 项目结构

```
tetris/
├── index.html              # 入口页面
├── style.css               # 全局样式 + 响应式布局
├── tsconfig.json
├── DESIGN.md               # 本设计文档
├── img/                    # 图标素材
│   ├── 左箭头3.png
│   ├── 右箭头3.png
│   ├── 下箭头3.png
│   ├── 硬降.png
│   ├── H.png
│   ├── 向左旋转.png
│   ├── 向右旋转.png
│   ├── 声音.png
│   ├── 静音.png
│   ├── 暂停.png
│   ├── 设置.png
│   └── 重做.png
│   ├── 俄罗斯方块T.png     # 网站 favicon
└── src/
    ├── main.ts             # 游戏初始化 + 主循环
    ├── core/
    │   ├── constants.ts    # 网格尺寸、颜色、调表、DAS/ARR 延迟
    │   ├── types.ts        # 所有类型定义
    │   ├── Board.ts        # 10×20 网格、碰撞检测、消行
    │   ├── Piece.ts        # 7 种方块 + SRS 旋转 + wall kick 数据
    │   ├── Randomizer.ts   # 7-bag 算法
    │   └── Game.ts         # 状态机、下落实体、锁定、消行、Hold、计分、等级
    ├── render/
    │   ├── Renderer.ts     # Canvas 渲染（主区、next、hold）
    │   └── Responsive.ts   # 自适应尺寸计算 + devicePixelRatio
    ├── input/
    │   ├── Keyboard.ts     # PC 键盘双模式映射 + 自实现 DAS/ARR
    │   ├── Touch.ts        # 移动端虚拟按键布局 + DAS/ARR
    │   └── Controls.ts     # 控制模式/主题/虚拟按键/自动暂停/静音 + 持久化
    ├── audio/
    │   └── Sound.ts        # Web Audio API 音效合成
    ├── ai/
    │   ├── patterns.ts        # T-spin 地基掩码定义（TSS/TSD/TST）
    │   ├── PatternMatcher.ts  # 棋盘模式匹配器
    │   └── Evaluator.ts       # 2 步前瞻推荐引擎（当前+Hold+下一块）
    └── ui/
        └── Menu.ts         # 首次选择界面 + 设置弹窗
```

---

## 核心模块设计

### 1. 7-bag 随机器 (`Randomizer.ts`)

- 初始化队列 `['I', 'O', 'T', 'S', 'Z', 'J', 'L']`
- 用 Fisher-Yates 洗牌算法随机排列
- 抽完 7 块后重新生成下一袋
- 保证每 7 块内每种方块恰好出现一次

### 2. Hold 机制 (`Game.ts`)

- 按 Hold 键时：
  - **首次**: 当前方块存入 Hold 槽，从 7-bag 取下一个
  - **已有**: 交换当前块与 Hold 槽中的块
- Hold 后 `canHold = false`，当前方块落地（锁定到网格）后重置 `canHold = true`
- Hold 槽中的方块在界面右上角预览

### 3. SRS 旋转 (`Piece.ts`)

- 7 种方块各有 4 个旋转状态（0 / R / 2 / L）
- 预置 SRS wall kick 偏移表（JLSTZ 和 I 方块各两套：CW 和 CCW）
- 旋转时依次尝试 kick 偏移，遇到合法位置即放置
- 全部偏移失败则放弃本次旋转

### 4. 碰撞检测 (`Board.ts`)

- 检测方块矩阵与网格边界/已锁定块的碰撞
- 左、右移、旋转、下落均在执行前碰撞检测
- 返回 `boolean`，合法则更新位置，非法则保持原样

### 5. 计分系统 (`Game.ts`)

Guideline 标准计分（乘等级系数）：

| 动作 | 基础分 |
|------|--------|
| 消 1 行 (Single) | 100 |
| 消 2 行 (Double) | 300 |
| 消 3 行 (Triple) | 500 |
| 消 4 行 (Tetris) | 800 |
| 软降 1 格 | 1 |
| 硬降落地 | 2 × 下落格数 |

- **等级**: 每消 10 行升 1 级
- **速度曲线**: 等级越高，下落间隔越短（帧数递减）

### 6. 游戏状态机 (`Game.ts`)

```
MENU → PLAYING ⇄ PAUSED → GAME_OVER → MENU
```

- **MENU**: 首次选择控制模式 / 设置
- **PLAYING**: 正常游戏循环
- **PAUSED**: 暂停
- **GAME_OVER**: 堆叠触顶

### 7. 硬降粒子特效 (`Game.ts` + `Renderer.ts`)

硬降落地时触发视觉反馈：每个方块格溅起 1–2 颗同色菱形星星，模拟尘埃飞散效果。

**粒子属性** (`types.ts` `Particle` 接口):

| 字段 | 说明 |
|------|------|
| `x, y` | 棋盘格中心坐标（visible 坐标系，0–19 行） |
| `vx, vy` | 速度（格/秒），vy 负值向上飞散 |
| `color` | 取自 `PIECE_COLORS`，与方块相同 |
| `life, maxLife` | 剩余/总生命周期（ms），决定透明度 |
| `size` | 菱形半径（px），2–4.5px 随机 |

**生成逻辑** (`Game.ts` `handleInput` `hard_drop` 分支):

1. 获取锁定位置的所有方块格 `getPieceCells(p.type, p.rotation, p.x, gy)`
2. 每格有 50% 概率生成 2 颗、50% 概率生成 1 颗
3. 初速度: `vx ∈ [-5, +5]`, `vy ∈ [-14, -8]`（向上抛）
4. 生命周期 `300–500ms`

**每帧更新** (`Game.ts` `update`):

- 重力: `vy += 12 × dt / 1000`
- 位置: `x += vx × dt / 1000`，`y += vy × dt / 1000`
- `life -= dt`，`life ≤ 0` 时从数组移除

**渲染** (`Renderer.ts`，网格线之后最上层绘制):

- 菱形路径：`moveTo(x, y-s)` → `lineTo(x+s, y)` → `lineTo(x, y+s)` → `lineTo(x-s, y)` → `closePath` → `fill`
- 透明度: `life / maxLife × 0.85`，自然淡出

### 8. 消行动画 + 粒子 (`Game.ts` + `Renderer.ts`)

从正中向两边扩散的消行效果，同时溅射彩色大粒子。

**粒子溅射**（消行触发时在 `lockPiece` 中生成）:

- 每个已锁定格子有 60% 概率生成一颗粒子
- 颜色取自棋盘格实际颜色（`board.grid`）
- 粒子大小: `3–6px`（比硬降粒子大）
- 速度：`vx ∈ [-6, +6]`, `vy ∈ [-16, -10]`（更猛的上冲）
- 生命周期 `300–500ms`，与硬降粒子共用系统

### 9. 多主题系统 (`constants.ts` + `style.css`)

**内置 6 套主题**（`THEMES` + `THEME_PIECE_COLORS` 常量）：

| 主题 | 标识 | 棋盘底 | 网格线 | 面板 |
|------|------|--------|--------|------|
| 浅色 | light | #eef2f6 | #e2e8f0 | #ffffff |
| 深色 | dark | #1a1a2e | #4a4a6a | #1e1e3a |
| 北欧 | nord | #434c5e | #5e687c | #3b4252 |
| 森林 | forest | #1a3a1a | #4a7a4a | #224422 |
| 日落 | sunset | #221630 | #5a3a5e | #2a1a2e |
| **护眼** | **green** | **#c8e6c9** | **#a5d6a7** | **#e8f5e9** |

**各主题方块配色**:

| 方块 | 浅色 | 深色 | 北欧 | 森林 | 日落 | 护眼 |
|------|------|------|------|------|------|------|
| I | #5eead4 | #22d3ee | #88c0d0 | #6ee7b7 | #67e8f9 | #80cbc4 |
| O | #fde68a | #facc15 | #ebcb8b | #fcd34d | #fde047 | #ffd54f |
| T | #c4b5fd | #a78bfa | #b48ead | #c084fc | #e879f9 | #b39ddb |
| S | #86efac | #4ade80 | #a3be8c | #6ee7b7 | #a3e635 | #a5d6a7 |
| Z | #fca5a5 | #fb7185 | #bf616a | #f87171 | #fb923c | #ef9a9a |
| J | #a5b4fc | #818cf8 | #81a1c1 | #93c5fd | #c084fc | #90caf9 |
| L | #fdba74 | #fb923c | #d08770 | #fb923c | #f87171 | #ffcc80 |

**CSS 变量驱动**：页面使用 `var(--page-bg)` 等 CSS 变量，`[data-theme]` 属性切换

**切换方式**：设置弹窗 → 主题按钮，依次循环切换
**持久化**：`localStorage('tetris_theme')` 保存

### 10. Next 显示 3 块预览 (`Responsive.ts` + `Renderer.ts`)

- Next 面板高度基于实际 preview 方块大小计算，非固定公式
- 预览方块按 `cell × 0.55` 比例缩放绘制
- Canvas 尺寸 = `ceil(4 × cell × 0.55) + margin`，刚好包裹实际绘制内容
- 三块纵向堆叠，每块占据一个 slot
- 数据源：`Game.getNextPieces()` 返回 `nextQueue`（始终 3 块）

### 11. 菜单/设置自动暂停

- 点击齿轮⚙打开设置时，若游戏处于 `playing` 状态则自动触发暂停
- 关闭设置后自动恢复
- 实现：`Menu.onSettingsOpened` 回调 → `main.ts` 检查 `phase === 'playing'` → `handleGameAction('pause')`

### 12. 本地存档（localStorage 持久化）

游戏状态自动保存到浏览器 localStorage，刷新/关闭页面后恢复。

**存档键**: `tetris_save`（version=1）

**存档内容**:

| 字段 | 说明 |
|------|------|
| `game.board` | 棋盘网格 24x10 的 `number[][]` |
| `game.activePiece` | 当前方块 (type/rotation/x/y) 或 null |
| `game.holdPiece` | Hold 方块或 null |
| `game.canHold` | 是否可再次 Hold |
| `game.nextQueue` | Next 队列 `PieceType[]` |
| `game.bag` | Randomizer 袋剩余 |
| `game.score / level / lines` | 分数 / 等级 / 消行 |
| `game.phase` | 游戏阶段 (playing/paused/gameover) |
| `game.tspinLearning` | T-spin 学习开关 |

**不保存**（重建或清空）: ghostY(重算), particles/clearAnim(清空), patternMatches/recommendation(重算), dropTimer/lockTimer(归零)

**保存时机**: `Game.dirty` 标记控制，每帧 loop 末尾调用 `saveToLocal()`，仅 dirty 时写入：
- `handleInput` 中有效移动/旋转/Hold 后
- `update` 中重力下落 1 格后
- `spawnPiece` 生成新方块后

**加载**: `TetrisApp` 构造函数调用 `Game.loadFromLocal()`，成功则跳过菜单直接进入游戏（暂停状态自动显示暂停遮罩）。

**清除**: `Game.start()` 和 `game_over` 事件触发时清除。

**设置持久化**: 控制模式、主题、虚拟按键开关、自动暂停开关通过 `Controls` 类独立保存（key: `tetris_controls` / `tetris_theme` / `tetris_virtual_buttons` / `tetris_auto_pause`），不与游戏存档耦合。

---

## UI 布局设计

### 全局结构

```
┌────────────────────────────────────┐
│  TETRIS              [↻] [⏸] [⚙] │  ← 顶栏 (top-bar)
├────────────────────────────────────┤
│                                    │
│  竖屏: 2列 (board | hold+side)    │  ← 游戏区 (game-area)
│  横屏: 3列 (hold | board | side)  │     高度由 JS 设定 = ROWS × cell
│                                    │
├────────────────────────────────────┤
│  [虚拟按键区]  [虚拟按键区]         │  ← 触屏控制 (controls-container)
└────────────────────────────────────┘
```

### 竖屏布局（orientation: portrait）

CSS Grid 2列布局，游戏区高度由 JS (`Responsive.ts`) 设定为 board canvas 实际高度：

```
grid-template-columns: auto 1fr
grid-template-rows: auto 1fr
grid-template-areas:
  "board hold"
  "board side"
```

- board 跨两行撑满高度
- hold 行顶部右侧
- side-panel 在第二行，flex column：next 在上，info 用 `margin-top: auto` 推到底
- info 底边与 board 底边对齐

### 横屏布局（orientation: landscape）

Flexbox 行布局，`justify-content: center` 三列靠拢居中，`align-items: flex-start`：

```
[hold] [board] [side-panel]
  ↑       ↑     ↑ align-self:stretch
```

- hold 自然高度（顶部对齐 board）
- board 自然高度
- side-panel `align-self: stretch` 撑满行高，内部 `justify-content: space-between`
  - next 顶部对齐
  - info 底部对齐
- 三列边缘与 board 顶/底对齐
- 列间距 12px，整体在容器中居中

### 顶栏

- 左侧 "TETRIS" 标题，右侧 [♪静音] [↻重开] [⏸暂停] [⚙设置] 按钮
- 按钮使用 `img/` 目录下的 PNG 图标
- 按钮背景固定浅灰色 `#e2e8f0`，不受主题影响

---

## 控制映射

### PC 方向键模式

| 键 | 动作 |
|----|------|
| ← | 左移 |
| → | 右移 |
| ↑ | 硬降（直接到底） |
| ↓ | 软降（加速下落） |
| A | 逆时针旋转 |
| D | 顺时针旋转 |
| S | Hold |

### PC WASD 模式

| 键 | 动作 |
|----|------|
| A | 左移 |
| D | 右移 |
| W | 硬降（直接到底） |
| S | 软降（加速下落） |
| ← | 逆时针旋转 |
| → | 顺时针旋转 |
| ↓ | Hold |

### 全局快捷键

| 键 | 动作 |
|----|------|
| X / Z | 顺/逆时针旋转 |
| C / Shift | Hold |
| Tab | T-Spin 学习开关 |
| P / Esc | 暂停 |
| **R** | **立即重新开始** |

### 移动端虚拟按键

按键区分为**方向区**和**旋转区**，左右分列靠屏幕两侧，各两行：

**方向区（← → ↓↓）**:
```
row 1: [↓↓]           (硬降)
row 2: [←] [→]        (左移 / 右移)
```

**旋转区（↓ H ⟲ ⟳）**:
```
row 1: [↓] [H]        (软降 / Hold)
row 2: [⟲] [⟳]        (逆时针旋转 / 顺时针旋转)
```

- WASD 模式：左侧方向区、右侧旋转区
- 方向键模式：左侧旋转区、右侧方向区
- 按钮尺寸 76×64px（小屏 68×56px），行间距 16px，按键间距 12px
- 图标使用 `img/` 目录下的 PNG 素材

### DAS/ARR 延迟机制

键盘和触屏虚拟按键统一使用自实现 DAS/ARR（非浏览器原生 key repeat）：

| 参数 | 值 | 说明 |
|------|-----|------|
| DAS_DELAY | **167ms** | 按下后等待多久开始连续触发 |
| ARR_DELAY | **33ms** | 连续触发间隔 |

- 键盘：`keydown` 时立即推送一次 → 等 DAS_DELAY → 每 ARR_DELAY 重复推送；`keyup` 时停止
- 触屏：`touchstart` 时立即推送一次 → 等 DAS_DELAY → 每 ARR_DELAY 重复推送；`touchend` 时停止
- 仅移动类操作（左移/右移/软降）支持连续触发
- 键盘忽略浏览器原生 `e.repeat`，完全自控

### 音效系统 (`src/audio/Sound.ts`)

使用 Web Audio API 的 OscillatorNode + GainNode 合成，零依赖。

| 音效 | 声音描述 | 触发时机 |
|------|---------|---------|
| `move()` | 300Hz 方波，50ms | 左右移动 |
| `rotate()` | 500Hz 方波，50ms | 旋转 |
| `softDrop()` | 250Hz 方波，40ms | 软降 |
| `hardDrop()` | 双振荡器（200Hz 正弦 + 400Hz 三角），180ms 低音 | 硬降/锁定 |
| `hold()` | 双振荡器（500Hz + 750Hz 正弦和弦），120ms | Hold |
| `lineClear(n)` | 按消行数区分，方波上行音列 | 消行 |
| `levelUp()` | 三段上升音（400/600/800Hz），120ms×3 | 升级 |
| `gameOver()` | 400→80Hz 锯齿波滑音，600ms | 游戏结束 |

**消行音效按行数区分**:

| 行数 | 音效 |
|------|------|
| 1 (Single) | 400→800Hz 滑音，单音 |
| 2 (Double) | 二音上行 400→700Hz |
| 3 (Triple) | 三音上行 350→500→800Hz |
| 4 (Tetris) | 四音上行 300→400→600→900Hz |

**静音**: 顶栏 ♪ 按钮，默认关闭。状态持久化到 localStorage (`tetris_muted`)。

### 图标素材

`img/` 目录存放 PNG 图标，用于顶栏按钮和触屏虚拟按键：

| 文件 | 用途 |
|------|------|
| 左箭头3.png / 右箭头3.png | 左右移动 |
| 下箭头3.png | 软降 |
| 硬降.png | 硬降 |
| H.png | Hold |
| 向左旋转.png / 向右旋转.png | 逆/顺时针旋转 |
| 声音.png / 静音.png | 静音切换 |
| 暂停.png | 暂停 |
| 设置.png | 设置 |
| 重做.png | 重新开始 |

顶栏按钮背景使用固定浅灰色 `#e2e8f0`（hover: `#cbd5e1`），确保深色主题下图标可辨识。

---

## 自适应 / 响应式策略

### 屏幕适配

- Canvas 尺寸通过 `window.innerWidth / innerHeight` 动态计算
- **游戏区高度**：由 `Responsive.ts` 在 resize 时显式设置 `game-area.style.height = ROWS × cell`，而非依赖 `flex: 1` 撑满
- 竖屏/横屏通过 `vw < vh` 判断，使用不同的 cell 尺寸计算公式
- 监听 `resize` 事件实时重算
- 考虑 `devicePixelRatio` 保证高清屏清晰

### 移动端虚拟按键

- 按键区分列屏幕两侧（`justify-content: space-between`），方便双手拇指操作
- 按钮约 64×64px（触屏友好）
- CSS `touch-action: none` 防止误滚动
- 按钮按下时高亮反馈（`.active` 类）

### 触屏检测

使用 JavaScript 精确检测触屏能力，决定虚拟按键默认开关：

```typescript
const isTouch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
document.documentElement.setAttribute('data-touch', String(isTouch));
```

- 触屏设备默认开启虚拟按键
- 非触屏设备默认关闭虚拟按键
- 可在设置中手动切换，持久化保存

### 虚拟按键开关

- 设置项 key: `tetris_virtual_buttons`，持久化到 localStorage
- 默认值：触屏设备 = 开启，非触屏 = 关闭
- 开启：显示 `#controls-container`（`display: ''`）
- 关闭：隐藏 `#controls-container`（`display: 'none'`）
- 由 JS (`main.ts` → `applyVirtualButtons()`) 全权控制

### 失焦自动暂停

- 设置项 key: `tetris_auto_pause`，持久化到 localStorage，默认开启
- 监听 `visibilitychange`（标签页切换）和 `blur`（窗口失焦）
- 仅在 `playing` 状态触发暂停，不会自动恢复

### 断点策略

| 宽度 | 触屏 | 布局 | 虚拟按键 |
|------|------|------|---------|
| < 480px | 是/否 | Grid 竖屏（棋盘左，面板右） | 按设置决定 |
| 481~768px | 是/否 | Grid 竖屏（同上） | 按设置决定 |
| > 769px | 否 | Flex 横屏 三列 | 按设置决定 |
| > 769px | 是 | Flex 横屏 三列 | 按设置决定 |

---

## 控制模式持久化 (`Controls.ts`)

- 用户选择后 `localStorage.setItem('tetris_control_mode', 'arrows' | 'wasd')`
- 首次加载无保存值时，弹出 **Menu** 选择界面，阻塞游戏启动
- 游戏界面顶部右侧齿轮 ⚙ 设置按钮，点击弹出模式切换弹窗
- 切换后立即生效并保存到 localStorage

**设置持久化键一览**:

| 键 | 说明 | 默认值 |
|------|------|--------|
| `tetris_control_mode` | 控制模式 | `'arrows'` |
| `tetris_theme` | 主题 | `'light'` |
| `tetris_virtual_buttons` | 虚拟按键开关 | 触屏=开启, 非触屏=关闭 |
| `tetris_auto_pause` | 失焦自动暂停 | 开启 |
| `tetris_muted` | 静音 | 关闭 |

---

## T-Spin 学习模式

> **核心理念**: 不是教玩家怎么放 T 块去消行，而是教玩家 **怎么构造出 T-spin 的地基 (setup)**。

### 模式切换

- PC: **Tab** 键开关
- 移动端: 设置面板中切换
- 默认关闭，打开后常驻叠加 + 实时更新

### 地基模式库 (`src/ai/patterns.ts`)

收录 **5 种 T-spin 地基模板**（TSS×1 / TSD×2 / TST×2），每种在 3×3 区域内定义：

| 模板 | 3×3 示意 | solid(墙壁) | empty(T块位) | 总块 |
|------|---------|-------------|-------------|------|
| TSS | `[X][X][X]` `[X][ ][X]` | (0,0)(1,0)(2,0)(0,1)(2,1) | (1,1) | 5 |
| TSD Classic | `[X][ ][ ]` `[ ][ ][ ]` `[X][ ][X]` | (0,0)(0,2)(2,2) | (1,0)(0,1)(1,1)(2,1) | 3 |
| TSD Reverse | `[ ][ ][X]` `[ ][ ][ ]` `[X][ ][X]` | (2,0)(0,2)(2,2) | (1,0)(0,1)(1,1)(2,1) | 3 |
| TST | `[X][ ][X]` `[X][ ][ ]` `[X][ ][X]` | (0,0)(2,0)(0,1)(0,2)(2,2) | (1,0)(1,1)(2,1)(1,2) | 5 |
| TST Alt | `[X][ ][X]` `[ ][ ][X]` `[X][ ][X]` | (0,0)(2,0)(2,1)(0,2)(2,2) | (1,0)(0,1)(1,1)(1,2) | 5 |

| 字段 | 说明 |
|------|------|
| `solid` | 必须被方块填充的位置（地基实体部分） |
| `empty` | 必须保持为空的位置（T 块踢入入口） |
| `tFinalState` | T 块最终旋转状态、kick 方向、位置偏移 |
| `totalBlocks` | 该模式总共需要多少块完成 |

### 模式匹配器 (`src/ai/PatternMatcher.ts`)

每帧（每次操作后）执行：

1. 对每种模式，在棋盘上滑动窗口扫描所有有效偏移
2. 计算 **匹配进度** = 已满足 solid 格 ÷ 总 solid 格
3. 按完成度排序，选出最接近完成的 1~2 个模式
4. 标记缺失的关键格
5. 检测入口是否已被堵死 → 该模式作废

### 推荐引擎 (`src/ai/Evaluator.ts`)

**2 步前瞻**: 评估 3 条路径，取最高分：

| 路径 | 说明 |
|------|------|
| 当前块(选位X) → 下一块(选最优位) | 直接放当前块 |
| Hold 块(选位X) → 下一块(选最优位) | Hold 有存货时，先用 Hold 块 |
| 当前块存入 Hold → 下一块(选最优位) | Hold 无存货时，用下一块 |

**评分优先级**:

| 情况 | 得分 |
|------|------|
| 直接完成 T-spin 地基 | +1500 |
| 填补缺失关键格 | +800 |
| 推进地基进度 ≥ 30% | +500 |
| 不破坏任何现存地基 | +200 |
| 破坏现存地基 | -1000 |
| 堵住 T 入口 | -500 |
| 无地基可搭 → 降级为平整堆叠推荐 | 0 |

### 可视化

只通过 **绿色幽灵块** 显示推荐位置：

| 推荐场景 | 显示方式 |
|----------|----------|
| 推荐当前块 | 绿幽灵在当前块最佳位，灰幽灵保持原样 |
| 推荐用 Hold 块 | 绿幽灵在 Hold 块最佳位，当前块显示普通灰幽灵 |
| 推荐 Hold 当前块用下一块 | 绿幽灵在下一块最佳位 |
| 无推荐 | 只显示普通灰幽灵，无教学提示 |

**棋盘叠加显示**:

```
┌─────────────────────┐
│  ...XX......         │
│  ...XX......    ← 绿实心：已搭建地基
│  ...??......    ← 黄闪烁：待补充关键格
│  ...__......    ← 保持空：T 入口
│                     │
│  绿色幽灵 = 推荐位   │
└─────────────────────┘
```

| 元素 | 含义 |
|------|------|
| 🟩 绿色实心 | 地基已搭建部分 |
| 🟨 黄色闪烁 | 待补充的关键格 |
| ❌ 红色覆盖 | 会破坏地基的位置 |
| 🟩 绿幽灵块 | 当前推荐放置位置 |

> 系统只推荐，不干预控制。用户自行操作（Hold、移动、旋转、硬降）完成放置。

---

## 文件生成顺序

1. `tsconfig.json`
2. `index.html`
3. `style.css`
4. `src/core/types.ts`
5. `src/core/constants.ts`
6. `src/core/Randomizer.ts`
7. `src/core/Piece.ts`（含 SRS wall kick 数据）
8. `src/core/Board.ts`
9. `src/core/Game.ts`
10. `src/input/Controls.ts`
11. `src/input/Keyboard.ts`
12. `src/input/Touch.ts`
13. `src/render/Responsive.ts`
14. `src/render/Renderer.ts`
15. `src/ui/Menu.ts`
16. `src/ai/patterns.ts`
17. `src/ai/PatternMatcher.ts`
18. `src/ai/Evaluator.ts`
19. `src/main.ts`

---

## 备注

- 所有渲染使用 3 个 Canvas 分别对应主区、next、hold
- 游戏循环使用 `requestAnimationFrame` + delta time 控制下落节奏
- 全局禁用页面滚动（`overflow: hidden`），防止触屏误操作
- Canvas 预览尺寸基于实际绘制大小（`cell × 0.55`）计算，避免多余留白
- 字体统一使用系统字体栈，所有表单元素强制 `font-family: inherit`
- 按钮图标统一使用 `img/` 目录下的 PNG 素材

---

## GitHub Pages 部署

### 构建配置

- TypeScript 编译输出至 `dist/` 目录
- `index.html` 和 `style.css` 位于项目根目录，引用 `dist/main.js`
- 所有路径使用相对路径，确保 GitHub Pages 子路径下正常工作

### 手动部署

```bash
npm run build         # tsc 编译到 dist/
git add -A
git commit -m "build"
git push origin main
# GitHub Pages 设置为从 main 分支的 dist/ 目录部署
```

### 自动部署（GitHub Actions）

- 文件: `.github/workflows/deploy.yml`
- 触发条件: 推送到 `main` 分支
- 步骤:
  1. Checkout 代码
  2. 安装 Node.js
  3. `npm ci`
  4. `npm run build`
  5. 部署 `dist/` 到 `gh-pages` 分支
- GitHub Pages 源设置为 `gh-pages` 分支
