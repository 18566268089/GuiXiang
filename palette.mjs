// 暖色绘本 · 不同材质按明度取色，保留局部色差与笔触。
// 五个锚点从背光到亮面。原色权重越高，细节里的色彩对比越强。
function ramp(weight, ...stops) {
  const colors = new Float32Array(256 * 3)
  for (let level = 0; level <= 255; level++) {
    const pos = level / 255 * (stops.length - 1)
    const low = Math.min(Math.floor(pos), stops.length - 2)
    const k = pos - low
    for (let i = 0; i < 3; i++) {
      const channel = n => (stops[n] >> (16 - i * 8)) & 255
      colors[level * 3 + i] = (1 - weight) * (channel(low) * (1 - k) + channel(low + 1) * k)
    }
  }
  return {weight, colors}
}

const grass = ramp(.06, 0x394d44, 0x6d835d, 0x97a778, 0xbcc995, 0xeee5b5)
const path = ramp(.10, 0x655142, 0x947761, 0xc1a782, 0xead2aa, 0xffefd2)
const river = ramp(.12, 0x314f51, 0x527875, 0x7fa8a4, 0xa9c9bf, 0xe5ebd7)
const floor = ramp(.21, 0x493b34, 0x785644, 0xb28a69, 0xdbb88d, 0xf9e3b9)
const materials = [grass, path, river, floor]
const leaf = ramp(.10, 0x273e38, 0x506851, 0x829463, 0xb7bf81, 0xf9e5a7)
const blossom = ramp(.14, 0x573b3a, 0xab6964, 0xe49b97, 0xf9c9bc, 0xfff2dc)
const timber = ramp(.34, 0x372e30, 0x705345, 0xac8669, 0xdab98c, 0xfbe5ba)
const ink = ramp(.50, 0x302e32, 0x615750, 0x9f9383, 0xd6c8af, 0xfff5dc)
const snow = ramp(.50, 0x313d43, 0x515d63, 0x8f9997, 0xc4cec8, 0xfffaef)
const harvest = ramp(.71, 0x2a3232, 0x595349, 0x928975, 0xd1c09e, 0xfff3dc)

// 图集加载时只执行一次。纸面配色不参与人物、天气、提示和文字的绘制。
export function shadeAtlas(name, pixels, width, height) {
  const trees = name === 'trees' || name === 'falltrees'
  const paper = name === 'snowtrees' ? snow : name === 'crops' ? harvest : ink
  for (let y = 0, i = 0; y < height; y++) {
    const row = y < height / 2 ? 0 : 2
    for (let x = 0; x < width; x++, i += 4) {
      if (!pixels[i + 3]) continue
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
      const l = ((54 * r + 183 * g + 19 * b) >> 8) * 3
      let brush = paper
      if (name === 'materials') {
        brush = materials[row + Number(x >= width / 2)]
      } else if (trees) {
        if (name === 'trees' && row === 0 && x > width / 3 && x < width * 2 / 3 && r > g + 12 && b > g - 23) brush = blossom
        else if (g > r * .91 && g >= b) brush = leaf
        else brush = timber
      }
      const {colors, weight} = brush
      pixels[i] = colors[l] + weight * r
      pixels[i + 1] = colors[l + 1] + weight * g
      pixels[i + 2] = colors[l + 2] + weight * b
    }
  }
}

export function paintedAtlas(name, source) {
  const tile = document.createElement('canvas')
  const w = tile.width = source.naturalWidth, h = tile.height = source.naturalHeight
  const c = tile.getContext('2d', {willReadFrequently:true})
  c.drawImage(source, 0, 0)
  const frame = c.getImageData(0, 0, w, h)
  shadeAtlas(name, frame.data, w, h)
  c.putImageData(frame, 0, 0)
  return tile
}
