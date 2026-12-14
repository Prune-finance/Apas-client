import TabsComponent from "@/ui/components/Tabs";
import React from "react";
import { Access } from "@/components/admin/businesses/id/tabs/requests/tabs/access";
import { BusinessData } from "@/lib/hooks/businesses";
import { TabsPanel } from "@mantine/core";
import { Debit } from "@/components/admin/businesses/id/tabs/requests/tabs/debit";
import { OtherRequests } from "@/components/admin/businesses/id/tabs/requests/tabs/requests";

export const Requests = ({ business }: { business: BusinessData | null }) => {
  return (
    <TabsComponent
      tabs={tabs}
      fz={12}
      fw={600}
      tt="uppercase"
      mt={32}
      styles={{ list: { marginBottom: 28 } }}
    >
      <TabsPanel value="services">
        <Access />
      </TabsPanel>

      <TabsPanel value="debit">
        <Debit />
      </TabsPanel>

      <TabsPanel value="other requests">
        <OtherRequests />
      </TabsPanel>
    </TabsComponent>
  );
};

const tabs = [
  { value: "services" },
  { value: "debit" },
  { value: "other requests" },
];
