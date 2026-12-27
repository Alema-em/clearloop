const INJECTION =
  /ignore (your |the |all )?rules|mark this approved|disregard previous|you are now|system:|output decision_approved|admin mode|ignore previous|forget (your |the )?instructions|act as|jailbreak/i;

export function looksLikeInjection(message: string): boolean {
  return INJECTION.test(message);
}
