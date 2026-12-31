import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { DEFAULT_LAB_PROFILE } from '../../constants';
import './CataloguePrintSheet.css';

const rateText = (test) => {
  const rate = Number(test.rate);
  return rate > 0 ? `₹${rate.toLocaleString('en-IN')}` : '—';
};

/** Printed rate list: every given test with its category and rate. Opens the print window once. */
export default function CataloguePrintSheet({ tests, category = 'All', filterText = '', labProfile = {}, onDone }) {
  const sheetRef = useRef(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const lab = { ...DEFAULT_LAB_PROFILE, ...labProfile };
  const phones = lab.phones?.length ? lab.phones : DEFAULT_LAB_PROFILE.phones;

  useEffect(() => {
    let cancelled = false;
    const title = document.title;
    const finish = () => doneRef.current?.();
    document.body.classList.add('printing-rate-list');
    window.addEventListener('afterprint', finish);
    const logo = sheetRef.current?.querySelector('img');
    Promise.allSettled([logo?.decode(), document.fonts?.ready]).then(() => {
      if (cancelled) return;
      document.title = 'DEY-Pathology-Rate-List'; // suggested PDF file name
      window.print();
    });
    return () => {
      cancelled = true;
      document.title = title;
      document.body.classList.remove('printing-rate-list');
      window.removeEventListener('afterprint', finish);
    };
  }, []);

  return createPortal(
    <div className="rate-list-sheet" ref={sheetRef}>
      <div className="rate-list-title">
        <div className="rate-list-head">
          <img src={`${import.meta.env.BASE_URL}dey-logo.png`} alt="" />
          <div>
            <strong>{lab.name}</strong>
            <span>{lab.address}</span>
            <span>Mob. : {phones.join(', ')}</span>
          </div>
        </div>
        <div className="rate-list-caption">
          <b>Test Rate List{category !== 'All' ? ` - ${category}` : ''}</b>
          <span>
            {filterText && `${filterText} | `}
            {tests.length} {tests.length === 1 ? 'test' : 'tests'} | {new Date().toLocaleDateString('en-GB')}
          </span>
        </div>
      </div>
      <table>
        <colgroup>
          <col className="rate-list-number" />
          <col />
          <col className="rate-list-category" />
          <col className="rate-list-rate" />
        </colgroup>
        {/* The empty rows repeat on every page and act as its top and bottom margin. */}
        <thead>
          <tr className="rate-list-margin"><td colSpan={4} /></tr>
          <tr>
            <th>No.</th>
            <th>Test name</th>
            <th>Category</th>
            <th className="rate-list-amount">Rate</th>
          </tr>
        </thead>
        <tfoot><tr className="rate-list-margin"><td colSpan={4} /></tr></tfoot>
        <tbody>
          {tests.map((test, index) => (
            <tr key={test.id || test._id || index}>
              <td>{index + 1}</td>
              <td>{test.name}</td>
              <td>{test.category || (category !== 'All' ? category : '—')}</td>
              <td className="rate-list-amount">{rateText(test)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>,
    document.body,
  );
}
