import type { MyBookingDto } from '../api/types';

// Lazy-load the PDF writer only when the customer requests a pass.
export async function downloadTicket(booking: MyBookingDto) {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  pdf.setTitle('EVENTORA ticket ' + booking.id);
  const page = pdf.addPage([540, 348]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const dark = rgb(0.09, 0.1, 0.08);
  const amber = rgb(1, 0.74, 0.25);
  const white = rgb(1, 1, 1);
  page.drawRectangle({ width: 540, height: 348, color: dark });
  page.drawRectangle({ width: 540, height: 8, color: amber });
  const line = (text: string, x: number, y: number, size: number, color = white) =>
    page.drawText(text, { x, y, size, color, font: bold });
  line('EVENTORA.', 28, 303, 22, amber);
  line('ADMISSION PASS', 410, 308, 10);
  // Canvas uses the browser's script shaping and fallback fonts for multilingual names.
  const canvas = document.createElement('canvas');
  canvas.width = 1452;
  canvas.height = 246;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot render ticket');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 78px sans-serif';
  ctx.fillText(booking.event.name, 0, 90, canvas.width);
  ctx.font = '48px sans-serif';
  ctx.fillText(booking.event.venue, 0, 195, canvas.width);
  const title = await pdf.embedPng(canvas.toDataURL());
  page.drawImage(title, { x: 28, y: 192, width: 484, height: 82 });
  line('START (UTC)', 28, 162, 10, amber);
  line('TICKETS', 280, 162, 10, amber);
  line('TOTAL', 386, 162, 10, amber);
  line(new Date(booking.event.startsAt).toISOString().slice(0, 16).replace('T', ' '), 28, 139, 15);
  line(String(booking.tickets), 280, 139, 15);
  line('INR ' + booking.totalPrice.toFixed(2), 386, 139, 13);
  page.drawLine({ start: { x: 28, y: 115 }, end: { x: 512, y: 115 }, color: amber, dashArray: [4, 4] });
  line('BOOKING REFERENCE', 28, 88, 10, amber);
  line(booking.id, 28, 65, 14);
  line('Check live booking status at entry. Cancelled passes are invalid.', 28, 29, 10);
  const bytes = await pdf.save();
  if (Date.parse(booking.event.startsAt) <= Date.now()) throw new Error('Event started');
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'EVENTORA-' + booking.id + '.pdf';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
