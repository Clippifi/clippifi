import { cn } from "@/lib/utils";

/** Input height and surface shared by brand forms (44px on phones, hairline border). */
export const fieldClass = "h-11 w-full rounded-inner border-hairline bg-transparent px-3.5 text-body dark:bg-transparent";
export const textareaClass = "rounded-inner border-hairline bg-transparent px-3.5 py-2.5 text-body dark:bg-transparent";

// A labelled form field: label and an optional hint on one line, the control, then help text
// and an error under it. The error replaces the help text. A field that can show an error
// (the `error` prop is passed, even as undefined) keeps a line for it from the start, so an
// error appearing never pushes the form down.
export function FormField(props: FormFieldProps) {
  const { label, htmlFor, hint, info, help, error, className, children } = props;
  const canError = "error" in props;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-1.5">
          <label htmlFor={htmlFor} className="text-small font-semibold">
            {label}
          </label>
          {info}
        </span>
        {hint && <span className="text-caption text-muted-foreground">{hint}</span>}
      </div>
      {children}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} className="text-caption text-destructive">
          {error}
        </p>
      ) : help ? (
        <p className="text-caption text-muted-foreground">{help}</p>
      ) : (
        canError && <p aria-hidden className="min-h-[1lh] text-caption" />
      )}
    </div>
  );
}

type FormFieldProps = {
  label: string;
  htmlFor?: string;
  hint?: string;
  /** A "?" explaining the field (InfoTip), shown beside the label. */
  info?: React.ReactNode;
  help?: React.ReactNode;
  error?: string;
  className?: string;
  children: React.ReactNode;
};
