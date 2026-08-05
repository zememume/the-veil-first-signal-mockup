import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ChoiceButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  indexLabel?: string;
  children: ReactNode;
}

export function ChoiceButton({
  selected = false,
  indexLabel,
  children,
  className = "",
  ...buttonProps
}: ChoiceButtonProps) {
  return (
    <button
      type="button"
      className={`choice-button ${selected ? "choice-button--selected" : ""} ${className}`.trim()}
      aria-pressed={selected}
      {...buttonProps}
    >
      {indexLabel ? <span className="choice-button__index">{indexLabel}</span> : null}
      <span>{children}</span>
    </button>
  );
}
