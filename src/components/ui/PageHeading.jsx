import React from 'react';

/** Shared visual hierarchy; actions and page behavior stay with each module. */
export default function PageHeading({ eyebrow, title, description }) {
  return (
    <div className="page-heading-copy">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}
