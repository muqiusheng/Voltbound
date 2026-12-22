# 校园建筑模型

Sculta 源模块为 [modules.sculta](./modules.sculta)，包含窗格、门框、柱廊和阳台等可复用构件。[export.mjs](./export.mjs) 读取 `public/data/campus_layout.json`，按各栋建模脚本组装构件，生成 `public/models/` 下的 10 个 GLB 和 `manifest.json`。

在项目根目录安装好项目依赖后，用 Windows PowerShell 运行以下命令。默认使用 `%LOCALAPPDATA%\sculta\bin\sculta.exe`，其他安装位置可通过环境变量 `SCULTA` 指定。标牌由 `signs.ps1` 生成，使用华文行楷和微软雅黑。

```sh
node modeling/export.mjs
```

## 全量导出实测

| 文件 | 字节 | 三角面 | 生成及写入（毫秒） |
| --- | ---: | ---: | ---: |
| A0_tuwen_center.glb | 2,948,360 | 37,326 | 132 |
| G1_gate_1.glb | 395,784 | 4,522 | 18 |
| A1_teaching_1.glb | 605,272 | 7,674 | 22 |
| A2_teaching_2.glb | 745,908 | 9,156 | 31 |
| A3_teaching_3.glb | 704,080 | 8,926 | 20 |
| C1_dorm_1.glb | 2,002,264 | 25,442 | 44 |
| C2_dorm_2.glb | 2,003,084 | 25,442 | 35 |
| C10_canteen_1.glb | 642,280 | 8,008 | 22 |
| B4_activity_center.glb | 564,436 | 7,211 | 17 |
| P3_TECH_power_tech.glb | 1,941,472 | 24,864 | 46 |
| **合计** | **12,552,940** | **158,571** | **387** |

本机使用 Node.js v24.14.0。表中耗时为脚本逐栋计时并取整后的结果。包含进程启动、Sculta 求值和标牌生成在内，整条命令实测约 5.30 秒。

## 全校精建工期估算

底图共 32 个对象，扣除上表 10 个后还有 22 个，含操场、校门和组团。先记录样板从核对参考图、建模到机位验收的人工工时，再按独立建模和复用构件两类分别估算。例如每个对象平均需 4 人时，则剩余约 88 人时，按每天 8 小时折合单人 11 个工作日。此为排期示例，补拍和返工另计。
