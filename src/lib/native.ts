/** True only inside the bundled Android app (set by scripts/build-android.sh). */
export const IS_NATIVE = process.env.NEXT_PUBLIC_NATIVE === "1";

type BackHandler = () => void;
const stack: BackHandler[] = [];

/** Register a handler for the Android back button. The most recent one wins. */
export function pushBackHandler(fn: BackHandler): () => void {
  stack.push(fn);
  return () => {
    const i = stack.lastIndexOf(fn);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** Called by the Android activity. Returns false when the app should go to the background. */
export function handleBack(): boolean {
  const top = stack[stack.length - 1];
  if (!top) return false;
  top();
  return true;
}
