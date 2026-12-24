# 校园建筑模型

Sculta 源模块为 [modules.sculta](./modules.sculta)，包含窗格、门框、柱廊和阳台等可复用构件。[export.mjs](./export.mjs) 读取 `public/data/campus_layout.json`，按各栋建模脚本组装构件。全量导出在 `public/models/` 下生成 12 个 GLB 和 `manifest.json`，并更新 `public/data/colliders.json`。

在项目根目录安装好项目依赖后，用 Windows PowerShell 运行以下命令。默认使用 `%LOCALAPPDATA%\sculta\bin\sculta.exe`，其他安装位置可通过环境变量 `SCULTA` 指定。标牌由 `signs.ps1` 生成，使用华文行楷和微软雅黑。

```sh
node modeling/export.mjs
```

## 全量导出实测

| 文件 | 字节 | 三角面 | 生成及写入（毫秒） |
| --- | ---: | ---: | ---: |
| D2_gym.glb | 386,132 | 4,924 | 10 |
| AIR_DOME_gym.glb | 708,608 | 9,024 | 13 |
| A0_tuwen_center.glb | 2,947,760 | 37,234 | 35 |
| G1_gate_1.glb | 412,632 | 4,738 | 7 |
| A1_teaching_1.glb | 767,008 | 9,748 | 7 |
| A2_teaching_2.glb | 795,184 | 10,168 | 12 |
| A3_teaching_3.glb | 795,184 | 10,168 | 6 |
| C1_dorm_1.glb | 2,357,016 | 30,020 | 19 |
| C2_dorm_2.glb | 2,539,820 | 32,372 | 19 |
| C10_canteen_1.glb | 922,432 | 11,652 | 10 |
| B4_activity_center.glb | 600,588 | 7,674 | 9 |
| P3_TECH_power_tech.glb | 1,941,472 | 24,864 | 15 |
| **合计** | **15,173,836** | **192,586** | **162** |

本机使用 Node.js v24.14.0。表中耗时为脚本逐栋计时并取整后的结果，合计不含进程启动、Sculta 求值、标牌生成和清单写入时间。

## 全校精建工期估算

底图共 34 个对象，扣除上表 12 个后还有 22 个，含操场、校门和组团。先记录样板从核对参考图、建模到机位验收的人工工时，再按独立建模和复用构件两类分别估算。例如每个对象平均需 4 人时，则剩余约 88 人时，按每天 8 小时折合单人 11 个工作日。此为排期示例，补拍和返工另计。
