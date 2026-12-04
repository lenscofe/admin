import { useEffect } from "react";
import { useBlocker } from "react-router";

/** Pass as navigation state to leave a form on purpose (after saving or deleting) without the prompt. */
export const LEAVE_FORM_STATE = { leaveForm: true } as const;

/**
 * Asks before leaving a page with unsaved edits: in-app navigation shows a confirm dialog,
 * closing or reloading the tab shows the browser's own prompt.
 */
export function useUnsavedChangesPrompt(when: boolean, message = "You have unsaved changes. Leave without saving?") {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      when &&
      // The search counts too: /website?page=story and /website?page=menu show different forms.
      (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search) &&
      !(nextLocation.state as { leaveForm?: boolean } | null)?.leaveForm,
  );

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm(message)) blocker.proceed();
    else blocker.reset();
  }, [blocker, message]);

  useEffect(() => {
    if (!when) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [when]);
}
