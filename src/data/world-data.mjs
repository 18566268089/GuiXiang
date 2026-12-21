// 只维护回村篇使用的日历和角色初值。
export const world = {
  seasons: ['春', '夏', '秋', '冬'], seasonDays: 3, fairDay: 2,
  opening: { energy: 100, mood: 75 },
  maxMood: 100, nightlyRecovery: 5, journalLimit: 360,
}

export const seasons = {
  春: { weather: '晴晴晴晴阴阴雨雨雨雨', fair: { title: '纸鸢会' } },
  夏: { weather: '晴晴晴晴晴晴阴雨雨雨', fair: { title: '露天电影' } },
  秋: { weather: '晴晴晴晴晴晴阴阴阴雨', fair: { title: '长桌宴' } },
  冬: { weather: '晴晴晴阴阴阴雨雨雪雪', fair: { title: '迎春灯市' } },
}
