import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

const STYLE_MAPS = {
  selection: {
    card: 'selection-card',
    content: null,
    icon: null,
    label: null,
    desc: null,
    indicator: null,
  },
  compact: {
    card: 'goal-card-compact',
    content: null,
    icon: null,
    label: null,
    desc: null,
    indicator: null,
  },
  workPref: {
    card: 'work-pref-card',
    content: null,
    icon: null,
    label: 'work-pref-label',
    desc: 'work-pref-desc',
    indicator: 'check-mark',
  },
  interest: {
    card: 'interest-card-pro',
    content: 'interest-content',
    icon: 'interest-icon-pro',
    label: 'interest-label-pro',
    desc: 'interest-desc',
    indicator: 'selected-indicator',
  },
  strength: {
    card: 'strength-card-pro',
    content: 'strength-content',
    icon: 'strength-icon-pro',
    label: 'strength-label-pro',
    desc: 'strength-desc',
    indicator: 'selected-indicator-small',
  },
  priority: {
    card: 'priority-card-pro',
    content: 'priority-content',
    icon: 'priority-icon-pro',
    label: 'priority-label-pro',
    desc: 'priority-desc',
    indicator: 'selected-indicator-small',
  },
};

const OptionCard = ({
  label,
  description,
  icon: Icon,
  selected = false,
  onSelect,
  variant = 'compact',
}) => {
  const style = STYLE_MAPS[variant] || STYLE_MAPS.compact;
  const className = `${style.card} ${selected ? 'selected' : ''}`.trim();

  if (!style.label) {
    return (
      <motion.button
        type="button"
        className={className}
        onClick={onSelect}
        aria-pressed={selected}
        whileTap={{ scale: 0.98 }}
      >
        <span>{label}</span>
        {selected && <Check size={14} className="selection-inline-check" aria-hidden="true" />}
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      className={className}
      onClick={onSelect}
      aria-pressed={selected}
      whileTap={{ scale: 0.985 }}
    >
      {Icon && style.icon && (
        <div className={style.icon}>
          <Icon size={20} />
        </div>
      )}
      {!style.content ? (
        <>
          <span className={style.label}>{label}</span>
          {description && style.desc && <span className={style.desc}>{description}</span>}
        </>
      ) : (
        <div className={style.content}>
          <span className={style.label}>{label}</span>
          {description && style.desc && <span className={style.desc}>{description}</span>}
        </div>
      )}
      {selected && style.indicator && (
        <div className={style.indicator} aria-hidden="true">
          <Check size={12} strokeWidth={3} />
        </div>
      )}
    </motion.button>
  );
};

export default OptionCard;
