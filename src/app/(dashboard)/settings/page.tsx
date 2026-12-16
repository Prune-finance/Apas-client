"use client";
import { Paper, Tabs, TabsList, TabsPanel, TabsTab, Text } from "@mantine/core";
import {
  IconKey,
  IconLock,
  IconPassword,
  IconSearch,
  IconTags,
} from "@tabler/icons-react";

import { useRouter, useSearchParams } from "next/navigation";

import styles from "@/components/settings/styles/styles.module.scss";

import { useUsers } from "@/lib/hooks/admins";
import { useDisclosure } from "@mantine/hooks";
import ModalComponent from "@/components/settings/modal";
import { useForm, zodResolver } from "@mantine/form";
import { newUser, validateNewUser } from "@/lib/schema";
import { Suspense, useState } from "react";
import Keys from "@/components/settings/tabs/keys";
import useNotification from "@/lib/hooks/notification";
import Pricing from "@/components/settings/tabs/pricing";
import TransactionPin from "@/components/settings/tabs/pin";
import ChangePasswordForm from "@/components/settings/forms/ChangePasswordForm";

import { inviteUser } from "@/lib/api/settings";

function Users() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab");

  const { revalidate } = useUsers();
  const { handleSuccess, handleError } = useNotification();
  const [opened, { open, close }] = useDisclosure(false);
  const searchIcon = <IconSearch style={{ width: 20, height: 20 }} />;

  const [processing, setProcessing] = useState(false);

  const form = useForm({
    initialValues: newUser,
    validate: zodResolver(validateNewUser),
  });

  const addAdmin = async () => {
    setProcessing(true);

    try {
      const { hasErrors, errors } = form.validate();
      if (hasErrors) {
        return;
      }

      await inviteUser({ email: form.values.email });

      revalidate();
      close();
      router.push("/users");
    } catch (error) {
      console.log(error);
    } finally {
      setProcessing(false);
    }
  };

  const tabs = [
    { title: "Change Password", value: "Password", icon: IconLock },
    { title: "API Keys & Webhooks", value: "Keys", icon: IconKey },
    { title: "Pricing Plan", value: "Pricing", icon: IconTags },
    { title: "Transaction PIN", value: "Pin", icon: IconPassword },
  ];

  return (
    <main className={styles.main}>
      {/* <Breadcrumbs items={[{ title: "Settings", href: "/settings" }]} /> */}

      <Paper className={styles.table__container}>
        <div className={styles.container__header}>
          <Text fz={18} fw={600}>
            Settings
          </Text>

          {/* <Button
            onClick={open}
            leftSection={<IconPlus color="#344054" size={16} />}
            className={styles.login__cta}
            variant="filled"
            color="#D4F307"
          >
            Add New User
          </Button> */}
        </div>

        <Tabs
          mt={32}
          defaultValue={
            tabs.find((t) => t.value === tab)?.value ?? tabs[0].value
          }
          variant="pills"
          classNames={{
            root: styles.tabs,
            list: styles.tabs__list,
            tab: styles.tab,
          }}
        >
          <TabsList mb={20}>
            {tabs.map((tab, index) => (
              <TabsTab
                key={index}
                value={tab.value}
                leftSection={<tab.icon size={14} />}
              >
                {tab.title}
              </TabsTab>
            ))}
          </TabsList>

          <TabsPanel value="Password">
            <ChangePasswordForm />
          </TabsPanel>

          <TabsPanel value="Keys">
            <Keys />
          </TabsPanel>

          <TabsPanel value="Pricing">
            <Pricing />
          </TabsPanel>

          <TabsPanel value="Pin" keepMounted={false}>
            <TransactionPin />
          </TabsPanel>

          {/* 

            <TabsPanel value="Shareholders">
              {business && (
                <Shareholders business={business} revalidate={revalidate} />
              )}
            </TabsPanel>

            <TabsPanel value="Accounts">
              <Accounts business={business} />
            </TabsPanel>

            <TabsPanel value="Keys">
              <Keys business={business} />
            </TabsPanel> */}
        </Tabs>
      </Paper>

      <ModalComponent
        action={addAdmin}
        processing={processing}
        opened={opened}
        close={close}
        form={form}
      />
    </main>
  );
}

export default function UserSuspense() {
  return (
    <Suspense>
      <Users />
    </Suspense>
  );
}
