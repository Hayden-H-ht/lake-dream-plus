# 云汀四时 · 山水新境

本作在原版《云汀四时》的亭、树与湖心岛上扩建，取景参考[用户提供的抖音短片](https://www.douyin.com/video/7718255397756276002)。岛后庭院、茶舍、水车、昼夜、四季玩法和 90 秒运镜为本版创作。模型、植被、水面、天气和配乐由代码生成，工程中不含原视频及其音轨。

建筑细节依据公开的斗拱、歇山顶、悬山顶、苏州园林、水车和狮子林桥亭资料重制，构件对应关系与来源记录在 [ARCHITECTURE_REFERENCES.md](ARCHITECTURE_REFERENCES.md)。

## 直接游玩

用支持 WebGL 2 的新版 Chrome 或 Edge 打开 `index.html`。完整网页已内嵌 Three.js 和 cannon-es，双击即可离线游玩。若出现图形错误，检查浏览器硬件加速。初次打开自动游览 90 秒，点击景物、切季或拖动镜头就会进入自由游览。系统开启减少动态效果时默认自由游览。右上角可开启声音、切换天气和昼夜、保存无界面 PNG。

**第一次玩可以先按 3，再按 E。** 镜头会带你去柿子林，摇下几枚柿子。等柿子滚到岸边，按住它往侧面甩一下。换成冬天后，在冰面上试试同样的动作。

| 季节 | 时令按钮 | 可以尝试 |
| --- | --- | --- |
| 春 | 放河灯 | 轻触水面唤鱼，点睡莲看花开，点树上春花看落英。拖动河灯会改变漂流方向。 |
| 夏 | 引蜂蝶 | 点野花或睡莲，观察蝴蝶、蜻蜓和蜜蜂聚拢。夜里有萤火，点水可放灯。 |
| 秋 | 摇柿树 | 点柿子逐个摘，点枝叶摇下多枚。拖住果子松手即可抛出。几秒后会重新挂果。天气键切到雨天后会出现秋雨和水面雨环。 |
| 冬 | 投雪球 | 冰面形成后连续投掷同一片冰面，前两次留下并加深裂纹，第三次击穿成水洞。双击会在雪球停下后堆雪人，点雪人扶正。可以把雪球拎起来甩向雪人。冰封时无鹤、游鱼和飞虫，船与水车停下。 |

拖动环视，滚轮对准鼠标位置缩放。右键或按住 Shift 拖动平移。触屏可单指环视、双指缩放和平移。长按湖面约 0.42 秒可拿到卵石或雪球，拖动后松手抛出。左下角「游园图」可选 11 处近景和全景，也能一键投掷或收起散物。桌面控制栏闲置时淡出，移动鼠标再次显示。

### 寻访各处

- 登拾月桥，点栖霞塔敲钟，再点塔身靠近看钟摆。点石径或听雨亭点灯入亭，点老树换季。
- 点临水茶舍开门，点桌上的茶壶靠近茶席。点灯笼切换昼夜。
- 点乌篷船或栈桥开船，镜头跟随，再点停桨。拖动画面退出跟随。
- 转到岛后，点花墙或月扉开关月洞门。点水车靠近，再点开关竹泉。关水后轮子会因惯性继续转动。
- 天气键在默认、风雨或大雪、晴天之间循环。春夏可下雨，秋风吹落叶，冬天可切换大雪与晴雪。

| 按键 | 功能 |
| --- | --- |
| 1～4、E | 四季、时令互动 |
| G、R、Esc | 游园图、归位、退出弹窗或归位 |
| N、T、M | 昼夜、天气、声音 |
| B、C、S | 敲钟、唤鹤、堆雪人 |
| 方向键、＋ / － | 环视、缩放 |
| 空格、H、P、F、? | 暂停或继续、隐藏界面、存图、全屏、玩法 |

## 模拟与边界

- Three.js 0.180.0 + WebGL 2 负责绘制。cannon-es 0.20.0 每秒推进 120 次，重力加速度为 9.81 m/s²。落果、雪球、卵石、河灯、雪人、钟摆、水车和船身参与刚体计算。拖拽通过点约束施力，松手速度取自手势。
- 按地表、台阶和岩石三角形采样 6.25 厘米网格。建筑与水车以简化的盒体、球体和铰链近似。船体使用四点浮力及航线引导力，其他浮物按浸没体积计算浮力和阻力。水流推力与风力采用近似模型。
- 结冰时启用低摩擦碰撞平面。连续三次投掷同一片冰面后，冰层会打开水洞。每颗雪球只计一次冰面撞击，避免反弹造成重复计数。水纹、风雪、雨线、碎屑和落花用着色器与粒子绘制。动物采用程序化运动。为保证帧率，同时保留最多 42 件散物，触屏设备或低配设备会减少草叶和飞虫。
- 页面不需要联网，也不保存用户照片或录音。声音默认关闭，开启后由 Web Audio 合成。

## 开发与验证

建议 Node.js 22 及以上。开发依赖由 npm 安装，锁定版本见 `package-lock.json`。在工程目录执行以下命令。

```sh
npm ci
npm run build
npm test
node serve.mjs 43139
```

本机预览地址为 http://127.0.0.1:43139/ 。服务只提供打包页。测试用 Node.js 构建相同的场景与物理世界，检查网格、镜头、季节、拾取、刚体接触、雪人回摆、船只、水车、门扇、24/30 帧回放一致性及合成音轨。实际 WebGL 请通过网页或下述渲染器验证。

## 导出 90 秒演示

安装本地 Chrome 或 Edge 和 FFmpeg。导出使用实际的 WebGL 画面，需开启硬件加速。找不到浏览器时，给渲染命令追加 `"chrome=浏览器可执行文件路径"`。为了防止误覆盖，AVC 模式要求目标目录中没有同名的 `lake.h264`。

```sh
node audio.mjs score.wav
node render.mjs auto=1 w=1920 h=1080 q=2 ss=1.6 fps=30 count=2700 avc=22 dir=film
ffmpeg -r 30 -i film/lake.h264 -i score.wav -c:v copy -af volume=6dB -c:a aac -b:a 192k -movflags +faststart lake.mp4
```

若浏览器缺少 WebCodecs AVC 编码支持，可改为逐帧 JPEG 后用 FFmpeg 编码。关键帧示例和逐帧导出如下。

```sh
node render.mjs auto=1 times=1,17.4,36.9,51.4,60.36,76.6 w=1600 h=900 q=2 ss=1.5 dir=stills
node render.mjs auto=1 w=1920 h=1080 q=2 ss=1.5 fps=30 count=2700 jpeg=.98 dir=frames
ffmpeg -framerate 30 -i "frames/frame%05d.jpg" -i score.wav -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -crf 16 -preset medium -af volume=6dB -c:a aac -b:a 192k -movflags +faststart lake.mp4
```

## 主要源文件

| 内容 | 文件 |
| --- | --- |
| 页面、手势与拾取 | template.html、src/app.js、src/controls.js、src/picking.js |
| 浏览镜头、季节和演示 | src/director.js、src/timeline.js |
| 物理世界、状态同步 | src/physics.js、src/actions.js |
| 渲染通道、水面和冰层 | src/engine.js、src/*.glsl |
| 岛岸、亭塔、桥、茶舍和水车 | src/land.js、src/pavilion.js、src/architecture.js、src/mill.js |
| 四季植被、飞虫、动物 | src/garden.js、src/ecology.js、src/animals.js |
| 船只、果实、灯和雪人 | src/props.js |
| 天气、灯光粒子、声音 | src/air.js、src/effects.js、src/sound.js |
| 几何与随机序列 | src/geo.js、src/math.js |
| 打包、验证和预览 | build.mjs、verify.mjs、serve.mjs |
| 视频与音频导出 | render.mjs、src/export.js、audio.mjs |

Three.js 与 cannon-es 均采用 MIT 许可。原文随包附在 THREE-LICENSE.txt、CANNON-LICENSE.txt 和离线网页中。
