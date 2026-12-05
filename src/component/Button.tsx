import type { ComponentProps } from "react";

type Variant = "primary" | "danger";

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
};

function Button({
  variant = "primary",
  type = "button",
  className,
  children,
  ...rest
}: ButtonProps) {
  const classNames = [
    "h-11 px-6 rounded-full border-0 text-navy font-bold text-sm shadow-button cursor-pointer",
    variant,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button type={type} className={classNames} {...rest}>
      {children}
    </button>
  );
}

export default Button;
