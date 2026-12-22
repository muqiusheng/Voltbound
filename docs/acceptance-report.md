# 《上电·临港漫游》首版交付与验收测试报告（R4-v1）

- **测试与交付日期**：2026-12-22
- **版本基线**：`R4-v1`（前序可回退里程碑：`R1-v2` 校园研究 → `R2-v1` 全校白模与漫游原型 → `R3-v1` 10 栋 Sculta 分栋 GLB → `R4-v1` 景观收尾与《赶早八》交付版）
- **协同分工**：Antigravity/Gemini（资料核查、1:1 视觉对照审片、独立自动化验收） × Codex/GPT（Sculta 建模管线、分栋 GLB、Three.js 工程与交互实现）

---

## 一、测试基准环境

| 项目 | 实测配置 |
| :--- | :--- |
| 操作系统 | Windows |
| 浏览器 | Microsoft Edge `159.0.4402.78`（Headless WebGL2） |
| 显卡（WebGL Renderer） | `ANGLE (NVIDIA, NVIDIA GeForce RTX 4050 Laptop GPU Direct3D11 vs_5_0 ps_5_0)` |
| 测试分辨率 | `1920 × 1080`（1080p，DPR 上限 1.5） |
| 本地访问地址 | `http://127.0.0.1:4173`（`npm run preview` / `npm run dev`） |

---

## 二、构建、单测与分栋 GLB 资产验收

| 检查项 | 执行命令 | 结果 |
| :--- | :--- | :--- |
| 单元测试（路线、步速、台阶、贴墙滑动、冬涟河/4 桥碰撞、《赶早八》倒计时结算） | `npm test` | **6 / 6 通过**（`0.66 s`） |
| TypeScript 类型检查 | `npm run typecheck` | **0 报错** |
| 生产打包构建 | `npm run build` | **0 报错**（`dist/` 3.01 s） |
| Sculta 源模块一键重导全套 GLB | `node modeling/export.mjs` | **10 栋全量通过**（总计 `158,571` 面、`12.55 MB`、逐栋导出耗时 `387 ms`，整条命令含 Sculta 求值与标牌约 `5.3 s`） |
| 运行时控制台 / 网络请求 | Playwright 全程监听 | **0 console error、0 page error、0 个 4xx/5xx 请求** |

> 10 栋分栋 GLB（`A0`、`G1`、`A1–A3`、`C1–C2`、`C10`、`B4`、`P3_TECH`）位于 [public/models/](../public/models/manifest.json)，可编辑 Sculta 与参数化建模源码位于 [modeling/](../modeling/README.md)，独立碰撞体数据位于 [public/data/colliders.json](../public/data/colliders.json)，全校 32 栋米制坐标位于 [public/data/campus_layout.json](../public/data/campus_layout.json)。

---

## 三、三项核心验收实测记录

### 1. 通行测试（连续往返 3 次 + 台阶 + 贴墙转弯 + 三视角 + 复位）

- **主路线实测尺度**：从 `P01`（`C1`/`C2` 宿舍北口）→ `尚电环路（南）` → `P04` 十字路口 → 穿过 `A2–A3` 南向风雨连廊与 2 层连廊 → `P06`（`A2` 东侧入口台阶）：
  - 起点 `z=216`：实测 **`210.1 m`**（步行 `155.6 s` @ `1.35 m/s`，跑步 `65.7 s` @ `3.2 m/s`）；
  - 起点 `z=221.4`：实测 **`215.5 m`**（步行 `159.6 s`，跑步 `67.3 s`）；
  - 台阶爬升：平滑踏上 `A2` 入口 3 级台阶（`0.14 m → 0.28 m → 0.42 m`）。
- **连续 3 轮往返（6 个单程，涵盖步行、跑步、跳跃与 `fp`/`tp`/`overview` 视角切换）**：
  - 全部 6 个单程 **100% 到达**，`totalStuck = 0`、`fellThrough = false`、`minY = 0.00 m`；
  - 贴 `A2` 东墙斜推滑动不穿墙（单元测试与浏览器实测均验证）；
  - 冬涟河、双水池与桥护栏有效阻挡，4 座跨河桥（含白色单孔人行拱桥 `BR_ARCH`）均可顺畅通行；
  - 传送至校园偏远位置 `(240, 0, -180)` 后按 `R` 复位，瞬间回到安全起点 `(-97.2, 0, 216.0)` 且速度/朝向清零。

### 2. 性能测试（1080p 预热后沿主路线连续跑 60 秒）

| 指标 | 计划书目标 | 本机实测结果 | 判定 |
| :--- | :--- | :--- | :--- |
| 采样时长与样本数 | 60 秒 | `60 s` / **`10,801` 帧**（预热 3 秒后实测） | 达标 |
| `≤ 33.3 ms` 帧占比 | **`≥ 95%`** | **`100.00%`** | **远超标通过** |
| 平均帧耗时 / FPS | ≤ 33.3 ms / ≥ 30 FPS | **`5.56 ms` / `180.15 FPS`** | **通过** |
| P50 / P95 / P99 / Max | P95 ≤ 33.3 ms | **`5.6 ms` / `5.9 ms` / `6.1 ms` / `7.8 ms`** | **通过** |
| Draw Calls / 三角面 | 轻量化实例化控面 | **`43–63` Draw Calls / `22.1–28.5 万` 面** | **通过** |

*(原始采样 JSON 存放在 [acceptance_metrics.json](./screenshots/r4/acceptance_metrics.json)。)*

### 3. 首个小游戏《赶早八》与无导航盲测核查

- **《赶早八》端到端实测**：时限基于实测步速设定为 **`85 秒`**（步行 160s / 全力跑 67s）。自动化开启盲测挑战（默认不显示引导箭头）从 `P01` 冲刺至 `P06`，在 **`64.33 秒`** 触发到达结算（剩余 `20.67 秒`），正确显示“准时赶上早八！”、历史最佳纪录、参考步行/跑步对比及“再来一局 / 返回自由漫游”按钮；超时结算与重试计数亦通过单元测试。
- **纯认路盲测模式（`H` 键）**：开启后彻底隐藏地面引导箭头、左上路线进度条及俯瞰定位栏，仅保留校园现场物理标牌（校门校名、校训石、楼栋号牌、食堂门头、路牌）。

---

## 四、固定机位视觉迭代对照证据（`R2-v1` → `R4-v1`）

经过一轮 17 项带编号独立视觉审片（`R2-v1`）与两轮针对性迭代（`R3-v1` Sculta 10 栋 GLB + `R4-v1` 景观水系阴影收尾），所有 `P0` / `P1` 画面问题均已闭环：
- 6 个固定复拍机位总览拼图：[CONTACT_6CAMS_R4.jpg](./screenshots/r4/CONTACT_6CAMS_R4.jpg)
- 单机位 1080p 原图：[CAM_P01.png](./screenshots/r4/CAM_P01.png) · [CAM_P04.png](./screenshots/r4/CAM_P04.png) · [CAM_P06.png](./screenshots/r4/CAM_P06.png) · [CAM_A0_EAST.png](./screenshots/r4/CAM_A0_EAST.png) · [CAM_G1_EAST.png](./screenshots/r4/CAM_G1_EAST.png) · [CAM_OVERVIEW.png](./screenshots/r4/CAM_OVERVIEW.png)
- HUD / 第三人称 / 盲测 / 《赶早八》结算实拍拼图：[CONTACT_HUD_R4.jpg](./screenshots/r4/CONTACT_HUD_R4.jpg)

---

## 五、待项目负责人完成的最终人工验收项（未替代范围说明）

1. **校内 3 位同学盲测认路**：请邀请 3 位熟悉上海电力大学临港校区的同学分别打开网页、按 `H` 键关闭导航提示（或直接玩《赶早八》默认盲测模式），记录停顿/犹豫路口与独立到达人数（目标 `≥ 2/3`）。
2. **可选 3 张首层补拍精修**：若后续希望继续打磨 `C1`/`C2` 1 楼真实门禁车棚、`C10` 一号食堂真实门头招牌及 `A2` 风雨连廊底下入口细部，可按 [round1-campus-research.md](./round1-campus-research.md) 中的 `SHOT-01`～`03` 拍回 3 张地面平视照，再在 `modeling/` 对应脚本微调一键重导即可。
