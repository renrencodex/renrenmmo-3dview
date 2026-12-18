/** 按画幅调整取景。保留旋转与平移，避免竖屏截掉两侧矿床或村屋旁的铁匠摊。 */
export function createIsleFraming(controls) {
  const camera = controls.object;
  let factor = 1;
  let distance = 0;
  let lastDistance = 0;
  return (place, reset = false) => {
    const current = controls.getDistance();
    // 横竖屏切换时新距离可能被 OrbitControls 钳制。只有用户主动缩放才覆盖原构图，
    // 转回原来的画幅时仍能找回之前放大的细节。
    if (reset) distance = current;
    else if (Math.abs(current - lastDistance) > 1e-6) distance = current / factor;
    const minAspect = place === '村屋灯火' ? 1.34 : place === '两岸矿脉' ? 1.04 : .66;
    factor = Math.max(1, minAspect / camera.aspect);
    camera.position.sub(controls.target).setLength(distance * factor).add(controls.target);
    controls.update();
    lastDistance = controls.getDistance();
  };
}
