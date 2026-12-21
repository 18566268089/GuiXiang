// 制作 castFaces.webp 和显示头像共用行序。每格正方形，按说话人取图。
export const portraitColumns=4
export const portraitNames=[
  '陈川','司机','收菜人','村长',
  '许知书','五金铺师傅','裁缝','船工',
  '货栈小哥','书摊摊主','茶摊阿伯','我'
]
const rows=portraitNames.length/portraitColumns

export function portraitStyle(name){
  const i=portraitNames.indexOf(name)
  if(i<0)return ''
  const x=i%portraitColumns*100/(portraitColumns-1)
  const y=Math.floor(i/portraitColumns)*100/(rows-1)
  return `background-image:var(--castFaces);background-size:${portraitColumns*100}% ${rows*100}%;background-position:${x}% ${y}%;background-repeat:no-repeat;background-clip:padding-box`
}
