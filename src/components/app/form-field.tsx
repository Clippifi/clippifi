import { cn } from "@/lib/utils";

/** Input height and surface shared by brand forms (44px on phones, hairline border). */
export const fieldClass = "h-11 w-full rounded-inner border-hairline bg-transparent px-3.5 text-body dark:bg-transparent";
export const textareaClass = "rounded-inner border-hairline bg-transparent px-3.5 py-2.5 text-body dark:bg-transparent";

// A labelled form field: label and an optional hint on one line, the control, then help text
// and an error under it. The error replaces the help text so the field never grows twice.
export function FormField({
  label,
  htmlFor,
  hint,
  help,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  help?: React.ReactNode;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-small font-semibold">
          {label}
        </label>
        {hint && <span className="text-caption text-muted-foreground">{hint}</span>}
      </div>
      {children}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} className="text-caption text-destructive">
          {error}
        </p>
      ) : (
        help && <p className="text-caption text-muted-foreground">{help}</p>
      )}
    </div>
  );
}
