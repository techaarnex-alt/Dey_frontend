import { isInterpretation } from './interpretations.js';
import { interpretationCursor } from './interpretationPagination.js';
const id = (value) => String(value?.$oid ?? value ?? '');
import { widalGroupForRows, widalResultFromRows } from './widalResult.js';
import { publishedRows, hasReportableResult, usesResultBasedVisibility } from './reportVisibility.js';
import { annotateReportRows, headingsAt } from './reportHeadings.js';


export function groupReportRows(report, testGroups) {
  const sections = (report.bookedServices || []).filter((service) => id(service.serviceId)).map((service) => ({
    id: id(service.serviceId),
    department: service.categoryName || '',
    title: service.name || 'Investigation',
    service,
    rows: [],
  }));
  const byService = new Map(sections.map((section) => [section.id, section]));
  const unresolved = { id: null, department: '', title: 'Investigation', rows: [] };
  publishedRows(report).forEach((row, index) => {
    let section = byService.get(id(row.bookedServiceId));
    if (!section && !id(row.bookedServiceId) && id(row.bookableTestId) && id(row.parameterDefId)) {
      const matches = sections.filter(({ service }) => id(service.bookableTestId) === id(row.bookableTestId) &&
        (service.parameterDefIds || []).some((parameter) => id(parameter) === id(row.parameterDefId)));
      if (matches.length === 1) [section] = matches;
    }
    (section || unresolved).rows.push({ row, key: id(row.reportItemId) || 'legacy-' + index, index });
  });
  for (const section of [...sections, unresolved]) {
    section.department = section.department || section.rows[0]?.row?.category || '';
    const order = new Map((section.service?.parameterDefIds || []).map((parameter, index) => [id(parameter), index]));
    const position = ({ row }) => report.hasCustomItemOrder
      ? (Number.isFinite(row.displayOrder) ? row.displayOrder : Infinity)
      : (order.get(id(row.parameterDefId)) ?? (Number.isFinite(row.displayOrder) ? order.size + row.displayOrder : Infinity));
    section.rows.sort((a, b) => {
      const difference = Number(isInterpretation(a.row)) - Number(isInterpretation(b.row));
      if (difference) return difference;
      if (isInterpretation(a.row)) return a.row.interpretationOrder - b.row.interpretationOrder;
      return position(a) - position(b) || a.index - b.index;
    });
    const widalGroup = widalGroupForRows(section.service, section.rows.map(({ row }) => row).filter(row => !isInterpretation(row)), section.id);
    const widal = widalGroup && widalResultFromRows(widalGroup.rows);
    if (widal?.hasSerializedResult && !widal.conflict) {
      section.widalResult = widal.result;
      section.rows = section.rows.filter(({ row }) => isInterpretation(row));
    } else if (usesResultBasedVisibility(report)) {
      section.rows = section.rows.filter(({ row }) => hasReportableResult(row));
    }
    if (!section.widalResult) section.rows = annotateReportRows(section, testGroups);
  }
  return [...sections, unresolved].filter((section) => section.widalResult || section.rows.length);
}

// Logical sections retain service boundaries independently of paper size.
export function planReportPages(report, testGroups) {
  const sections = groupReportRows(report, testGroups).flatMap(({department,title,rows,widalResult}, sectionIndex) => {
    const section = {sectionIndex,department,title};
    return [
      ...(widalResult ? [{...section, widalResult, rows: []}] : []),
      ...(rows.length ? [{...section, rows}] : []),
    ];
  });
  return sections.length ? sections : [{sectionIndex:0,department:'',title:'Investigation',rows:[]}];
}


// An interpretation is printed at 9px. When it would run on to another page, only its
// spacing and text are reduced, down to this size, so that it stays in one piece.
export const NOTE_SIZE = 9;
export const MIN_NOTE_SIZE = 6;

// Returns the largest reduced size at which the whole interpretation fits. When none
// does, returns the smallest height it can take.
function fitNote(block, fits) {
  block.classList.add('is-fitted');
  for (let size = NOTE_SIZE; size >= MIN_NOTE_SIZE; size -= 0.25) {
    block.style.setProperty('--interpretation-size', size + 'px');
    if (fits(true)) return {size};
  }
  const height = block.getBoundingClientRect().height;
  block.classList.remove('is-fitted');
  block.style.removeProperty('--interpretation-size');
  return {height};
}

// Every booked test starts on a new page: its results, then its interpretation. A page
// takes as many rows as really fit on it.
// A page is {blocks}; a block is one test (or the part of it) printed on that page.
//
// The probe is a fixed-width clone of the original unpaginated template.
// It has its own DOM. Completed pages and the visible preview are never inputs.
export function paginateReport(stack, originals) {
  const pages = [];
  const templates = [...stack.querySelectorAll('.report-paper')];
  const probe = stack.cloneNode(false);
  probe.removeAttribute('data-pagination-state');
  probe.classList.remove('report-stack');
  stack.after(probe);
  try {
    const paper = templates[0].cloneNode(true);
    probe.replaceChildren(paper);
    const content = paper.querySelector('.report-content');
    const signature = content.querySelector('.signature');
    const full = content.querySelector('.dey-patient-block');
    const compact = content.querySelector('.continuation-title');
    const marker = templates.at(-1).querySelector('.report-end').cloneNode(true);
    const scale = paper.getBoundingClientRect().height / paper.offsetHeight;
    const limit = () => signature.getBoundingClientRect().top - 4 * scale;
    if (!scale || !signature.offsetHeight || !content.offsetWidth) return null;

    let page;
    let section;
    const startPage = () => {
      const continued = pages.at(-1)?.blocks.at(-1)?.sectionIndex === section;
      content.replaceChildren(continued ? compact : full, signature);
      page = {blocks:[]};
    };
    const nextPage = () => { pages.push(page); startPage(); };

    for (const [index, source] of originals.entries()) {
      if (!page || section !== source.sectionIndex) {
        section = source.sectionIndex;
        if (page) pages.push(page);
        startPage();
      }
      const template = templates[index];
      const lastSection = index === originals.length - 1;
      const heading = template.querySelector('.report-department-heading');
      // Notes of a Widal test come directly under its own titled table.
      const underWidal = () => page.blocks.at(-1)?.widalResult && page.blocks.at(-1).sectionIndex === source.sectionIndex;

      if (!source.rows.length) {
        const parts = [heading, template.querySelector('.widal-report,.report-table')].filter(Boolean);
        for (;;) {
          const placed = parts.map(part => part.cloneNode(true));
          signature.before(...placed);
          if (lastSection) signature.before(marker);
          const end = lastSection ? marker : placed.at(-1);
          if (end.getBoundingClientRect().bottom <= limit()) break;
          if (!page.blocks.length) return null;
          nextPage();
        }
        page.blocks.push(source);
        continue;
      }

      const nodes = [...template.querySelectorAll('[data-layout-row]')];
      const originalTable = template.querySelector('.report-table');
      let block, table, title;
      const open = (entry) => {
        const headingHidden = Boolean(underWidal());
        block = {...source, rows:[], headingHidden};
        title = heading && !headingHidden ? heading.cloneNode(true) : null;
        if (title) signature.before(title);
        table = originalTable.cloneNode(false);
        if (isInterpretation(entry.row)) {
          table.classList.remove('results-table');
          table.classList.add('notes-only-table');
        } else {
          table.classList.remove('notes-only-table');
          table.classList.add('results-table');
          if (originalTable.tHead) table.append(originalTable.tHead.cloneNode(true));
        }
        table.createTBody();
        signature.before(table);
      };
      // Closes this page and continues the test on the next one. A test title is never
      // left alone at the bottom of a page.
      const turn = (entry) => {
        if (block.rows.length) page.blocks.push(block);
        nextPage();
        open(entry);
      };
      const pageIsEmpty = () => !page.blocks.length && !block.rows.length;

      open(source.rows[0]);
      for (const [i,entry] of source.rows.entries()) {
        const node = nodes[i];
        const narrative = node.nextElementSibling?.classList.contains('report-narrative-row') && node.nextElementSibling;
        const note = isInterpretation(entry.row);
        const rich = note && entry.row.contentFormat === 'html';
        const last = lastSection && i === source.rows.length-1;
        let take, part = 0;
        for (;;) {
          const continuation = part > 0;
          const body = table.tBodies[0];
          const row = node.cloneNode(true);
          const headings = block.rows.length ? headingsAt([block.rows.at(-1),entry],1) : headingsAt([entry],0);
          if (!continuation) for (const label of headings) {
            const line = body.insertRow();
            line.className = 'dey-panel-row';
            const cell = line.insertCell();
            cell.colSpan = table.tHead ? 4 : 1;
            cell.textContent = label;
          }
          body.append(row);
          if (narrative) body.append(narrative.cloneNode(true));
          if (note && !table.tHead) {
            row.cells[0].colSpan = 1;
            row.classList.remove('report-interpretation-start');
          }
          if (continuation && note) {
            const noteBlock = row.querySelector('.report-interpretation-block');
            noteBlock.querySelector('.report-interpretation-heading')?.remove();
            if (entry.row.name?.trim()) {
              const name = document.createElement('div');
              name.className = 'report-interpretation-heading';
              name.append(document.createElement('strong'));
              name.firstChild.textContent = entry.row.name + ' (Continued)';
              noteBlock.prepend(name);
            }
          }
          const fits = done => {
            if (last && done) signature.before(marker);
            else marker.remove();
            return (last && done ? marker : table).getBoundingClientRect().bottom <= limit();
          };
          if (!take && fits(true)) {
            block.rows.push(entry);
            break;
          }
          if (note && !take) {
            const {size: noteSize, height} = fitNote(row.querySelector('.report-interpretation-block'), fits);
            if (noteSize) {
              block.rows.push({...entry, noteSize});
              break;
            }
            // Too long for the space left: start it whole on a new page. One that is longer
            // than a full page (less about 80px of headings) is divided from here instead.
            const fullPage = limit() - content.getBoundingClientRect().top - 80 * scale;
            if (!pageIsEmpty() && height <= fullPage) {
              turn(entry);
              continue;
            }
          }
          const documentRow = !note && entry.row.inputType !== 'numeric' &&
            (entry.row.testType === 'document' || entry.row.inputType === 'multiline' ||
            entry.row.resultConfig?.control === 'document');
          const target = note ? row.querySelector('.interpretation-content,.report-interpretation-plain') :
            documentRow && row.nextElementSibling?.querySelector('div');
          let piece;
          if (target) {
            take ??= interpretationCursor(target, rich);
            piece = take(target, fits, pageIsEmpty());
          }
          if (piece) {
            const key = part ? entry.key + '-part-' + part : entry.key;
            const data = note ? {fragment:piece.fragment} :
              {row:{...entry.row, resultDisplay:piece.fragment, remark:part ? '' : entry.row.remark}};
            block.rows.push({...entry, ...data, key, continuation});
            part++;
            if (piece.done) break;
          }
          // Every iteration consumes source content or closes a nonempty sheet.
          // A genuinely oversized indivisible row still blocks printing/export.
          if (pageIsEmpty()) return null;
          turn(entry);
        }
      }
      page.blocks.push(block);
    }
    pages.push(page);
    return pages;
  } finally {
    probe.remove();
  }
}
