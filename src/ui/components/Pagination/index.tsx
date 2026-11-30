import { Group, Pagination, Select } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconChevronDown } from "@tabler/icons-react";
import styles from "./pagination.module.scss";
import { Dispatch, SetStateAction } from "react";

type Props = {
  total: number;
  active: number;
  setActive: Dispatch<SetStateAction<number>>;
  setLimit: Dispatch<SetStateAction<string | null>>;
  limit: string | null;
};

const PAGE_SIZES = ["1", "2", "10", "20", "50", "100"].map((value) => ({
  value,
  label: `${value} / page`,
}));

// "Prev" / "Next" are text links instead of arrow icons
const PrevLabel = () => <span className={styles.prev}>Prev</span>;
const NextLabel = () => <span className={styles.next}>Next</span>;

export default function PaginationComponent({
  total,
  limit,
  setActive,
  setLimit,
  active,
}: Props) {
  // Phones: fewer page numbers (1 … 5 … 25) so the row fits
  const compact = useMediaQuery("(max-width: 48em)");

  return (
    <div className={styles.pagination__container}>
      <Pagination.Root
        total={Math.max(1, total)}
        value={active}
        onChange={(value) => setActive(value)}
        siblings={compact ? 0 : 1}
        boundaries={1}
        classNames={{ control: styles.control, dots: styles.dots }}
      >
        <Group gap={compact ? 4 : 8} wrap="nowrap">
          <Pagination.Previous icon={PrevLabel} className={styles.edge} />
          <Pagination.Items />
          <Pagination.Next icon={NextLabel} className={styles.edge} />
        </Group>
      </Pagination.Root>

      <Select
        data={PAGE_SIZES}
        defaultValue="10"
        allowDeselect={false}
        withCheckIcon={false}
        value={limit}
        aria-label="Rows per page"
        rightSection={<IconChevronDown size={16} color="#344054" />}
        rightSectionPointerEvents="none"
        classNames={{ input: styles.size__input }}
        w={compact ? 112 : 128}
        onChange={(value) => {
          setActive(1);
          setLimit(value);
        }}
      />
    </div>
  );
}
