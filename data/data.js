/* 静态种子数据：分类、地点、账号、初始留言（共 15 个真实点位）。
   首页直接使用《华东交通大学总平面图》与 x / y 百分比坐标；
   lng / lat 为百度 BD-09 坐标，供百度地图单点查看、真实步行路线与可选 AK 升级模式使用；
   image 为楼宇配图路径（img/photos/ 下为「相片」文件夹压缩版，未配图的点位沿用自绘 SVG 示意图）。
   接口来源与密钥配置办法见 js/baidu-map.js 顶部注释与报告第八节。 */

const CATEGORIES = [
  { id: "teach", name: "教学楼宇", icon: "school", color: "#1F6B5C", image: "img/teach.svg" },
  { id: "life", name: "生活服务", icon: "bowl", color: "#C97845", image: "img/life.svg" },
  { id: "sport", name: "运动景点", icon: "flag", color: "#5B6B73", image: "img/sport.svg" }
];

const BASE_PLACES = [
  {
    id: "p1", name: "南区图书馆", category: "teach",
    intro: "南区中心的图书馆，自习与借书的主要去处。",
    desc: "位于南区中部、南一田径场西侧，是南区学生日常自习与查阅资料的核心建筑。具体开放时间以馆内公告为准。",
    location: "南区中部，教14栋逸夫楼东南侧",
    hours: "以馆内公告为准", hot: 96, lng: 115.876014, lat: 28.742437, x: 28.8, y: 68.93, image: "img/photos/p1-library.jpg", online: true
  },
  {
    id: "p2", name: "教25栋公共教学楼", category: "teach",
    intro: "南区公共课教室集中的教学楼。",
    desc: "位于南区偏北、文达湖东南方向，承担较多公共基础课与合班课。新生找教室可先对照总平面图上的「教25栋」位置。",
    location: "南区北部，教15栋音乐厅东侧",
    hours: "以教学楼公告为准", hot: 90, lng: 115.875317, lat: 28.744451, x: 24.75, y: 61.58, image: "img/photos/p2-jiao25.jpg", online: true
  },
  {
    id: "p3", name: "北区现代物流中心", category: "teach",
    intro: "北区靠近双港东大街的教学与实训建筑。",
    desc: "位于北区南部、双港东大街北侧，紧邻北区正门，从北区校门进来后很快能找到，适合作为北区行程的起点。",
    location: "北区南部，北区正门东侧",
    hours: "以楼内公告为准", hot: 72, lng: 115.876347, lat: 28.749767, x: 30.79, y: 42.27, image: "img/teach.svg", online: true
  },
  {
    id: "p5", name: "教40栋（轨道中心）", category: "teach",
    intro: "北区东北部的实验与实训楼，靠近大学生活动中心。",
    desc: "位于北区东侧、教38栋与教39栋北侧，邻近北区400m田径场和大学生活动中心，可与北区运动景点串成一条参观路线。",
    location: "北区东部，大学生活动中心西南侧",
    hours: "以楼内公告为准", hot: 66, lng: 115.877601, lat: 28.754388, x: 38.13, y: 25.5, image: "img/photos/p5-jiao40.jpg", online: true
  },
  {
    id: "p6", name: "南一食堂", category: "life",
    intro: "南区东侧的学生食堂，靠近南一田径场与公寓区。",
    desc: "位于南一田径场东北侧、学生公寓区西侧，是南区用餐与课后补给常用的地点。各窗口营业时段请以食堂现场公示为准。",
    location: "南区东部，南一田径场东北侧",
    hours: "以食堂公示为准", hot: 95, lng: 115.879984, lat: 28.742928, x: 51.97, y: 67.29, image: "img/life.svg", online: true
  },
  {
    id: "p7", name: "北区礼堂", category: "life",
    intro: "北区大型活动与集会场所，位于北区中央绿地旁。",
    desc: "位于北区中心绿地北缘，是讲座、演出等集体活动常用场地。周边树荫多，从北区正门沿天佑路向北步行即可到达。",
    location: "北区中部，绿地北侧",
    hours: "按活动安排开放", hot: 70, lng: 115.876037, lat: 28.751598, x: 28.99, y: 35.6, image: "img/photos/p7-hall.jpg", online: true
  },
  {
    id: "p8", name: "大学生活动中心", category: "life",
    intro: "北区东部的学生活动与社团办公地点。",
    desc: "图上标注为「大学生活动中心（三楼）」，位于北区东侧、教40栋东北方向，靠近学生公寓区与北区东门。",
    location: "北区东南侧，学生公寓西侧",
    hours: "以中心公告为准", hot: 76, lng: 115.879131, lat: 28.754036, x: 47.06, y: 26.84, image: "img/life.svg", online: true
  },
  {
    id: "p9", name: "北区400m田径场", category: "sport",
    intro: "北区标准田径场，旁边还有网球场与篮球场。",
    desc: "位于北区北部中央，西邻文格湖，东侧是投掷场与球场区，是晨跑、体育课和运动会的主要场地。",
    location: "北区北部，文格湖东侧",
    hours: "以现场管理公告为准", hot: 88, lng: 115.875931, lat: 28.756454, x: 28.4, y: 17.93, image: "img/sport.svg", online: true
  },
  {
    id: "p10", name: "文格湖", category: "sport",
    intro: "北区西北角的湖景，靠近北区田径场。",
    desc: "位于北区西北侧、北区400m田径场西边，湖岸有步道，是课后散步和拍照的常见去处。请注意临水安全。",
    location: "北区西北部，天佑路西侧",
    hours: "全天开放（户外）", hot: 64, lng: 115.874051, lat: 28.757786, x: 17.44, y: 13.03, image: "img/sport.svg", online: true
  },
  {
    id: "p11", name: "南二田径场", category: "sport",
    intro: "南区西南部的400m田径场，旁边是球场区。",
    desc: "位于南区西南部、学生公寓区东侧，北面靠近教14栋逸夫楼，南面紧邻篮球场和网球场，运动氛围浓。",
    location: "南区西南部，学生公寓东侧",
    hours: "以现场管理公告为准", hot: 82, lng: 115.875390, lat: 28.740472, x: 25.15, y: 76.06, image: "img/photos/p11-field.jpg", online: true
  },
  {
    id: "p12", name: "文达湖", category: "sport",
    intro: "南区正门旁的景观湖，跨双港东大街就能看见。",
    desc: "位于南区北部、南区正门东侧，湖边有专家楼和步道，从南区正门进校第一眼就能看到，是从北校区到南校区的地标。",
    location: "南区北部，南区正门东侧",
    hours: "全天开放（户外）", hot: 78, lng: 115.875869, lat: 28.747639, x: 27.99, y: 50.0, image: "img/sport.svg", online: true
  },
  {
    id: "p13", name: "孔目湖", category: "sport",
    intro: "校园东南侧的大湖，华东交大的标志性水景。",
    desc: "位于校园东南部、南一田径场与南二田径场东南方向，是总平面图上面积最大的水体，湖岸有环湖步道与绿地。",
    location: "校园东南部，英雄大桥北侧",
    hours: "全天开放（户外）", hot: 91, lng: 115.883526, lat: 28.737076, x: 72.62, y: 88.75, image: "img/photos/p13-lake.jpg", online: true
  },
  {
    id: "p14", name: "教26栋（信息与软件工程学院）", category: "teach",
    intro: "信息与软件工程学院办公与授课所在的新建教学楼。",
    desc: "信息与软件工程学院现位于北区教26栋（学院官方通知中的「北区教26栋」）。该楼为近年新建，2021 版《华东交通大学总平面图》尚未标注，因此在线百度地图按 BD-09 精确定位，备用总平面图上显示由公开 POI 反算的近似位置。",
    location: "北区东部，大学生活动中心附近",
    hours: "以学院公告为准", hot: 98, lng: 115.878364, lat: 28.753525, x: 42.57, y: 28.67, image: "img/photos/p14-jiao26.jpg", online: true
  },
  {
    id: "p15", name: "教14栋（逸夫楼）", category: "teach",
    intro: "南区西部教学楼，紧邻灵泊湖与南区图书馆。",
    desc: "位于南区西部、南区图书馆西南侧，楼旁是灵泊湖，是南区常用教学楼之一；从南区正门沿校内道路向西步行可达。",
    location: "南区西部，南区图书馆西南侧",
    hours: "以楼内公告为准", hot: 80, lng: 115.873963, lat: 28.741346, x: 16.84, y: 72.84, image: "img/photos/p15-jiao14.jpg", online: true
  },
  {
    id: "p16", name: "教31栋（经管学院）", category: "teach",
    intro: "北区南部的经管学院教学楼，靠近北区正门。",
    desc: "位于北区南部、天佑路西侧，与教32栋（马克思主义学院）相邻，从北区正门进校沿天佑路向北步行即可到达。",
    location: "北区南部，天佑路西侧",
    hours: "以学院公告为准", hot: 84, lng: 115.873349, lat: 28.750310, x: 13.31, y: 40.21, image: "img/photos/p16-jiao31.jpg", online: true
  }
];

/* 演示账号：密码统一 123456（提交报告时密码写 XXXXXX） */
const ACCOUNTS = [
  { username: "student", password: "123456", role: "user", name: "李同学" },
  { username: "admin", password: "123456", role: "admin", name: "管理员" }
];

const DEFAULT_MESSAGES = [
  { id: "m1", placeId: "p14", username: "student", content: "信息与软件工程学院在北区教26栋，找学院办公室别走错楼。", time: "2026-12-18 11:25", status: "done" },
  { id: "m2", placeId: "p6", username: "student", content: "南一食堂中午人多，建议错峰去。", time: "2026-12-20 12:05", status: "pending" }
];
