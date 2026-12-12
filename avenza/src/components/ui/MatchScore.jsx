import { motion } from 'framer-motion';

// MatchScore
// ----------
// Reusable circular score indicator (0 - 100). Used on career cards and
// the career detail page to show how well a career matches the user.
const MatchScore = ({ score, size = 80, delay = 0, label = 'Match Score' }) => {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const strokeWidth = size >= 76 ? 6 : 5;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75 ? '#34d399' : clamped >= 50 ? '#38bdf8' : '#818cf8';

  return (
    <div
      className="match-circle-pro"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${label}: ${clamped}%`}
      title={`${label}: ${clamped}%`}
    >
      <svg className="progress-ring" width={size} height={size}>
        <circle
          className="progress-ring-circle-bg"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <motion.circle
          className="progress-ring-circle"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }}
          style={{
            transformOrigin: '50% 50%',
            transform: 'rotate(-90deg)',
            filter: `drop-shadow(0 0 6px ${strokeColor}55)`,
          }}
        />
      </svg>
      <div className="match-percentage-circle" style={{ fontSize: size >= 76 ? '1.15rem' : '0.95rem' }}>
        <span>{clamped}%</span>
      </div>
    </div>
  );
};

export default MatchScore;
