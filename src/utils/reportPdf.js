export async function waitForReportPages(stack) {
  if (!stack) throw new Error('Report preview is unavailable.');
  await document.fonts?.ready;
  for (let frame = 0; frame < 600; frame++) {
    const state = stack.dataset.paginationState;
    if (!stack.isConnected) throw new Error('Report preview was closed.');
    if (state === 'ready') {
      const pages = Array.from(stack.querySelectorAll('.report-paper'));
      await Promise.all(Array.from(stack.querySelectorAll('img'), image => image.decode()));
      if (stack.isConnected && stack.dataset.paginationState === 'ready' && pages.every(page => stack.contains(page))) return pages;
      continue;
    }
    if (state === 'overflow') throw new Error('A report row exceeds the available page space.');
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  throw new Error('Report pagination did not finish.');
}

const REPORT_PDF_CAPTURE_SCALE = 3; // A4 at roughly 300 DPI for sharp print/PDF output.

export async function createReportPdf(stack) {
  const sheets = await waitForReportPages(stack);
  if (!sheets.length) throw new Error('The report has no pages.');
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  for (const [index, sheet] of sheets.entries()) {
    if (!stack.isConnected || !stack.contains(sheet) || stack.dataset.paginationState !== 'ready') {
      throw new Error('Report layout changed during export. Please retry.');
    }
    const canvas = await html2canvas(sheet, {
      scale: REPORT_PDF_CAPTURE_SCALE,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      // Capture the complete A4 sheet even on a narrow or scrolled screen.
      width: sheet.offsetWidth,
      height: sheet.offsetHeight,
      scrollX: 0,
      scrollY: 0,
    });
    if (!canvas.width || !canvas.height) throw new Error('Report page capture is empty.');
    if (!stack.isConnected || !stack.contains(sheet) || stack.dataset.paginationState !== 'ready') {
      throw new Error('Report layout changed during export. Please retry.');
    }
    if (Math.abs(canvas.width / canvas.height - width / height) > 0.005) {
      throw new Error('Report page is not A4. Please reopen the preview and retry.');
    }
    if (index > 0) pdf.addPage();
    // PNG avoids JPEG compression artifacts around small report text, barcodes,
    // signatures, and fine letterhead lines while keeping file size reasonable.
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, width, height, undefined, 'FAST');
    canvas.width = 0;
    canvas.height = 0;
  }
  return pdf.output('blob');
}

// Browsers allow navigator.share() only for a few seconds after the click, so a report
// that takes longer to render is refused. The finished PDF is then downloaded instead.
export async function shareOrDownloadPdf(pdf, fileName, title) {
  const file = new File([pdf], fileName, { type: 'application/pdf' });
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
      console.warn('PDF share was refused, downloading instead:', error);
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'downloaded';
}
