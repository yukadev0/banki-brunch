import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { Form } from "react-router";

type ConfirmDialogProps = {
  title: string;
  description: string;
  fields: Record<string, string>;
  preview?: string;
  action?: string;
  method?: "post";
  triggerLabel?: string;
  triggerClassName?: string;
  confirmLabel?: string;
};

export function ConfirmDialog({
  title,
  description,
  fields,
  preview,
  action,
  method = "post",
  triggerLabel = "Delete",
  triggerClassName,
  confirmLabel = "Delete",
}: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    cancelRef.current?.focus();
  }, [open]);

  function closeDialog() {
    setOpen(false);
    dialogRef.current?.close();
  }

  function onDialogClick(event: MouseEvent<HTMLDialogElement>) {
    // Native <dialog> targets itself for clicks on ::backdrop; p-0 keeps inner
    // clicks on children so only backdrop clicks reach this branch.
    if (event.target === event.currentTarget) closeDialog();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={triggerClassName}
      >
        {triggerLabel}
      </button>

      <dialog
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={open ? titleId : undefined}
        aria-describedby={open ? descriptionId : undefined}
        onClick={onDialogClick}
        onCancel={(event) => {
          // The native "close" event fires on a later task; handle Escape here so
          // open flips synchronously and preview text leaves the DOM immediately.
          event.preventDefault();
          closeDialog();
        }}
        onClose={() => {
          setOpen(false);
          triggerRef.current?.focus();
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xs border border-rule bg-surface p-0 text-fg backdrop:bg-black/50"
      >
        {open && (
          <div className="p-5 sm:p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-danger">
              Confirm deletion
            </p>
            <h2
              id={titleId}
              className="mt-2 font-display text-xl font-semibold tracking-tight text-fg"
            >
              {title}
            </h2>
            <p
              id={descriptionId}
              className="mt-2 text-sm leading-relaxed text-muted"
            >
              {description}
            </p>

            {preview && (
              <p className="mt-4 line-clamp-3 border-l-2 border-line pl-3 text-xs leading-relaxed text-muted">
                {preview}
              </p>
            )}

            <Form
              method={method}
              action={action}
              onSubmit={closeDialog}
              className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4"
            >
              {Object.entries(fields).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <button
                ref={cancelRef}
                type="button"
                onClick={closeDialog}
                className="inline-flex cursor-pointer items-center justify-center rounded-xs border border-line bg-transparent px-3.5 py-2 text-xs font-medium text-fg transition-colors hover:border-fg hover:bg-bg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center rounded-xs border border-danger bg-danger px-3.5 py-2 text-xs font-medium text-on-accent transition-opacity hover:opacity-90 active:translate-y-px"
              >
                {confirmLabel}
              </button>
            </Form>
          </div>
        )}
      </dialog>
    </>
  );
}
