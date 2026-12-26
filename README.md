# 华东交大校园导览 · 代码说明报告

> 纯静态 Web 前端综合大作业：原生 HTML / CSS / JavaScript，无框架、无构建步骤、无后端，可直接用 VS Code 打开，也可部署到 GitHub Pages 在线分享。
> 当前版本：**15 个真实点位**（已删除教35栋）、**7 个页面**、**9 张楼宇配图**。
> **在线访问（GitHub Pages）**：https://nowahara.github.io/ecjtu-campus-guide/

---

## 一、项目概览

| 项目 | 说明 |
|---|---|
| 学校 | 华东交通大学（南昌，南/北两校区） |
| 首页底图 | 校内《华东交通大学总平面图》裁切版 `img/campus-map.jpg` |
| 在线地图 | 百度地图（单点精确定位、真实步行路线、可选 JS API v3.0 升级） |
| 点位数量 | 15 个（教学楼宇 7、生活服务 3、运动景点 5） |
| 角色 | 游客（浏览）、普通用户（收藏/留言/我的）、管理员（后台增删改、留言处理） |
| 数据持久化 | 浏览器 `localStorage`（含 v1→v2 自动迁移） |
| 演示账号 | `student` / `admin`，密码统一 `123456`（提交报告时密码写 XXXXXX） |

### 页面清单

| 页面 | 作用 |
|---|---|
| `index.html` | 首页：总平面图 + 彩色圆点、分类图例、搜索、点位快捷条、右下角简介卡片 |
| `list.html` | 列表页：类别 + 关键词叠加筛选、按人气/名称排序、每页 6 条「加载更多」 |
| `detail.html?id=点位编号` | 详情页：实景配图、位置/开放/人气、收藏、留言、同类推荐、「在地图中定位」 |
| `route.html` | 路线页：选起点终点，站内沿校园道路绘制折线，一键打开百度真实步行路线 |
| `login.html?redirect=原页面&need=admin` | 登录页：账号校验、记住我、登录后回跳 |
| `me.html` | 我的：个人信息、收藏列表、我的留言 |
| `admin.html` | 后台：点位增删改（含经纬度与图片选择）、留言审核与删除；仅管理员可进 |

---

## 二、目录结构与文件职责

```text
campus-guide/
├── index.html            首页（总平面图 + 地图卡片）
├── list.html             列表页
├── detail.html           详情页
├── route.html            路线规划页
├── login.html            登录页
├── me.html               个人中心
├── admin.html            后台管理
├── css/style.css         全站样式（变量、圆角、响应式、marker 脉冲动画）
├── data/data.js          静态种子数据：分类、15 个点位、账号、初始留言
├── js/
│   ├── store.js          数据层：localStorage 读写、v2 迁移、筛选、收藏、留言、登录态
│   ├── common.js         通用 UI：内联 SVG 图标、导航角色控制、Toast、HTML 转义
│   ├── map.js            首页逻辑：渲染圆点/卡片/快捷条、分类筛选、focus 定位与卡片关闭
│   ├── baidu-map.js      百度适配器：坐标换算、精确定位链接、步行路线、可选 AK SDK
│   ├── list.js           列表逻辑：筛选、排序、加载更多、展开简介
│   ├── detail.js         详情逻辑：渲染、收藏、留言、回地图定位
│   ├── route.js          路线逻辑：校内道路折线、距离估算、百度真实路线跳转
│   ├── login.js          登录校验与回跳
│   ├── me.js             个人页渲染
│   └── admin.js          后台守卫、表单校验、点位增删改、留言管理
├── img/
│   ├── campus-map.jpg    校内总平面图（1000×1821，保留南北两区、校徽与图例）
│   ├── teach.svg / life.svg / sport.svg   未配图点位使用的自绘示意图
│   └── photos/           由「相片」文件夹压缩转换的 9 张楼宇配图（英文文件名）
├── 相片/                  用户提供的原始图片备份（未入库，保留在本地）
├── 截图/                  测试与报告用截图（未入库）
└── README.md             本说明报告（同时作为 GitHub 仓库首页）
```

---

## 三、数据模型（`data/data.js`）

### 1. 分类 `CATEGORIES`

```js
{ id: "teach", name: "教学楼宇", icon: "school", color: "#1F6B5C", image: "img/teach.svg" }
```
共 3 类：`teach`（教学楼宇 7 个）、`life`（生活服务 3 个）、`sport`（运动景点 5 个）。`color` 同时用于地图圆点、卡片徽章与百度 SDK 标点。

### 2. 点位 `BASE_PLACES`

每个点位一条对象，字段如下：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | 字符串 | 唯一编号 `p1`～`p16`（已删除 `p4`），URL 参数用它定位 |
| `name` | 字符串 | 点位名称，如「教31栋（经管学院）」 |
| `category` | 字符串 | `teach` / `life` / `sport` |
| `intro` | 字符串 | 一句话简介，显示在地图卡片、列表卡片和百度弹窗 |
| `desc` | 字符串 | 详细说明（详情页备用） |
| `location` | 字符串 | 文字位置描述 |
| `hours` | 字符串 | 开放时间说明 |
| `hot` | 数字 | 人气值，用于列表排序 |
| `lng` / `lat` | 数字 | **百度 BD-09 经纬度**，用于百度地图定位与真实步行路线 |
| `x` / `y` | 数字 | 总平面图百分比坐标（0–100），用于首页圆点落位 |
| `image` | 字符串 | 配图相对路径，如 `img/photos/p14-jiao26.jpg`；缺失时回退分类示意图 |
| `online` | 布尔 | `true` 显示，`false` 表示后台下架 |

示例（教26栋）：

```js
{
  id: "p14", name: "教26栋（信息与软件工程学院）", category: "teach",
  intro: "信息与软件工程学院办公与授课所在的新建教学楼。",
  desc: "……",
  location: "北区东部，大学生活动中心附近",
  hours: "以学院公告为准", hot: 98,
  lng: 115.878364, lat: 28.753525, x: 42.57, y: 28.67,
  image: "img/photos/p14-jiao26.jpg", online: true
}
```

### 3. 账号与留言

```js
const ACCOUNTS = [
  { username: "student", password: "123456", role: "user", name: "李同学" },
  { username: "admin",   password: "123456", role: "admin", name: "管理员" }
];
const DEFAULT_MESSAGES = [ /* placeId、username、content、time、status */ ];
```

---

## 四、核心模块代码说明

### 1. `js/store.js` —— 数据层（唯一读写 localStorage 的模块）

- **存储键**：`campus_guide_data_v2`（点位/留言/收藏）、`campus_guide_user_v1`（登录态）。
- **v1 → v2 自动迁移**：旧版缓存 `campus_guide_data_v1` 可能存在已删除的 `p4 教35栋（软件学院）` 及旧图片路径。新版 `loadState()` 读取 v1 时，**内置点位全部以最新 `BASE_PLACES` 为准**，只迁移用户自建点位、收藏与留言，并过滤掉指向 `REMOVED_IDS = new Set(["p4"])` 的孤立记录。因此用户无需手动清缓存，刷新即自动更新。
- **同版本兼容**：读取 v2 时也会过滤 `REMOVED_IDS` 并补齐新加入的内置点位。
- **主要函数**：`getPlaces(onlyOnline)`、`getPlace(id)`、`getCategory(id)`、`filterPlaces()`、`getMessages(placeId)`、`addMessage()`、`setMessageStatus()`、`deleteMessage()`、`getFavoriteIds()`、`isFavorite()`、`toggleFavorite()`、`getCurrentUser()`、`doLogin()`、`doLogout()`、`goLogin()`、`requireLogin()`、`requireAdmin()`。
- **登录态**：勾选「记住我」存 `localStorage`，否则存 `sessionStorage`；页面关闭即失效。

### 2. `js/map.js` —— 首页地图与卡片开关

- 页面加载调用 `initCampusMap(stageEl, { mode: "static" })` 渲染 `img/campus-map.jpg`，再按 `x/y` 百分比放置 15 个圆形标记按钮 `.marker`。
- `state = { category, keyword, selected, cardClosed }`：
  - `cardClosed` 是修复卡片关不掉的关键。旧代码 `closeCard()` 清空 `selected` 后，`renderMarkers()` 又自动选中第一个点位并重绘卡片，导致叉号无效；现在关闭时置 `cardClosed = true`，`renderMarkers()` 不再自动选点，只有用户点击圆点或快捷条（`selectPlace()`）才重新打开卡片。
- `scrollToMarker()`：从详情页 `index.html?focus=p16` 跳回时，将目标圆点滚动到视口中央、加 `.located` 脉冲高亮 3.2 秒，卡片显示「已定位」提示；若目标不在当前筛选类别中，自动恢复「全部」。
- 卡片按钮：「查看详情」跳 `detail.html?id=...`，「百度地图打开 ↗」调用 `baiduPlaceUrl(place)` 新窗口精确定位。

### 3. `js/baidu-map.js` —— 百度地图适配与坐标换算

| 函数 | 作用 |
|---|---|
| `gcjToBd()` / `bdToGcj()` | GCJ-02 与 BD-09 互转 |
| `xyToBd()` / `bdToXy()` | 总平面图百分比坐标与 BD-09 互转（锚点：南区图书馆） |
| `bdToMercator()` | BD-09 转百度墨卡托 BD-09MC |
| `placeToPoint()` | 优先取 `lng/lat`，缺失时由 `x/y` 反算 |
| `baiduPlaceUrl(place, zoom)` | **精确定位链接**：`https://map.baidu.com/@<BD-09MC X>,<BD-09MC Y>,17z?latlng=<纬度>,<经度>&title=...&content=...&autoOpen=true` |
| `baiduDirectionUrl(a, b)` | 真实步行路线：`https://api.map.baidu.com/direction?origin=<纬度>,<经度>&destination=<纬度>,<经度>&mode=walking&region=南昌&output=html&src=webapp.baidu.openAPIdemo` |
| `initCampusMap()` | 默认 `static` 模式；若配置 AK 可用 `baidu-sdk` 模式加载 JS API v3.0 与 `BMap.WalkingRoute` |

**为什么点位链接是 `@坐标 + latlng` 组合**：只用 `?latlng` 在部分网络下会延迟定位或退回全市视图；只用 `@BD-09MC X,Y,17z` 虽能精确落点但不显示名称标记。组合后既有精确缩放落点，又有红色图钉与地点弹窗，且**免密钥**。

**密钥配置（可选升级）**：`BAIDU_MAP_AK` 保留占位符，不内置真实 AK。需要首页/路线页内嵌百度 SDK 时，到百度地图开放平台申请「浏览器端 JavaScript API」AK，配置 Referer 白名单，把占位符替换为自己的 AK 即可。个人作业请配置白名单，商用须后端代理，勿上传真实 AK。

### 4. 其他页面脚本

- `js/list.js`：`PAGE_SIZE = 6`，类别与关键词叠加筛选、人气/名称排序、加载更多、长简介展开。
- `js/detail.js`：渲染 `place.image || cat.image` 配图与同类推荐；收藏与留言需登录（`requireLogin()`）；「在地图中定位」跳 `index.html?focus=<id>`。
- `js/route.js`：按校园主要道路节点画站内示意折线并估算步行时间；「在百度地图查看真实路线」调用 `baiduDirectionUrl()` 由百度路网规划。
- `js/login.js`：校验 `ACCOUNTS`，按 `redirect` 回跳；`need=admin` 时普通账号提示无权限。
- `js/me.js`：展示当前用户信息、收藏点位与留言记录。
- `js/admin.js`：`requireAdmin()` 守卫；表单校验名称、类别、经纬度范围（经度 115–117、纬度 28–29）；保存时按 BD-09 反算 `x/y`；支持图片下拉选择、删除点位、留言标为已处理/删除。
- `js/common.js`：内联 SVG 图标 `icon()`、`escapeHtml()` 防注入、按角色显示导航、`showToast()` 轻提示。

### 5. `css/style.css`

使用 CSS 变量统一配色（主色 `#1F6B5C` 墨绿），圆角与阴影轻量；`.marker` 圆点带名称标签与 `.located` 脉冲动画；桌面端地图卡片固定在视口右下避免长图滚出屏幕，手机端卡片改回地图下方常规流，375px 下无横向溢出。

---

## 五、楼宇配图说明

用户提供的 `相片/` 文件夹共 16 张图，已按名称匹配 9 张，压缩为长边 ≤1200px、JPG 82% 质量（总计约 1.5 MB），存放在 `img/photos/`，**网页使用英文文件名以避免 GitHub Pages 中文 URL 编码问题**。原始大图仍保留在 `相片/`，未删除。

| 点位 | 原图（`相片/`） | 网页路径（`image` 字段） |
|---|---|---|
| p1 南区图书馆 | 南图.jpg | `img/photos/p1-library.jpg` |
| p2 教25栋公共教学楼 | 教25.jpg | `img/photos/p2-jiao25.jpg` |
| p5 教40栋（轨道中心） | 轨道实训基地.jpg | `img/photos/p5-jiao40.jpg` |
| p7 北区礼堂 | 北区礼堂.png | `img/photos/p7-hall.jpg` |
| p11 南二田径场 | 南区田径场.jpg | `img/photos/p11-field.jpg` |
| p13 孔目湖 | 孔目湖.jpg | `img/photos/p13-lake.jpg` |
| p14 教26栋（信息与软件工程学院） | 教26.png | `img/photos/p14-jiao26.jpg` |
| p15 教14栋（逸夫楼） | 教14.jpg | `img/photos/p15-jiao14.jpg` |
| p16 教31栋（经管学院） | 教31.jpg | `img/photos/p16-jiao31.jpg` |

其余 6 个点位（p3 北区现代物流中心、p6 南一食堂、p8 大学生活动中心、p9 北区400m田径场、p10 文格湖、p12 文达湖）暂用对应分类的自绘 SVG 示意图。

**未匹配到现有点位的 7 张原图**：`教6.jpg`、`教8.jpg`、`林荫道1.jpg`、`林荫道2.jpg`、`校训墙.jpg`、`老楼.jpg`、`虎扑.jpg`。如需使用，可在 `data/data.js` 新增点位并填写 `image`，或在后台新增时选择对应图片。

**自己换图的方法**：
1. 把新图放到 `img/photos/`（建议横图、宽 800–1200px、几百 KB）；
2. 改 `data/data.js` 中对应点位的 `image: "img/photos/xxx.jpg"`；
3. 若希望通过后台选择，在 `admin.html` 的 `#f-image` 下拉框加一个 `<option value="img/photos/xxx.jpg">说明</option>`；
4. 刷新页面即可（v2 缓存的已有内置点位如需强制同步图片，可清一次 `localStorage.removeItem("campus_guide_data_v2")` 或在后台保存该点位）。

---

## 六、本轮修复与变更记录

1. **修复首页右下角卡片关不掉**：`js/map.js` 新增 `cardClosed` 状态，`closeCard()` 后不再被 `renderMarkers()` 自动重选第一个点位；点圆点/快捷条可重新打开卡片。
2. **删除教35栋**：从 `data/data.js` 移除 `p4`，同步修改引用教35的文案与 `index.html` 副标题（16→15 点位）；`js/store.js` 升级为 `campus_guide_data_v2` 并过滤 `REMOVED_IDS`，用户浏览器中的旧缓存会自动迁移，不再出现「教35栋（软件学院）」，同时保留自建点位、收藏与留言。
3. **配图接入**：9 张图压缩后写入 `img/photos/`，配置到 `data.js` 并加入 `admin.html` 图片选项。
4. **百度地图精确定位**（上一轮）：`baiduPlaceUrl()` 改为 `@BD-09MC X,Y,17z` + `latlng/title/content/autoOpen` 组合链接，解决打开后落不到具体位置的问题。

---

## 七、本地运行与 GitHub Pages 发布

### 本地运行

- 用 VS Code 打开 `campus-guide/` 文件夹，安装 Live Server 插件，右键 `index.html` →「Open with Live Server」；
- 或直接双击 `index.html`（`file://` 下也能运行，但不同浏览器对 `localStorage` 隔离策略不同，建议用 Live Server）。

### 发布到 GitHub Pages

1. 在 GitHub 新建公开仓库（例如 `ecjtu-campus-guide`），不要勾选初始化 README（或初始化后合并）。
2. 把本目录（`campus-guide/` 内的全部文件，含 `img/`、`data/`、`js/`、`css/`）上传到仓库根目录并提交（`main` 分支）。
3. 打开仓库 **Settings → Pages → Build and deployment**：
   - Source 选 `Deploy from a branch`；
   - Branch 选 `main`，Folder 选 `/ (root)`，点 Save。
4. 等待 1–2 分钟，打开 `https://<用户名>.github.io/<仓库名>/` 即可访问并分享。
5. 后续更新：修改本地文件后 `git add . && git commit -m "update" && git push`，Pages 会自动重新部署。

> 仓库根目录下若包含本 `README.md`，它会直接显示为 GitHub 仓库首页说明。
> 中文原图 `相片/` 与测试截图 `截图/` 已在 `.gitignore` 中排除，不会上传，减小仓库体积。

---

## 八、自动化测试记录

使用 Edge 无头浏览器 + CDP 自动化脚本对全站执行 18 项检查，**全部通过**：

| 类别 | 检查项 | 结果 |
|---|---|---|
| 缓存迁移 | v1 旧缓存（含教35）自动迁移为 v2 并清除 p4、保留自建点位 | 通过 |
| 删除点位 | 快捷条与地图不再出现教35栋 | 通过 |
| 卡片修复 | 点 × 立即关闭；等待 1.2 秒不重弹；点圆点可再打开；再次关闭有效 | 通过 |
| 定位 | `index.html?focus=p16` 滚动居中、脉冲高亮、显示「已定位」 | 通过 |
| 图片 | 15 个详情页主图与推荐图、列表页全部卡片图片均加载成功 | 通过 |
| 用户功能 | 收藏生效且去重、留言提交成功 | 通过 |
| 权限 | 游客访问后台跳登录页；管理员可进入且图片选项完整 | 通过 |
| 响应式 | 375px 移动视口下首页/列表/详情/路线无横向溢出 | 通过 |
| 稳定性 | 无业务 JS 报错、无 4xx 或资源加载失败 | 通过 |

---

## 九、接口来源与安全说明

- 百度地图首页：`https://map.baidu.com/`；开放平台：`https://lbsyun.baidu.com/`
- 点位精确定位：`https://map.baidu.com/@<BD-09MC X>,<BD-09MC Y>,17z?latlng=<纬度>,<经度>&title=...&content=...&autoOpen=true`
- 步行路线：`https://api.map.baidu.com/direction?origin=<纬度>,<经度>&destination=<纬度>,<经度>&mode=walking&region=南昌&output=html&src=webapp.baidu.openAPIdemo`
- 可选 JS API v3.0：`https://api.map.baidu.com/api?v=3.0&ak=<自己的AK>`
- 坐标拾取器：`https://lbsyun.baidu.com/index.php?title=coordinate`
- 底图与步行路线服务版权归百度并遵守其服务条款；分类插图与界面图标为自绘 SVG，字体为操作系统自带字体。
