"use client";

import { ActionIcon, Flex, Modal, Select, Text, TextInput } from "@mantine/core";
import styles from "@/components/roles/styles/styles.module.scss";
import { IconMail, IconX } from "@tabler/icons-react";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import { useForm } from "@mantine/form";

/** "Invite a New User": name, email and role (the form lives here). */
export default function InviteUserModal({ openedInvite, closeInvite }: {
  openedInvite: boolean;
  closeInvite: () => void;
}) {
  const form = useForm({
    initialValues: newRoles,
    //   validate: zodResolver(validateNewAdmin),
  });

  return (
    <>
      <Modal
        opened={openedInvite}
        onClose={closeInvite}
        centered
        closeButtonProps={{
          icon: (
            <ActionIcon
              variant="light"
              color="var(--prune-text-gray-400)"
              radius="xl"
            >
              <IconX color="var(--prune-text-gray-600)" size={20} />
            </ActionIcon>
          ),
        }}
        size={570}
        padding={40}
        title={
          <Flex direction="column">
            <Text fz={24} fw={600}>
              Invite a New User
            </Text>
            <Text fz={14} c="#98A2B3" fw={400}>
              Invite a user to collaborate with you.
            </Text>
          </Flex>
        }
      >
        <Flex gap={20}>
          <TextInput
            label=""
            classNames={{ input: styles.input, label: styles.label }}
            placeholder="First Name"
            size="lg"
            flex={1}
            {...form.getInputProps("firstName")}
          />

          <TextInput
            classNames={{ input: styles.input, label: styles.label }}
            label=""
            placeholder="Last Name"
            flex={1}
            size="lg"
            {...form.getInputProps("lastName")}
          />
        </Flex>

        <Flex mt={24}>
          <TextInput
            classNames={{ input: styles.input, label: styles.label }}
            label=""
            placeholder="Email"
            flex={1}
            size="lg"
            {...form.getInputProps("email")}
            rightSection={<IconMail color="#667085" size={14} />}
          />
        </Flex>

        <Flex mt={24}>
          <Select
            placeholder="Role"
            classNames={{ input: styles.input, label: styles.label }}
            flex={1}
            label=""
            size="lg"
            data={["Admin", "Superadmin"]}
            {...form.getInputProps("role")}
          />
        </Flex>

        <Flex mb={16} mt={30} justify="flex-end" w="100%" gap={15}>
          <SecondaryBtn
            text="Cancel"
            action={() => {}}
            fw={600}
            h={40}
            w={106}
          />

          <PrimaryBtn
            text={"Submit"}
            loading={false}
            type="submit"
            fw={600}
            h={40}
            w={122}
          />
        </Flex>
      </Modal>
    </>
  );
}

const newRoles = {
  email: "",
  firstName: "",
  lastName: "",
  role: "",
  password: "",
};
