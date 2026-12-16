export interface WizardState {
  step: 1 | 2 | 3;
  uiLibrary: "radix" | "none";
  iconLibrary: "lucide" | "remix";
  directory?: string;
}

export function createWizard(): WizardState {
  return { step: 1, uiLibrary: "radix", iconLibrary: "lucide" };
}

/** Scripted path: step2 defaults already selected → next counts as confirm. */
export function wizardClickBudget(chromium: boolean): number {
  return chromium ? 3 : 4;
}

export function nextStep(w: WizardState): WizardState {
  if (w.step === 3) return w;
  return { ...w, step: (w.step + 1) as 1 | 2 | 3 };
}
