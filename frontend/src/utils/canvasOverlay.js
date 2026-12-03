export function getRenderedMediaRect(stageEl, mediaEl, mediaW, mediaH) {
  if (!stageEl) return { x: 0, y: 0, width: 0, height: 0 };
  const stageW = stageEl.clientWidth;
  const stageH = stageEl.clientHeight;

  if (!mediaEl || !mediaW || !mediaH || !stageW || !stageH) {
    return { x: 0, y: 0, width: stageW, height: stageH };
  }

  const scale = Math.min(stageW / mediaW, stageH / mediaH);
  const width = mediaW * scale;
  const height = mediaH * scale;
  const x = (stageW - width) / 2;
  const y = (stageH - height) / 2;

  return { x, y, width, height };
}

export function boxToPixels(box2d, rect) {
  const [ymin, xmin, ymax, xmax] = box2d;
  const x = rect.x + (xmin / 1000) * rect.width;
  const y = rect.y + (ymin / 1000) * rect.height;
  const w = ((xmax - xmin) / 1000) * rect.width;
  const h = ((ymax - ymin) / 1000) * rect.height;
  return { x, y, w, h };
}

function drawCornerTicks(ctx, x, y, w, h, tick) {
  ctx.beginPath();
  ctx.moveTo(x, y + tick);
  ctx.lineTo(x, y);
  ctx.lineTo(x + tick, y);
  ctx.moveTo(x + w - tick, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + tick);
  ctx.moveTo(x + w, y + h - tick);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w - tick, y + h);
  ctx.moveTo(x + tick, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + h - tick);
  ctx.stroke();
}

export function drawBoxesOnContext(ctx, clauses, rect, activeIdx, fontScale = 1) {
  clauses.forEach((clause, idx) => {
    if (!Array.isArray(clause.box_2d) || clause.box_2d.length !== 4) return;

    const { x, y, w, h } = boxToPixels(clause.box_2d, rect);
    const isCritical = clause.severity === 'critical';
    const isActive = idx === activeIdx;

    const strokeColor = isCritical ? '#ff3b30' : '#ffb020';
    const fillColor = isCritical
      ? isActive
        ? 'rgba(255, 59, 48, 0.24)'
        : 'rgba(255, 59, 48, 0.12)'
      : isActive
        ? 'rgba(255, 176, 32, 0.24)'
        : 'rgba(255, 176, 32, 0.12)';

    ctx.save();
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = (isActive ? 3 : 1.75) * fontScale;
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = isActive ? 18 : 10;
    ctx.strokeRect(x, y, w, h);

    ctx.shadowBlur = 0;
    ctx.lineWidth = 3 * fontScale;
    const tick = Math.min(14 * fontScale, w * 0.2, h * 0.25);
    drawCornerTicks(ctx, x, y, w, h, tick);

    const label = `#${idx + 1} ${clause.category || 'TRAP'}`;
    const fontSize = Math.round(11 * fontScale);
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const textW = ctx.measureText(label).width;
    const pillW = textW + 14 * fontScale;
    const pillH = 20 * fontScale;
    const pillX = Math.max(4, x);
    const pillY = y - pillH - 4 < 4 ? y + 4 : y - pillH - 4;

    ctx.fillStyle = strokeColor;
    ctx.fillRect(pillX, pillY, pillW, pillH);

    ctx.fillStyle = '#08090c';
    ctx.fillText(label, pillX + 7 * fontScale, pillY + 14 * fontScale);
    ctx.restore();
  });
}

export function findClauseAtPoint(clauses, rect, px, py) {
  for (let i = clauses.length - 1; i >= 0; i--) {
    const box = clauses[i].box_2d;
    if (!box) continue;
    const { x, y, w, h } = boxToPixels(box, rect);
    if (px >= x && px <= x + w && py >= y && py <= y + h) {
      return i;
    }
  }
  return -1;
}
