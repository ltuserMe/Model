/**
 * 计算网格布局位置
 * @param index 模型索引
 * @param columns 列数，默认 3
 * @param spacing 间距（米），默认 5
 * @returns [x, y, z] 位置
 */
export function calculateGridPosition(
  index: number,
  columns: number = 3,
  spacing: number = 5
): [number, number, number] {
  const row = Math.floor(index / columns)
  const col = index % columns
  
  // 居中排列
  const totalWidth = (columns - 1) * spacing
  const x = (col - (columns - 1) / 2) * spacing
  const z = row * spacing
  
  return [x, 0, z]
}

