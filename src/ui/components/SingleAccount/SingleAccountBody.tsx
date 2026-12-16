import { Box, TabsPanel } from "@mantine/core";
import { Account, DefaultAccount } from "@/lib/hooks/accounts";
import { TransactionType } from "@/lib/hooks/transactions";
import { Dispatch, SetStateAction, useState } from "react";
import TabsComponent from "../Tabs";
import AccountDetails from "./(tabs)/AccountDetails";
import { Transactions } from "./(tabs)/Transactions";
import { Analytics } from "./(tabs)/Analytics";
import { BusinessData } from "@/lib/hooks/businesses";
import { Documents } from "./(tabs)/Documents";
import DefaultAccountDetails from "./(defaultTabs)/DefaultAccountDetails";
import { DefaultDocuments } from "./(defaultTabs)/DefaultDocuments";
import { AccountInfo } from "./AccountInfo";

export interface Meta {
  out: number;
  total: number;
  in: number;
  totalAmount: number;
}
interface SingleAccountProps {
  account: Account | null;
  transactions: TransactionType[];
  loading: boolean;
  loadingTrx: boolean;
  setChartFrequency: Dispatch<SetStateAction<string>>;
  business: BusinessData | null;
  admin?: boolean;
  payout?: boolean;
  isDefault?: boolean;
  trxMeta: Meta | null;
  children: React.ReactNode;
  accountID?: string;
  location?: string;
  isUser?: boolean;
  revalidate: () => Promise<void>;
  currency?: string;
  page?: number;
  limit?: string | null;
}

export const SingleAccountBody = ({
  account,
  transactions,
  loading,
  loadingTrx,
  setChartFrequency,
  currency = "EUR",
  business,
  admin,
  payout,
  isDefault,
  trxMeta,
  children,
  accountID,
  location,
  isUser,
  revalidate,
  page,
  limit,
}: SingleAccountProps) => {
  const tabs = [
    { value: "Account Details" },
    { value: "Transactions" },
    { value: "Statistics" },
    { value: "Documents" },
  ];

  return (
    <Box mt={32}>
      <AccountInfo
        currencyType={currency}
        account={account}
        loading={loading}
        loadingTrx={loadingTrx}
        payout={payout}
        trxMeta={trxMeta}
        isUser={isUser}
        revalidate={revalidate}
        main={location === "own-account" || location === "admin-default"}
        business={business}
      />

      <TabsComponent tabs={tabs} mt={40}>
        <TabsPanel value={tabs[0].value} mt={28}>
          <AccountDetails
            account={account}
            loading={loading}
            currency={currency}
          />
        </TabsPanel>
        <TabsPanel value={tabs[1].value}>
          <Transactions
            transactions={transactions}
            location={location ?? "admin-account"}
            loading={loadingTrx}
            payout={payout}
            meta={trxMeta}
            currencyType={currency}
            accountID={accountID}
            isUser={isUser}
            page={page}
            limit={limit}
          >
            {children}
          </Transactions>
        </TabsPanel>
        <TabsPanel value={tabs[2].value} mt={28}>
          <Analytics
            transactions={transactions}
            setChartFrequency={setChartFrequency}
          />
        </TabsPanel>
        {/* <TabsPanel value={tabs[3].value} mt={28}>
          <Documents account={account} admin={admin} />
        </TabsPanel> */}
      </TabsComponent>
    </Box>
  );
};

interface SingleDefaultAccountProps
  extends Omit<SingleAccountProps, "account"> {
  account: DefaultAccount | null;
  location?: string;
  accountType?: string;
  revalidateTrx?: () => void;
  onTabChange?: (tab: string | null) => void;
}

export const SingleDefaultAccountBody = ({
  account,
  transactions,
  loading,
  loadingTrx,
  setChartFrequency,
  business,
  admin,
  payout,
  isDefault,
  trxMeta,
  children,
  location,
  revalidate,
  revalidateTrx,
  isUser,
  accountType,
  currency,
  page,
  limit,
  onTabChange,
}: SingleDefaultAccountProps) => {
  /**
   * @description - Tabs for the default account
   * @type {Array<{ value: string }>} - An array of objects with the value key
   * @default - Account Details, Transactions, Statistics, Documents
   * @returns {Array<{ value: string }>} - An array of objects with the value key
   * @example - [{ value: "Account Details" }, { value: "Transactions" }, { value: "Statistics" }, { value: "Documents" }]
   */

  const [tab, setTab] = useState<string | null>("Account Details");
  const handleTabChange = (value: string | null) => {
    setTab(value);
    onTabChange?.(value);
  };

  const tabs: Array<{ value: string }> = [
    { value: "Account Details" },
    { value: "Transactions" },
    { value: "Statistics" },
    ...(!payout ? [{ value: "Documents" }] : []),
  ];

  console.log(location, accountType);
  return (
    <Box mt={32}>
      <AccountInfo
        account={account}
        loading={loading}
        loadingTrx={loadingTrx}
        payout={payout}
        trxMeta={trxMeta}
        isUser={!admin}
        revalidate={revalidate}
        main={location === "own-account" || location === "admin-default"}
        business={business}
        currencyType={currency ?? accountType}
      />

      <TabsComponent
        tabs={tabs}
        mt={40}
        showRefreshBtn
        refreshButtonIndex={tab}
        value={tab}
        onChange={handleTabChange}
        loading={loadingTrx}
        revalidate={revalidateTrx}
      >
        <TabsPanel value={tabs[0].value} mt={28}>
          <DefaultAccountDetails
            account={account}
            loading={loading}
            accountType={currency ?? accountType}
          />
        </TabsPanel>
        <TabsPanel value={tabs[1].value}>
          <Transactions
            accountID={account?.id}
            transactions={transactions}
            loading={loadingTrx}
            payout={payout}
            meta={trxMeta}
            // children={children}
            location={location ?? "default"}
            isUser={isUser}
            currencyType={account?.AccountRequests?.Currency?.symbol || currency || accountType}
            page={page}
            limit={limit}
          >
            {children}
          </Transactions>
        </TabsPanel>
        <TabsPanel value={tabs[2].value} mt={28}>
          <Analytics
            transactions={transactions}
            setChartFrequency={setChartFrequency}
            currencyType={account?.AccountRequests?.Currency?.symbol}
          />
        </TabsPanel>
        {!payout && (
          <TabsPanel value={tabs[3].value} mt={28}>
            <DefaultDocuments account={account} isDefault={isDefault} />
          </TabsPanel>
        )}
      </TabsComponent>
    </Box>
  );
};
