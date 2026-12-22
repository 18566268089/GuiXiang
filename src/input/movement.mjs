// 在室内外都允许摇杆与方向键组合，斜走时不增加速度。
export function movement(keys,vector){
  const x=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))+vector.x
  const y=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'))+vector.y
  const length=Math.max(1,Math.hypot(x,y))
  return {x:x/length,y:y/length}
}
