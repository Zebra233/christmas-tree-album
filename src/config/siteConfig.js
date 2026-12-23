/**
 * 统一个性化配置文件
 * 你只需修改此文件中的内容（以及替换 public/photos/ 里的照片），
 * 即可快速定制属于你和女朋友的 3D 圣诞树相册。
 */
export const siteConfig = {
  // 页面顶部与贺卡导出的标题文案
  title: '我们的圣诞星光',
  subtitle: 'MERRY CHRISTMAS · EVERY WINTER WITH YOU',
  lightButtonText: '点亮我们的圣诞树',
  lightHintText: '也可以直接点击树顶的星星',

  // 导出高清贺卡底部署名
  snapshotFooter: '圣诞快乐 · 愿往后每个冬天都与你相拥',

  // 树下主礼物盒展开的圣诞情书
  letter: {
    salutation: '亲爱的你：',
    paragraphs: [
      '冬天总是让人特别想念温暖的东西，比如热可可、亮着暖灯的街角，还有牵着你的手走过人群时的安心。',
      '这一年里我们一起拍下了好多闪闪发光的瞬间。我想，如果能把这些回忆亲手挂在一棵永远不会凋谢的圣诞树上，每当你想起我的时候，点开它，就像又回到那些有雪、有灯、有笑声的夜晚。',
      '谢谢你出现在我的生命里，让原本普通的四季都有了期待。往后的每一个圣诞节，我都想和你一起看雪、拆礼物、再多挂几张属于我们的新照片。',
    ],
    closing: '圣诞快乐，永远喜欢你',
    signature: '爱你的我',
    date: '2026 年 12 月 25 日',
  },

  // 音乐配置
  // mode 可选: 'musicbox' (内置八音盒) | 'mp3' (本地音频) | 'apple_music' (Apple Music 嵌入播放器)
  audio: {
    defaultMode: 'musicbox',
    // 若想使用自己的 mp3，将文件放到 public/audio/bgm.mp3 并取消下一行注释或填写路径
    mp3Url: '',
    mp3Title: '我们的圣诞歌',
    // 若想接入 Apple Music，粘贴任意歌曲或歌单分享链接（例如 https://music.apple.com/cn/album/...）
    // 说明：未登录 Apple Music 的访客将播放 30 秒试听，且跨域限制下灯光改为柔和呼吸律动
    appleMusicUrl: '',
    appleMusicTitle: 'Apple Music 精选',
  },

  // 三套灯光氛围主题
  themes: {
    warm: {
      id: 'warm',
      label: '暖金经典',
      swatch: '#ffd27d',
      skyTop: '#050b18',
      skyMid: '#0d1d3a',
      skyBottom: '#1c2b48',
      fogColor: '#0e1a32',
      lightWarm: '#ffd27d',
      lightSecondary: '#ff9d5c',
      starColor: '#ffe7a3',
      starGlow: '#ffbc54',
      ambientColor: '#4c618a',
      rimColor: '#90b4f2',
      treeGlow: '#ffd485',
      baubleColors: ['#a62634', '#d9a441', '#f3e5c8', '#7d1e2b', '#c99338'],
      accentRgb: '255, 210, 125',
    },
    aurora: {
      id: 'aurora',
      label: '冰蓝极光',
      swatch: '#7ae7d6',
      skyTop: '#040914',
      skyMid: '#081f30',
      skyBottom: '#103445',
      fogColor: '#081d2c',
      lightWarm: '#d6f4ff',
      lightSecondary: '#6de5d3',
      starColor: '#e6fbff',
      starGlow: '#6cd9f0',
      ambientColor: '#3f6e8a',
      rimColor: '#7be8db',
      treeGlow: '#8cece0',
      baubleColors: ['#5bc0be', '#e0f2fe', '#94b9d8', '#3c6e8f', '#c9e8ff'],
      accentRgb: '122, 231, 214',
    },
    berry: {
      id: 'berry',
      label: '莓果暖红',
      swatch: '#ff7582',
      skyTop: '#120612',
      skyMid: '#241022',
      skyBottom: '#3a1829',
      fogColor: '#1f0e1c',
      lightWarm: '#ffc88c',
      lightSecondary: '#ff667a',
      starColor: '#ffe0b5',
      starGlow: '#ff7e82',
      ambientColor: '#7a4b61',
      rimColor: '#ff9ea8',
      treeGlow: '#ff9e85',
      baubleColors: ['#c83349', '#e5a967', '#f7dce0', '#8f1d32', '#ff8c94'],
      accentRgb: '255, 117, 130',
    },
  },
};
