import React from 'react';
import { describeStrikes, strikeGroups } from './table';

// Strikes as they are rung, in pairs. Named by what is heard.
export const Strikes: React.FC<{ bells: number }> = ({ bells }) => (
  <span className="ct-strikes" role="img" aria-label={describeStrikes(bells)}>
    {strikeGroups(bells).map((n, group) => (
      <span key={group} className="ct-strike-group">
        {Array.from({ length: n }, (_, i) => (
          <svg key={i} viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
            <path
              d="M12 3C16 3 17 6.5 17.5 11C17.8 14 19 16 21 18H3C5 16 6.2 14 6.5 11C7 6.5 8 3 12 3Z"
              fill="var(--ct-gold)"
              stroke="var(--ct-brass)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="20.5" r="2" fill="var(--ct-brass)" />
          </svg>
        ))}
      </span>
    ))}
  </span>
);
