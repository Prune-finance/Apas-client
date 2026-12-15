import Image from "next/image";

import emptyState from "@/assets/icons/dashboard/empty-state.svg";
import emptyStateSm from "@/assets/icons/dashboard/empty-state-sm.svg";
import styles from "./styles/styles.module.scss";

/**
 * "There is no data here for now." with the empty-box illustration.
 * Figma: large 16119:160933 / 16119:161129, small 16119:160999 / 16119:161282.
 */
export function EmptyState({
  size = "lg",
  text = "There is no data here for now.",
  className,
}: {
  size?: "lg" | "sm";
  text?: string;
  className?: string;
}) {
  const small = size === "sm";
  return (
    <div className={[styles.emptyState, className].filter(Boolean).join(" ")} role="status">
      <Image
        src={small ? emptyStateSm : emptyState}
        alt=""
        width={small ? 153 : 217}
        height={small ? 120 : 171}
        priority={false}
      />
      <p>{text}</p>
    </div>
  );
}
