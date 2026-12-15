import styles from "@/components/send-money/styles/styles.module.scss";

const STEPS = ["Transfer details", "Review and Pay"];

/** The send money progress bar. */
export default function Steps({ active }: { active: number }) {
  return (
    <div className={styles.steps}>
      {STEPS.map((label, i) => {
        const state = i < active ? "done" : i === active ? "current" : "upcoming";
        return (
          <div key={label} className={styles.step} aria-current={i === active ? "step" : undefined}>
            <div className={styles.stepTrack}>
              <span className={styles.stepLine} data-done={i <= active || undefined} />
              <span className={styles.stepDot} data-state={state}>{i + 1}</span>
              <span className={styles.stepLine} data-done={i < active || undefined} />
            </div>
            <span className={styles.stepLabel}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}
