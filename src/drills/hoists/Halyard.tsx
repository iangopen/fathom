import React, { useId } from 'react';
import { Describe } from '../../components/Describe';
import { FlagCloth } from '../colregs/components/SignalFlagDisplay';
import { FlagId, describeHoist, flagById } from './flags';

// Flags on a halyard, top to bottom, drawn from the one flag table and
// described by what they look like. Nothing here gives a flag its name.
const Line: React.FC<{ flags: readonly FlagId[] }> = ({ flags }) => (
  <>
    {flags.map((id) => (
      <FlagCloth key={id} flag={flagById(id).cloth} />
    ))}
  </>
);

export const Halyard: React.FC<{ label: string; flags: readonly FlagId[]; empty?: string }> = ({
  label,
  flags,
  empty = 'Nothing flying.',
}) => {
  const id = useId();
  return (
    <div className="ct-instrument ct-halyard">
      <div className="ct-instrument-label">{label}</div>
      {flags.length === 0 ? (
        <p className="ct-describe-text">{empty}</p>
      ) : (
        <>
          <div className="ct-hoistline" role="img" aria-label="Flag hoist" aria-describedby={id}>
            <Line flags={flags} />
          </div>
          <Describe id={id} text={describeHoist(flags)} />
        </>
      )}
    </div>
  );
};

// The welcome tile's picture: QL2.
export const HoistPicture: React.FC = () => (
  <span className="ct-hoistline ct-hoistpicture">
    <Line flags={['Q', 'L', '2']} />
  </span>
);
