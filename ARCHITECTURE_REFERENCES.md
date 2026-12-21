# 建筑建模参考

本轮建筑重制使用公开资料作为形制和构造依据，再以程序化几何绘制成可交互模型。资料用于比例、构件关系和材质层次，场景中的具体尺寸仍按湖心岛的镜头构图重新设计。

## 参考资料

- [斗拱](https://zh.wikipedia.org/wiki/斗拱)　柱头、额枋和屋檐之间的承托关系对应栖霞塔、临水茶舍和听雨亭的多层挑拱。
- [歇山顶](https://zh.wikipedia.org/wiki/歇山顶)　四坡屋面、深出檐和山花关系对应栖霞塔与听雨亭的屋顶轮廓。
- [悬山顶](https://zh.wikipedia.org/wiki/悬山顶)　两面坡、出檐和椽头节奏对应临水茶舍的黛瓦屋面。
- [苏州古典园林](https://zh.wikipedia.org/wiki/苏州古典园林)　借景、临水建筑、月洞门和曲桥的组合对应岛屿的总体布局。
- [Water wheel in Jiangxi](https://commons.wikimedia.org/wiki/File:Water_wheel_in_Jiangxi_20110425.jpg)　水车的轮辐、木斗、轴承和引水槽对应月洞门院落的水车。
- [Lion Grove Garden Suzhou bridge pavilion](https://commons.wikimedia.org/wiki/File:Lion_Grove_Garden_Suzhou_November_2017_007.jpg)　石桥栏板、桥亭尺度和园路边界对应拾月桥与听雨亭附近的石构细节。
- [苏州市园林和绿化管理局](https://ylj.suzhou.gov.cn/)　官方园林资料强调粉墙、灰瓦、栗色木作、漏窗和建筑借景，作为茶舍、花墙与水岸平台的配色和空间依据。
- [苏州园林建筑专题](https://ylj.suzhou.gov.cn/szsylj/ylys/201903/484421d38f504f5787a8f307925e3ad7.shtml)　官方文字资料说明园林建筑兼具使用和观赏功能，常用空廊、洞门、空窗、漏窗和临水平台组织游线。
- [网师园资料](https://ylj.suzhou.gov.cn/szsylj/sjyc/201905/8aaf3adcfdaf485dada9a071aac3867f.shtml)　水池周围建筑错落布置的关系对应临水茶舍与栈桥的构图。
- [沧浪亭资料](https://ylj.suzhou.gov.cn/szsylj/sjyc/201904/92cba6ca05a2451bb363c82895cc862e.shtml)　漏窗通透内外景物、建筑朴实简雅以及花窗变化对应花墙和桥亭的处理。

## 本版高精度构件

- 栖霞塔　分层斗拱、椽头、檐口瓦当、悬铃和逐层收分的歇山檐。
- 临水茶舍　槅扇窗格、马头墙圆窗、檐沟、落水管、椽头和檐下小铃。
- 听雨亭　六角柱位斗拱、金属挑件、栏杆竖向节奏、檐口瓦当和悬挂铃饰。
- 拾月桥与九曲栈　石栏圆雕、桥侧浅浮雕、木构斜撑和板端节奏。
- 月洞门与花墙　砖缝分格、压顶瓦列、窗棂和门扇铜环。
- 水车与乌篷船　分层轴承、木斗边唇、轮架膝撑、船篷竹骨、船舷压条和艉部构件。

## 绘图与验收

- `docs/garden-study.png` 是本轮的建筑立面研究稿，包含栖霞塔、听雨亭、临水茶舍、月洞门、拾月桥、水车和乌篷船的分项构图。它只作建模参考，不替代网页中的实时几何。
- 立面验收视角为 `tower`、`bridge`、`tea`、`mill`、`boat` 和 `kiosk`。每次构建都会在离线 WebGL 渲染器中检查代表性视角、冬季雪覆、镜面倒影与原有拾取对象。

所有新增几何都挂在原有可拾取对象上，建筑名称、门扇、船身和水车的交互与物理位置保持不变。
