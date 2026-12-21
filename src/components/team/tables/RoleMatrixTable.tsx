import Image from "next/image";
import { PERMISSION_MATRIX, ROLE_DEFS, type RoleKey } from "@/lib/data/team/roles";
import checkIcon from "@/assets/icons/team/check.svg";
import styles from "@/components/team/styles/team.module.scss";

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

/** "What each role can do" (Figma 16422:251366): permissions down, roles across. */
export default function RoleMatrixTable({ counts }: { counts: Partial<Record<RoleKey, number>> }) {
  return (
    <div className={styles.matrixWrap}>
      <div className={styles.matrixScroll}>
        <table className={styles.matrix}>
          <colgroup>
            <col />
            {ROLE_DEFS.map((r) => (
              <col key={r.key} style={{ width: 138 }} />
            ))}
          </colgroup>
          <thead>
            <tr className={styles.matrixTitle}>
              <td colSpan={ROLE_DEFS.length + 1}>
                <strong>What each role can do</strong>
                <span>To change someone&apos;s role, use the Role menu on Team members.</span>
              </td>
            </tr>
            <tr className={styles.matrixHead}>
              <th scope="col">Permissions</th>
              {ROLE_DEFS.map((r) => (
                <th key={r.key} scope="col">
                  {r.title}
                  <small>{people(counts[r.key] ?? 0)}</small>
                </th>
              ))}
            </tr>
          </thead>
          {PERMISSION_MATRIX.map((group) => (
            <tbody key={group.section}>
              <tr className={styles.matrixSection}>
                <td colSpan={ROLE_DEFS.length + 1}>{group.section}</td>
              </tr>
              {group.rows.map((row) => (
                <tr key={row.label} className={styles.matrixRow}>
                  <th scope="row" style={{ fontWeight: 400 }}>
                    {row.label}
                  </th>
                  {row.access.map((access, i) => (
                    <td key={ROLE_DEFS[i].key}>
                      {access === true ? (
                        <span className={styles.check} role="img" aria-label="Allowed">
                          <Image src={checkIcon} alt="" width={16} height={16} />
                        </span>
                      ) : access === false ? (
                        <span aria-label="Not allowed">-</span>
                      ) : (
                        access
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
