import {
  useId,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

type CommonProps = {
  label: string;
  required?: boolean;
  error?: string;
};

type InputProps = CommonProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
    multiline?: false;
  };

type TextareaProps = CommonProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> & {
    multiline: true;
  };

type Props = InputProps | TextareaProps;

export default function Input(props: Props) {
  const id = useId();
  const { label, required, error, multiline, ...rest } = props;
  const errId = `${id}-err`;

  const common = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errId : undefined,
  };

  return (
    <div className="field">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
        {required && (
          <>
            {" "}
            <span className="text-xs text-accent font-medium">必須</span>
          </>
        )}
      </label>

      {multiline ? (
        <textarea
          {...common}
          {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)}
          className="input memo"
        />
      ) : (
        <input
          {...common}
          {...(rest as InputHTMLAttributes<HTMLInputElement>)}
          className="input"
        />
      )}

      {error !== undefined && (
        <p id={errId} role="alert" className="m-0 mt-1 text-xs error">
          {error}
        </p>
      )}
    </div>
  );
}
