"use client";
import { activateAdminAccount, deactivateAdminAccount, fetchAdminDefaultAccounts, fetchAdminDefaultAccountsUpTo, freezeAdminAccount, unfreezeAdminAccount } from "@/lib/api/accounts";
import dayjs from "dayjs";

import React, {
  Dispatch,
  SetStateAction,
  Suspense,
  useMemo,
  useState,
} from "react";

// Mantine Imports
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import {
  Badge,
  Group,
  Menu,
  MenuDropdown,
  MenuItem,
  MenuTarget,
} from "@mantine/core";
import { UnstyledButton, rem, Text } from "@mantine/core";
import { TableTr, TableTd } from "@mantine/core";

import styles from "@/ui/styles/accounts.module.scss";
import {
  IconBrandLinktree,
  IconX,
  IconTrash,
  IconListTree,
  IconCheck,
  IconDotsVertical,
  IconFileExport,
} from "@tabler/icons-react";

// import ModalComponent from "@/ui/components/Modal";
import {
  AccountData,
  AccountMeta,
  useAccounts,
  useAccountStatistics,
} from "@/lib/hooks/accounts";
import {
  activeBadgeColor,
  formatNumber,
  getUserType,
} from "@/lib/utils";

import useNotification from "@/lib/hooks/notification";
import Filter from "@/ui/components/Filter";
import { useForm, zodResolver } from "@mantine/form";

import { useRouter, useSearchParams } from "next/navigation";
import { filteredSearch } from "@/lib/search";
import { TableComponent } from "@/ui/components/Table";
import PaginationComponent from "@/ui/components/Pagination";
import EmptyTable from "@/ui/components/EmptyTable";
import ModalComponent from "@/ui/section/accounts/Modals";
import { validateRequest } from "@/lib/schema";
import { FilterSchema, FilterType, FilterValues } from "@/lib/schema";
import { SearchInput, SelectBox, TextBox } from "@/ui/components/Inputs";
import { SecondaryBtn } from "@/ui/components/Buttons";
import useAxios from "@/lib/hooks/useAxios";
import AccountInfoCards from "@/ui/components/AccountInfoCards";
import Link from "next/link";
import { BadgeComponent } from "@/ui/components/Badge";
import CountryFlag from "@/ui/components/CountryFlag";
import { exportBusinessAccounts } from "@/lib/hooks/accounts";

import { Can } from "@/lib/hooks/privileges";
type Currency = "EUR" | "GBP" | "USD" | "GHS";

const currencyTabs = [
  { title: "EUR", currency: "EUR" as Currency },
  { title: "GBP", currency: "GBP" as Currency },
  { title: "USD", currency: "USD" as Currency },
  { title: "GHS", currency: "GHS" as Currency },
];

export default function BusinessAccounts() {
  const searchParams = useSearchParams();

  const { status, date, endDate, accountName, accountNumber, type } =
    Object.fromEntries(searchParams.entries());

  const router = useRouter();
  const [limit, setLimit] = useState<string | null>("10");
  const [activePage, setActivePage] = useState(1);
  const activeCurrency = (searchParams.get("currency") as Currency) || "EUR";
  const [frequency, setFrequency] = useState<string | null>("Monthly");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 1000);
  const [cardStatus, setCardStatus] = useState<string | null>(null);

  const effectiveStatus = cardStatus ?? (status || null);
  const activeFilterCount = [effectiveStatus, date, endDate, accountName, accountNumber, type].filter(Boolean).length;

  const params = {
    ...(date && { date: dayjs(date).format("YYYY-MM-DD") }),
    ...(endDate && { endDate: dayjs(endDate).format("YYYY-MM-DD") }),
    ...(effectiveStatus && { status: effectiveStatus.toUpperCase() }),
    ...(type && { type: type === "Individual" ? "USER" : "CORPORATE" }),
    ...(accountName && { accountName }),
    ...(accountNumber && { accountNumber }),
    page: activePage,
    limit: parseInt(limit ?? "10", 10),
    search: debouncedSearch,
    currencyCode: activeCurrency,
  };

  const dependencies = [
    limit,
    activePage,
    cardStatus,
    status,
    date,
    endDate,
    accountName,
    accountNumber,
    type,
    debouncedSearch,
    activeCurrency,
  ];

  const {
    loading,
    data: accounts,
    meta,
    queryFn: revalidate,
  } = useAxios<AccountData[], AccountMeta>({
    request: (config) => fetchAdminDefaultAccounts(config),
    params,
    dependencies,
  });

  const { loading: loadingStats, meta: statsMeta, data: statData } = useAccountStatistics({
    frequency: frequency?.toLowerCase() ?? "monthly",
    accountType: "COMPANY_ACCOUNT",
    currencyCode: activeCurrency,
  });

  // TODO: Handle the resetting of activePage state when the filter is toggled

  const [freezeOpened, { open: freezeOpen, close: freezeClose }] =
    useDisclosure(false);
  const [unfreezeOpened, { open: unfreezeOpen, close: unfreezeClose }] =
    useDisclosure(false);
  const [opened, { open, close }] = useDisclosure(false);
  const [activateOpened, { open: activateOpen, close: activateClose }] =
    useDisclosure(false);
  const [filterOpened, { toggle, open: openFilter, close: closeFilter }] =
    useDisclosure(false);
  const { handleSuccess } = useNotification();

  const [rowId, setRowId] = useState<string | null>(null);
  // const [processingCSV, setProcessingCSV] = useState(false);

  const requestForm = useForm({
    initialValues: {
      reason: "",
      supportingDocumentName: "",
      supportingDocumentUrl: "",
    },
    validate: zodResolver(validateRequest),
  });

  const { reason, supportingDocumentName, supportingDocumentUrl } =
    requestForm.values;

  const body = {
    reason,
    ...(supportingDocumentName && { supportingDocumentName }),
    ...(supportingDocumentUrl && { supportingDocumentUrl }),
  };

  const { queryFn: freezeAccount, loading: loadingFreeze } = useAxios({
    request: (config) => freezeAdminAccount(rowId, config),
    method: "PATCH",
    body,
    onSuccess(data, meta) {
      revalidate();
      handleSuccess("Action Completed", "Account frozen");
      freezeClose();

      requestForm.reset();
    },
  });

  const { queryFn: deactivateAccount, loading: loadingDeactivate } = useAxios({
    request: (config) => deactivateAdminAccount(rowId, config),
    method: "PATCH",
    body,
    onSuccess(data, meta) {
      revalidate();
      handleSuccess("Action Completed", "Account Deactivated");
      close();

      requestForm.reset();
    },
  });

  const { queryFn: activateAccount, loading: processingActivation } = useAxios({
    request: (config) => activateAdminAccount(rowId, config),
    method: "PATCH",
    body,
    onSuccess(data, meta) {
      revalidate();
      handleSuccess("Action Completed", "Account Activated");
      activateClose();

      requestForm.reset();
    },
  });

  const { queryFn: unfreezeAccount, loading: processingUnfreeze } = useAxios({
    request: (config) => unfreezeAdminAccount(rowId, config),
    method: "PATCH",
    body,
    onSuccess(data, meta) {
      revalidate();
      handleSuccess("Action Completed", "Account unfrozen");
      unfreezeClose();

      requestForm.reset();
    },
  });

  const form = useForm<FilterType>({
    initialValues: FilterValues,
    validate: zodResolver(FilterSchema),
  });

  const handleCurrencyChange = (currency: Currency) => {
    setActivePage(1);
    const params = new URLSearchParams(searchParams.toString());
    params.set("currency", currency);
    router.push(`?${params.toString()}`);
  };

  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportBusinessAccounts(params);
    } finally {
      setExporting(false);
    }
  };

  const fetchAccounts = async (limit: number) => {
    try {
      const { data } = await fetchAdminDefaultAccountsUpTo(limit);

      return data.data;
    } catch (error) {
      console.log(error);
      throw error;
    }
  };

  /* const handleExportCsv = async () => {
    setProcessingCSV(true);
    // fetch data
    try {
      const response = await fetchAccounts(meta?.total ?? 0);

      [
        "Account Name",
        "Account Number",
        "Type",
        "Business",
        "Date Created",
        "Status",
        "Action",
      ];

      const data = response.map((account: AccountData) => ({
        "Account Name": account.accountName,
        "Account Number": account.accountNumber,
        Type: getUserType(account.type),
        Business: account.Company.name,
        "Date Created": dayjs(account.createdAt).format("ddd DD MMM YYYY"),
        Status: camelCaseToTitleCase(account.status),
      }));

      //convert data to worksheet
      const worksheet = XLSX.utils.json_to_sheet(data);

      //convert worksheet to CSV
      const csv = XLSX.utils.sheet_to_csv(worksheet);

      //download CSV
      const downloadCSV = (csvData: string) => {
        const blob = new Blob([csvData], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "Business Accounts.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      };

      downloadCSV(csv);
    } catch (err) {
      handleError("An error occurred", parseError(err));
    } finally {
      setProcessingCSV(false);
    }
  }; */

  return (
    <div className={styles.table__container}>
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        {currencyTabs.map((t) => {
          const isActive = activeCurrency === t.currency;
          return (
            <button
              key={t.currency}
              onClick={() => handleCurrencyChange(t.currency)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 16px",
                borderRadius: 100,
                border: "none",
                cursor: "pointer",
                fontSize: 14,
                fontWeight: isActive ? 600 : 500,
                backgroundColor: isActive ? "#c1dd06" : "#fbfee6",
                color: isActive ? "#344054" : "#596603",
                transition: "background-color 0.15s ease, color 0.15s ease",
              }}
            >
              <CountryFlag code={t.currency} size={20} />
              {t.title}
            </button>
          );
        })}
      </div>

      <AccountInfoCards
        loading={loadingStats}
        frequency={frequency}
        setFrequency={setFrequency}
        accountType="Business"
        meta={statsMeta}
        statData={statData}
        currency={activeCurrency}
        form={form}
        open={openFilter}
        close={closeFilter}
        opened={filterOpened}
        onStatusFilter={setCardStatus}
      />

      <Group
        justify="space-between"
        align="center"
        mt={24}
        // className={styles.container__search__filter}
      >
        <SearchInput search={search} setSearch={setSearch} />

        <Group gap={12}>
          {/* <SecondaryBtn
            text="Export CSV"
            icon={IconArrowUpRight}
            action={handleExportCsv}
            loading={processingCSV}
            fw={600}
          /> */}
          <Can do="accounts.export">
            <SecondaryBtn
              text="Export"
              icon={IconFileExport}
              action={handleExport}
              loading={exporting}
              fw={600}
            />
          </Can>
          <SecondaryBtn
            text="Filter"
            icon={IconListTree}
            action={toggle}
            fw={600}
            indicator={activeFilterCount}
          />
        </Group>
      </Group>

      <Filter<FilterType> opened={filterOpened} toggle={toggle} form={form} onClear={() => setCardStatus(null)}>
        <TextBox
          placeholder="Account Name"
          {...form.getInputProps("accountName")}
        />
        <TextBox
          placeholder="Account Number"
          {...form.getInputProps("accountNumber")}
        />
        <SelectBox
          placeholder="Type"
          {...form.getInputProps("type")}
          data={["Corporate", "Individual"]}
        />
      </Filter>

      <TableComponent
        head={tableHeaders.map((h) =>
          h === "Account Number"
            ? activeCurrency === "USD"
              ? "Account IBAN"
              : activeCurrency === "GHS"
              ? "Wallet ID"
              : "Account Number"
            : h
        )}
        rows={
          <RowComponent
            accounts={accounts || []}
            activateOpen={activateOpen}
            unfreezeOpen={unfreezeOpen}
            freezeOpen={freezeOpen}
            open={open}
            setRowId={setRowId}
            currency={activeCurrency}
          />
        }
        loading={loading}
      />

      <EmptyTable
        rows={accounts || []}
        loading={loading}
        title="There are no accounts"
        text="When an account is created, it will appear here."
      />

      <PaginationComponent
        active={activePage}
        setActive={setActivePage}
        setLimit={setLimit}
        limit={limit}
        total={Math.ceil((meta?.total ?? 0) / parseInt(limit ?? "10", 10))}
      />

      <ModalComponent
        processing={loadingFreeze}
        action={() => freezeAccount()}
        form={requestForm}
        color="#F2F4F7"
        icon={<IconBrandLinktree color="#344054" />}
        opened={freezeOpened}
        close={freezeClose}
        title="Freeze this Account?"
        text="You are about to freeze this account. This means no activity can be carried out on this account anymore."
      />

      <ModalComponent
        processing={processingUnfreeze}
        action={() => unfreezeAccount()}
        form={requestForm}
        color="#F2F4F7"
        icon={<IconBrandLinktree color="#344054" />}
        opened={unfreezeOpened}
        close={unfreezeClose}
        title="Unfreeze this Account?"
        text="You are about to unfreeze this account. This means full activity can be carried out in the account again."
      />

      <ModalComponent
        processing={loadingDeactivate}
        action={() => deactivateAccount()}
        form={requestForm}
        color="#FEF3F2"
        icon={<IconX color="#D92D20" />}
        opened={opened}
        close={close}
        title="Deactivate This Account?"
        text="You are about to deactivate this account. This means the account will be inactive."
      />

      <ModalComponent
        processing={processingActivation}
        action={() => activateAccount()}
        form={requestForm}
        color="#ECFDF3"
        icon={<IconCheck color="#12B76A" />}
        opened={activateOpened}
        close={activateClose}
        title="Activate This Account?"
        text="You are about to activate this account. This means the account will become active."
      />
    </div>
  );
}

const tableHeaders = [
  "Account Name",
  "Account Number",
  "Account Balance",
  "Date Created",
  "Account Type",
  "Total No. of Issued Acc",
  "Status",
  "Action",
];

type RowProps = {
  accounts: AccountData[];
  setRowId: Dispatch<SetStateAction<string | null>>;
  activateOpen: () => void;
  freezeOpen: () => void;
  unfreezeOpen: () => void;
  open: () => void;
  currency: string;
};

const RowComponent = ({
  accounts,
  setRowId,
  activateOpen,
  freezeOpen,
  unfreezeOpen,
  open,
  currency,
}: RowProps) => {
  const { push } = useRouter();

  // filteredSearch(
  //   accounts || [],
  //   ["accountName", "accountNumber", "Company.name"],
  //   debouncedSearch
  // );

  const handleRowClick = (businessId: string) => {
    push(`/admin/accounts/${businessId}/default?accountType=business&currency=${currency}`);
  };
  return accounts.map((element, index) => (
    <TableTr
      key={index}
      onClick={() => handleRowClick(element.Company.id)}
      style={{ cursor: "pointer" }}
    >
      <TableTd tt="capitalize" td="underline" c="var(--prune-primary-800)">
        <Link
          href={`/admin/accounts/${element.Company.id}/default?accountType=business&currency=${currency}`}
        >
          {element.accountName}
        </Link>
      </TableTd>
      <TableTd>
        {currency === "USD"
          ? element.accountIban ?? element.accountNumber
          : currency === "GHS"
          ? element.walletId ?? element.accountNumber
          : element.accountNumber}
      </TableTd>
      <TableTd>{formatNumber(element.accountBalance, true, currency)}</TableTd>
      <TableTd>{dayjs(element.createdAt).format("ddd DD MMM YYYY")}</TableTd>
      <TableTd tt="capitalize">{getUserType(element.type)}</TableTd>
      <TableTd>{element.Company?.issuedAccountCount}</TableTd>
      <TableTd>
        <BadgeComponent status={element.status} active />
        {/* <Badge
          tt="capitalize"
          variant="light"
          color={activeBadgeColor(element.status)}
          w={82}
          h={24}
          fw={400}
          fz={12}
        >
          {element.status.toLowerCase()}
        </Badge> */}
      </TableTd>

      <TableTd onClick={(e) => e.stopPropagation()}>
        <MenuComponent
          id={element.id}
          status={element.status}
          setRowId={setRowId}
          activateOpen={activateOpen}
          freezeOpen={freezeOpen}
          unfreezeOpen={unfreezeOpen}
          open={open}
        />
      </TableTd>
    </TableTr>
  ));
};

type MenuProps = {
  id: string;
  status: string;
  setRowId: Dispatch<SetStateAction<string | null>>;
  activateOpen: () => void;
  freezeOpen: () => void;
  unfreezeOpen: () => void;
  open: () => void;
};

const MenuComponent = ({
  id,
  status,
  setRowId,
  activateOpen,
  freezeOpen,
  unfreezeOpen,
  open,
}: MenuProps) => {
  return (
    <Can any={["accounts.freeze","accounts.toggle-status"]}>
      <Menu shadow="md" width={150}>
        <MenuTarget>
          <UnstyledButton>
            <IconDotsVertical size={17} />
          </UnstyledButton>
        </MenuTarget>
  
        <MenuDropdown>
          {/* <Link href={`/admin/accounts/${id}`}>
            <MenuItem
              fz={10}
              c="#667085"
              leftSection={
                <IconEye style={{ width: rem(14), height: rem(14) }} />
              }
            >
              View
            </MenuItem>
          </Link> */}
  
          <Can do="accounts.freeze">
            <MenuItem
              onClick={() => {
                setRowId(id);
                if (status === "FROZEN") return unfreezeOpen();
                freezeOpen();
              }}
              fz={10}
              c="#667085"
              leftSection={
                <IconBrandLinktree style={{ width: rem(14), height: rem(14) }} />
              }
            >
              {status === "FROZEN" ? "Unfreeze" : "Freeze"}
            </MenuItem>
          </Can>
  
          <Can do="accounts.toggle-status">
            <MenuItem
              onClick={() => {
                setRowId(id);
                if (status === "INACTIVE") return activateOpen();
                open();
              }}
              fz={10}
              c="#667085"
              leftSection={
                <IconTrash style={{ width: rem(14), height: rem(14) }} />
              }
            >
              {status === "INACTIVE" ? "Activate" : "Deactivate"}
            </MenuItem>
          </Can>
        </MenuDropdown>
      </Menu>
    </Can>
  );
};
