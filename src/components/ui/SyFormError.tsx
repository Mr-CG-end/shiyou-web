import { AlertCircle } from 'lucide-react';

export function SyFormError(props: {
  id?: string;
  message?: string | null;
  reserveSpace?: boolean;
}) {
  if (!props.message) {
    if (props.reserveSpace) {
      return <p aria-hidden="true" className="mt-1 min-h-4 text-xs leading-4" id={props.id} />;
    }
    return null;
  }

  return (
    <p
      className="mt-1 flex items-center gap-1 text-xs leading-4 text-sy-error"
      id={props.id}
      role="alert"
    >
      <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={2} />
      <span>{props.message}</span>
    </p>
  );
}
