import { useIsomorphicEffect } from "@mantine/hooks";
import { useRef } from "react";

/** The smallest a long value is shrunk to (px), unless a hook call says otherwise. */
export const FIT_MIN_FONT = 12;

/**
 * Long values (a long name, an IBAN, a big amount…) step the element's text
 * down a pixel at a time until they fit, to `min`; past that they scroll (an
 * input) or cut off (text) as before. Short values keep the CSS size. Works on
 * an input or on text with `overflow: hidden`.
 */
export function useFitText<T extends HTMLElement = HTMLInputElement>(
  value: unknown,
  enabled = true,
  min = FIT_MIN_FONT
) {
  const ref = useRef<T>(null);
  useIsomorphicEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    // "important": the inputs' own size is set with !important (floating-label
    // styles), which a plain inline size can't beat
    const fit = () => {
      el.style.removeProperty("font-size");
      let size = parseFloat(getComputedStyle(el).fontSize) || 14;
      while (el.scrollWidth > el.clientWidth && size > min) {
        size -= 1;
        el.style.setProperty("font-size", `${size}px`, "important");
      }
    };
    fit();
    // and again when the field changes width (window resize, layout)
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    observer?.observe(el);
    return () => observer?.disconnect();
  }, [value, enabled, min]);
  return ref;
}
