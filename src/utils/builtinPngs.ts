import type { AttachedAsset } from '../types/campaign';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function createPhoneFrontPng(primary: string, accent: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Titanium frame
  drawRoundedRect(ctx, 70, 30, 340, 700, 56);
  ctx.fillStyle = '#141821';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.stroke();

  // Display gradient
  drawRoundedRect(ctx, 88, 48, 304, 664, 42);
  const grad = ctx.createLinearGradient(88, 48, 392, 712);
  grad.addColorStop(0, primary);
  grad.addColorStop(1, accent);
  ctx.fillStyle = grad;
  ctx.fill();

  // Dynamic notch
  drawRoundedRect(ctx, 192, 66, 96, 24, 12);
  ctx.fillStyle = '#090B10';
  ctx.fill();

  // Subtle screen glass highlights
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  drawRoundedRect(ctx, 114, 160, 252, 130, 22);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px sans-serif';
  ctx.fillText('AeroPhone X1', 142, 218);
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '500 17px sans-serif';
  ctx.fillText('120Hz LTPO · 48MP RAW', 142, 248);

  // Camera & telemetry bars
  ctx.fillStyle = 'rgba(10,12,18,0.45)';
  drawRoundedRect(ctx, 114, 318, 252, 86, 20);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(154, 361, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(190, 348, 136, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(190, 368, 92, 8);

  // Bottom bar
  drawRoundedRect(ctx, 190, 688, 100, 6, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();

  return canvas.toDataURL('image/png');
}

function createPhoneBackCameraPng(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Matte glass back
  drawRoundedRect(ctx, 70, 30, 340, 700, 56);
  const bodyGrad = ctx.createLinearGradient(70, 30, 410, 730);
  bodyGrad.addColorStop(0, '#E2E8F0');
  bodyGrad.addColorStop(1, '#94A3B8');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Camera plateau
  drawRoundedRect(ctx, 100, 62, 180, 190, 36);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.stroke();

  const lenses = [
    { x: 150, y: 112 },
    { x: 150, y: 202 },
    { x: 230, y: 157 },
  ];
  for (const lens of lenses) {
    ctx.beginPath();
    ctx.arc(lens.x, lens.y, 33, 0, Math.PI * 2);
    ctx.fillStyle = '#090D16';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#64748B';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(lens.x, lens.y, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(lens.x - 6, lens.y - 6, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#93C5FD';
    ctx.fill();
  }

  // Flash
  ctx.beginPath();
  ctx.arc(230, 102, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#FEF08A';
  ctx.fill();

  return canvas.toDataURL('image/png');
}

function createEarbudsObjectPng(accent: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 260;
  canvas.height = 260;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Sleek charging pod
  drawRoundedRect(ctx, 42, 54, 176, 152, 58);
  ctx.fillStyle = '#18181B';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.stroke();

  // Lid seam
  ctx.beginPath();
  ctx.moveTo(46, 116);
  ctx.lineTo(214, 116);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // LED indicator
  ctx.beginPath();
  ctx.arc(130, 146, 8, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();

  return canvas.toDataURL('image/png');
}

function createOrderChipObjectPng(accent: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  drawRoundedRect(ctx, 16, 26, 248, 88, 22);
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(60, 70, 18, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 20px sans-serif';
  ctx.fillText('24h Express', 94, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '500 15px sans-serif';
  ctx.fillText('Verified Dispatch', 94, 88);

  return canvas.toDataURL('image/png');
}

export function createStarterAssets(primary = '#0077FF', accent = '#22FF66'): AttachedAsset[] {
  if (typeof document === 'undefined') return [];

  const phoneFront = createPhoneFrontPng(primary, accent);
  const phoneBack = createPhoneBackCameraPng();
  const earbuds = createEarbudsObjectPng(accent);
  const expressChip = createOrderChipObjectPng(accent);

  const list: AttachedAsset[] = [];
  if (phoneFront) {
    list.push({
      id: 'starter-phone-front',
      name: 'aerophone-front.png',
      kind: 'product',
      dataUrl: phoneFront,
      blurBackground: true,
      blurRadius: 28,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    });
  }
  if (phoneBack) {
    list.push({
      id: 'starter-phone-camera',
      name: 'aerophone-camera.png',
      kind: 'product',
      dataUrl: phoneBack,
      blurBackground: true,
      blurRadius: 32,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    });
  }
  if (earbuds) {
    list.push({
      id: 'starter-earbuds-obj',
      name: 'studio-buds.png',
      kind: 'object',
      dataUrl: earbuds,
      blurBackground: false,
      blurRadius: 12,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    });
  }
  if (expressChip) {
    list.push({
      id: 'starter-express-obj',
      name: 'express-badge.png',
      kind: 'object',
      dataUrl: expressChip,
      blurBackground: false,
      blurRadius: 12,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    });
  }

  return list;
}
