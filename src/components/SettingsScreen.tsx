import React from 'react';
import { ArrowLeft } from 'lucide-react';

export interface SettingRow {
  key: string;
  label: string;
  help: string;
  ctrlLabel: string;
  // 'on' fills the control brass; 'off' leaves it outlined; 'danger' outlines
  // it in port red for the destructive action.
  tone: 'on' | 'off' | 'danger';
  onActivate: () => void;
}

export interface SettingGroup {
  name: string;
  rows: SettingRow[];
}

interface SettingsScreenProps {
  groups: SettingGroup[];
  // Optional: the app frame carries a trail with a named way back, so the
  // shell does not pass one and the screen does not draw a second back arrow
  // directly under the first. The retired chart table drill, which has no
  // trail of its own, still does.
  onBack?: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ groups, onBack }) => (
  <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
    {onBack && (
      <button className="ct-link" onClick={onBack}>
        <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />Back
      </button>
    )}

    <h1 className="ct-title" style={{ margin: onBack ? '16px 0 22px' : '0 0 22px' }}>
      Settings
    </h1>

    {groups.map((group) => (
      <div key={group.name} style={{ marginBottom: 30 }}>
        <h2 className="ct-section-title">{group.name}</h2>
        <div className="ct-rule" style={{ margin: '10px 0 0' }} />

        {group.rows.map((row) => (
          <div
            key={row.key}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              padding: '16px 0',
              borderBottom: '1px solid color-mix(in srgb, var(--ct-line) 45%, transparent)',
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--ct-ink)' }}>
                {row.label}
              </div>
              <div
                style={{
                  fontSize: 14.5,
                  lineHeight: 1.5,
                  color: 'var(--ct-muted)',
                  marginTop: 3,
                  maxWidth: '52ch',
                }}
              >
                {row.help}
              </div>
            </div>
            {/* One chip shape; the tone picks its colours (ChartFrame .ct-toggle). */}
            <button className="ct-toggle" data-tone={row.tone} onClick={row.onActivate}>
              {row.ctrlLabel}
            </button>
          </div>
        ))}
      </div>
    ))}

    <div className="ct-label" style={{ lineHeight: 1.7 }}>
      <div>Rules quoted from COLREGs 1972 as amended.</div>
      <div>Study aid only — not a substitute for the published Rules.</div>
    </div>
  </section>
);
