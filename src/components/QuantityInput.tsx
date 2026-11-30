"use client";
import { parseQuantity } from "../features/optimization/validator";
import { useId } from "react";
export function QuantityInput({
  label,
  value,
  onChange,
  max = Number.MAX_SAFE_INTEGER,
  icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  max?: number;
  icon?: string;
}) {
  const parsed = parseQuantity(value),
    valid = parsed !== null && parsed <= max;
  const id = useId(),
    errorId = `${id}-error`;
  const change = (delta: number) =>
    onChange(String(Math.max(0, Math.min(max, (parsed ?? 0) + delta))));
  return (
    <div className="quantity-field">
      <label htmlFor={id}>
        <span className="ingredient-label">
          {icon && <span aria-hidden="true">{icon}</span>}
          {label}
        </span>
      </label>
      <span className="stepper">
        <button
          type="button"
          aria-label={`${label}を1減らす`}
          onClick={() => change(-1)}
          disabled={valid && parsed === 0}
        >
          −
        </button>
        <input
          id={id}
          aria-label={label}
          inputMode="numeric"
          pattern="[0-9]*"
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          onClick={(e) => e.currentTarget.select()}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!valid}
          aria-describedby={!valid ? errorId : undefined}
        />
        <button
          type="button"
          aria-label={`${label}を1増やす`}
          onClick={() => change(1)}
          disabled={valid && parsed === max}
        >
          ＋
        </button>
      </span>
      {!valid && (
        <span id={errorId} className="field-error">
          {max === 50
            ? "0〜50の整数を入力"
            : "0〜9,007,199,254,740,991の整数を入力"}
        </span>
      )}
    </div>
  );
}
