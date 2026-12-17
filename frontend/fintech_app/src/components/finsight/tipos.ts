// Tipos de props compartilhados pelos modais do app.
import type { FormEvent } from "react";

/** Props de todo modal controlado (`<Modal open onOpenChange>`). */
export interface ModalControlado {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export type SubmitEvent = FormEvent<HTMLFormElement>;
