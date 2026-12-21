export const jobs = {
  repair: {
    place: '老屋 · 窗前',
    steps: ['board', 'board', 'board', 'tie'],
    result: ['风停在了窗外', '今晚能安心睡一觉了。']
  }
}

// 鼠标和触屏共用案面。键盘辅助每次只完成当前这件事。
export const directions = {
  board: {
    title: '补好窗板', action: '嵌一块', sound: 'wood',
    tip: '把窗台上的木板拖进上方的缺口。',
    help: '从下面的木板按住往上拖，到虚线框里松手。'
  },
  tie: {
    title: '拉紧藤条', action: '系紧', sound: 'letter',
    tip: '按住藤条的结，顺着箭头往下拉。',
    help: '按住窗板中间的藤结，向下划到窗台。'
  }
}
