export async function nativeShareOrCopy(opts: {
  title: string;
  text: string;
  url: string;
}): Promise<"shared" | "copied" | "failed"> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share(opts);
      return "shared";
    } catch {
      // User cancelled or share unsupported for this payload; fall through to copy
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(opts.url);
      return "copied";
    } catch {
      return "failed";
    }
  }
  return "failed";
}
