import { handleHomepageCommandSubmission, type HomepageCommandMemory, type HomepageCommandHandler, type IntentToolId } from "./intentIntegration";

export type HomepageToolOpeners = Partial<Record<IntentToolId, () => void>>;

/** Shared production dispatcher: the real homepage and tests use the same tool mapping. */
export function dispatchHomepageTool(toolId: IntentToolId, openers: HomepageToolOpeners): void {
  openers[toolId]?.();
}

/** Binds the actual homepage form-submit boundary and keeps its event behavior testable. */
export function bindHomepageCommandSubmit(
  form: Pick<HTMLFormElement, "addEventListener">,
  input: Pick<HTMLInputElement, "value">,
  memory: HomepageCommandMemory,
  scopeId: string,
  handler: HomepageCommandHandler,
): void {
  form.addEventListener("submit", ((event: SubmitEvent) => {
    event.preventDefault();
    handleHomepageCommandSubmission(input.value, memory, scopeId, handler);
  }) as EventListener);
}
