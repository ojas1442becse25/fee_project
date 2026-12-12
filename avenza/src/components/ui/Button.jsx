// Reusable Button component.
// Variants: 'primary' | 'secondary' | 'ghost' | 'danger'. Sizes: 'sm' | 'md' | 'lg'.
const Button = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
  icon: Icon,
  trailingIcon: TrailingIcon,
  ...rest
}) => {
  const sizeClass = size !== 'md' ? `btn-${size}` : '';
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${sizeClass} ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
      {...rest}
    >
      {Icon && <Icon size={size === 'sm' ? 15 : 18} />}
      <span>{children}</span>
      {TrailingIcon && <TrailingIcon size={size === 'sm' ? 15 : 18} />}
    </button>
  );
};

export default Button;
