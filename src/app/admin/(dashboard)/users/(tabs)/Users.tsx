"use client";
import Cookies from "js-cookie";

import {
  Group,
  Menu,
  MenuDropdown,
  MenuItem,
  MenuTarget,
  TableTd,
  TableTr,
  UnstyledButton,
  rem,
} from "@mantine/core";
import {
  IconDotsVertical,
  IconListTree,
  IconPlus,
  IconShieldLock,
  IconUserEdit,
  IconAdjustmentsHorizontal,
} from "@tabler/icons-react";

import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);
import { useRouter, useSearchParams } from "next/navigation";

import { AdminData, useAdmins } from "@/lib/hooks/admins";
import AssignRoleModal from "@/ui/section/roles/Modals/AssignRoleModal";
import AdminPrivilegesDrawer from "@/ui/section/roles/Drawers/AdminPrivilegesDrawer";
import {
  adminRolesApi,
  isRoleActive,
  useAdminAccess,
  useAdminRoles,
} from "@/lib/hooks/adminRoles";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import ModalComponent from "../modals/modal";
import { useForm, zodResolver } from "@mantine/form";
import { newAdmin } from "@/lib/schema";
import { z } from "zod";
import { FilterSchema, FilterType, FilterValues } from "@/lib/schema";
import axios from "axios";
import { Fragment, useRef, useState } from "react";
import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";

import Filter from "@/ui/components/Filter";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import PaginationComponent from "@/ui/components/Pagination";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";

import { SearchInput, TextBox } from "@/ui/components/Inputs";
import { BadgeComponent } from "@/ui/components/Badge";
import { calculateTotalPages } from "@/lib/utils";

const required = (label: string) =>
  z.string().trim().min(1, `${label} is required`);

// Update Details: name and email
const editAdminSchema = z.object({
  firstName: required("First name"),
  lastName: required("Last name"),
  email: required("Email").email("Please provide a valid email"),
});

// Invite: every field, including a password and a role from the roles table
const inviteAdminSchema = editAdminSchema.extend({
  password: required("Password"),
  role: required("Role"),
});

export default function Users() {
  const searchParams = useSearchParams();
  const { push } = useRouter();
  const { handleError, handleSuccess } = useNotification();
  const { can, currentAdminId } = useAdminAccess();
  const [tab, setTab] = useState<string | null>("Users");

  const { email, lastName, firstName, status, date, endDate } =
    Object.fromEntries(searchParams.entries());

  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 1000);

  const router = useRouter();
  const obj = {
    lastName,
    firstName,
    email,
    status: status ? status.toUpperCase() : "",
    endDate: endDate ? dayjs(endDate).format("YYYY-MM-DD") : "",
    date: date ? dayjs(date).format("YYYY-MM-DD") : "",
    search: debouncedSearch,
    page: active,
    limit: parseInt(limit ?? "10", 10),
  };
  const { loading, users, revalidate, meta } = useAdmins(obj);

  // {
  //   ...(date && { date: dayjs(date).format("YYYY-MM-DD") }),
  //   ...(endDate && { endDate: dayjs(endDate).format("YYYY-MM-DD") }),
  //   ...(status && { status: status.toUpperCase() }),
  //   ...(email && { email }),
  //   ...(firstName && { firstName }),
  //   ...(lastName && { lastName }),
  //   ...(debouncedSearch && { search: debouncedSearch }),
  //   page: active,
  //   limit: parseInt(limit ?? "10", 10),
  // }

  // const params = new URLSearchParams(obj);

  // console.log(sanitizeURL(obj));

  const [opened, { open, close }] = useDisclosure(false);
  const [openedFilter, { toggle }] = useDisclosure(false);
  const [assignOpened, { open: openAssign, close: closeAssign }] =
    useDisclosure(false);
  const [assignAdmin, setAssignAdmin] = useState<AdminData | null>(null);
  const [privilegesOpened, { open: openPrivileges, close: closePrivileges }] =
    useDisclosure(false);
  const [privilegesAdmin, setPrivilegesAdmin] = useState<AdminData | null>(null);

  const [processing, setProcessing] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [id, setId] = useState("");

  // Invite needs every field; Update Details has no password or role field.
  // The schema is picked when the form validates, so it follows isEdit.
  const isEditRef = useRef(isEdit);
  isEditRef.current = isEdit;
  const form = useForm({
    initialValues: newAdmin,
    validate: (values) =>
      zodResolver(isEditRef.current ? editAdminSchema : inviteAdminSchema)(
        values
      ),
  });

  const filterForm = useForm<FilterType>({
    initialValues: FilterValues,
    validate: zodResolver(FilterSchema),
  });

  // Role choices for the invite form, from the Roles & Permissions table
  const { roles: roleList, loading: rolesLoading } = useAdminRoles({
    page: 1,
    limit: 100,
  });
  const roleOptions = (roleList ?? [])
    .filter(isRoleActive)
    .map((r) => ({ value: r.id, label: r.title }));

  const openInvite = () => {
    // start empty, even after "Update Details" filled the form
    form.reset();
    setIsEdit(false);
    open();
  };

  const addAdmin = async () => {
    setProcessing(true);

    try {
      const { hasErrors } = form.validate();
      if (hasErrors) {
        return;
      }

      // the form's role is a role id from the roles table
      const { role: roleId, ...details } = form.values;
      if (!roleId) {
        form.setFieldError("role", "Role is required");
        return;
      }

      // create them as a regular admin, then give them the chosen role
      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URL}/admin/new-admin`,
        { ...details, role: "Admin" },
        { headers: { Authorization: `Bearer ${Cookies.get("auth")}` } }
      );

      const newAdminId: string | undefined = data?.data?.id;
      if (newAdminId) {
        try {
          await adminRolesApi.assignToAdmin(newAdminId, [roleId]);
        } catch (error) {
          handleError(
            "Admin added, but the role wasn't assigned",
            `${parseError(error)} Use "Assign Role" on their row to try again.`
          );
        }
      } else {
        handleError(
          "Admin added, but the role wasn't assigned",
          'Use "Assign Role" on their row to give them a role.'
        );
      }

      revalidate();
      close();
      form.reset();
      handleSuccess("Successful! Admin Added", "Admin added successfully");
      router.push("/admin/users");
    } catch (error) {
      handleError("An error occurred", parseError(error));
    } finally {
      setProcessing(false);
    }
  };

  const editAdmin = async (id: string) => {
    setProcessing(true);

    try {
      const { hasErrors, errors } = form.validate();
      if (hasErrors) {
        return;
      }
      const { password, ...rest } = form.values;

      await axios.patch(
        `${process.env.NEXT_PUBLIC_SERVER_URL}/admin/admin/${id}`,
        { ...rest },
        { headers: { Authorization: `Bearer ${Cookies.get("auth")}` } }
      );

      revalidate();
      close();
      handleSuccess(
        "Successful! Admin Updated",
        "Admin details updated successfully"
      );

      router.push("/admin/users");
      form.reset();
    } catch (error) {
      handleError("An error occurred", parseError(error));
    } finally {
      setProcessing(false);
    }
  };

  const menuItems = [
    // {
    //   text: "View",
    //   icon: <IconEye style={{ width: rem(14), height: rem(14) }} />,
    //   link: true,
    //   href: "/admin/businesses",
    // },
    ...(can("admins.edit")
      ? [
          {
            text: "Update Details",
            icon: (
              <IconUserEdit style={{ width: rem(14), height: rem(14) }} />
            ),
          },
        ]
      : []),
    ...(can("admins.assign-roles")
      ? [
          {
            text: "Assign Role",
            icon: (
              <IconShieldLock style={{ width: rem(14), height: rem(14) }} />
            ),
          },
          // allow / deny single privileges on top of their roles
          {
            text: "Manage Privileges",
            icon: (
              <IconAdjustmentsHorizontal
                style={{ width: rem(14), height: rem(14) }}
              />
            ),
          },
        ]
      : []),
    // {
    //   text: "Deactivate",
    //   icon: <IconUserX style={{ width: rem(14), height: rem(14) }} />,
    // },
  ];

  // the actions this admin may take on a row; nobody can change their own
  // roles or privileges, and a Super Admin already has every privilege
  const rowMenuItems = (row: AdminData) =>
    menuItems.filter((item) => {
      if (item.text === "Assign Role" || item.text === "Manage Privileges") {
        if (row.id === currentAdminId) return false;
      }
      if (item.text === "Manage Privileges") {
        // a Super Admin already has everything
        if (row.role?.toLowerCase().replace(/[^a-z]/g, "") === "superadmin")
          return false;
        // privileges are adjusted on top of roles: no role, nothing to manage
        if (Array.isArray(row.roles) && row.roles.length === 0) return false;
      }
      return true;
    });

  const handleRowClick = (id: string) => {
    push(`/admin/users/${id}`);
  };

  const handleEdit = (data: typeof newAdmin, id: string) => {
    form.setValues(data);
    open();
    setIsEdit(true);
    setId(id);
  };

  const rows = users.map((element, index) => (
    <TableTr
      key={index}
      onClick={() => handleRowClick(element.id)}
      style={{ cursor: "pointer" }}
    >
      <TableTd tt="lowercase" style={{ wordBreak: "break-word" }} w="20%">
        {element.email}
      </TableTd>
      <TableTd>{element.firstName}</TableTd>
      <TableTd>{element.lastName}</TableTd>
      <TableTd tt="capitalize">{element.role.toLowerCase()}</TableTd>
      <TableTd>{dayjs(element.createdAt).format("ddd DD MMM YYYY")}</TableTd>
      <TableTd>
        {element.lastLogIn ? dayjs(element.lastLogIn).fromNow() : "Nil"}
      </TableTd>

      <TableTd>
        <BadgeComponent status={element.status || "ACTIVE"} active />
      </TableTd>

      <TableTd onClick={(e) => e.stopPropagation()}>
        {/* no actions allowed on this row: no menu */}
        {rowMenuItems(element).length > 0 && (
        <Menu shadow="md" width={170}>
          <MenuTarget>
            <UnstyledButton>
              <IconDotsVertical size={17} />
            </UnstyledButton>
          </MenuTarget>

          <MenuDropdown>
            {rowMenuItems(element).map((items, index) => {
              // if (items.link)
              //   return (
              //     <Link key={index} href={`${items.href}/${element.id}`}>
              //       <MenuItem
              //         key={index}
              //         fz={10}
              //         c="#667085"
              //         leftSection={items.icon}
              //       >
              //         {items.text}
              //       </MenuItem>
              //     </Link>
              //   );

              return (
                <MenuItem
                  key={index}
                  fz={10}
                  c="#667085"
                  leftSection={items.icon}
                  onClick={() => {
                    if (items.text === "Manage Privileges") {
                      setPrivilegesAdmin(element);
                      return openPrivileges();
                    }
                    if (items.text === "Assign Role") {
                      setAssignAdmin(element);
                      return openAssign();
                    }
                    if (items.text === "Update Details")
                      return handleEdit(
                        {
                          email: element.email,
                          firstName: element.firstName,
                          lastName: element.lastName,
                          role: element.role,
                          password: "",
                        },
                        element.id
                      );
                  }}
                >
                  {items.text}
                </MenuItem>
              );
            })}
          </MenuDropdown>

          {/* <ModalComponent
            action={isEdit ? () => editAdmin(element.id) : addAdmin}
            processing={processing}
            opened={opened}
            close={close}
            form={form}
            isEdit={isEdit}
            setIsEdit={setIsEdit}
          /> */}
        </Menu>
        )}
      </TableTd>
    </TableTr>
  ));

  return (
    <Fragment>
      <Group justify="space-between" mt={28}>
        <SearchInput search={search} setSearch={setSearch} />

        <Group gap={12}>
          <SecondaryBtn
            text="Filter"
            action={toggle}
            icon={IconListTree}
            fw={600}
          />
          {can("admins.invite") && (
            <PrimaryBtn
              text="Invite New User"
              action={openInvite}
              icon={IconPlus}
            />
          )}
        </Group>
      </Group>

      <Filter<FilterType>
        opened={openedFilter}
        toggle={toggle}
        form={filterForm}
        customStatusOption={["Active", "Inactive"]}
      >
        <TextBox placeholder="Email" {...filterForm.getInputProps("email")} />
        <TextBox
          placeholder="First Name"
          {...filterForm.getInputProps("firstName")}
        />
        <TextBox
          placeholder="Last Name"
          {...filterForm.getInputProps("lastName")}
        />
      </Filter>

      <TableComponent
        head={tableHeaders}
        rows={rows}
        loading={loading}
        layout="auto"
      />
      <EmptyTable
        loading={loading}
        rows={rows}
        title="There are no users"
        text="When a user is added, they will appear here."
      />
      <PaginationComponent
        active={active}
        setActive={setActive}
        setLimit={setLimit}
        limit={limit}
        total={calculateTotalPages(limit, meta?.total)}
      />

      <ModalComponent
        action={isEdit ? () => editAdmin(id) : addAdmin}
        processing={processing}
        opened={opened}
        close={close}
        form={form}
        isEdit={isEdit}
        setIsEdit={setIsEdit}
        roleOptions={roleOptions}
        rolesLoading={rolesLoading}
      />

      <AssignRoleModal
        admin={assignAdmin}
        opened={assignOpened}
        close={closeAssign}
        onAssigned={revalidate}
      />

      <AdminPrivilegesDrawer
        admin={privilegesAdmin}
        opened={privilegesOpened}
        close={closePrivileges}
      />

      {/* <ModalComponent
        action={isEdit ? editAdmin : addAdmin}
        processing={processing}
        opened={opened}
        close={close}
        form={form}
        isEdit={isEdit}
      /> */}
    </Fragment>
  );
}

const tableHeaders = [
  "Email",
  "First Name",
  "Last Name",
  "Role",
  "Date Created",
  "Last Active",
  "Status",
  "Action",
];

// <Tabs
//   // defaultValue="Logs"
//   value={tab}
//   onChange={setTab}
//   variant="pills"
//   classNames={{
//     root: stylesTab.tabs,
//     list: stylesTab.tabs__list,
//     tab: stylesTab.tab,
//   }}
//   mt={24}
// >
//   <TabsList>
//     {tabs.map((tab) => (
//       <TabsTab
//         key={tab.title}
//         value={tab.value || tab.title}
//         leftSection={tab.icon}
//       >
//         {tab.title}
//       </TabsTab>
//     ))}
//   </TabsList>

//   <TabsPanel value="Logs">
//     <main className={styles.main}>
//       {/* <Breadcrumbs items={[{ title: "Users", href: "/admin/users" }]} /> */}

//       <div className={styles.table__container}>
//         <div className={styles.container__header}>
//           <Text fz={18} fw={600}>
//             User Management
//           </Text>
//         </div>

//         <Group justify="space-between" mt={28}>
//           <TextInput
//             placeholder="Search here..."
//             leftSectionPointerEvents="none"
//             leftSection={searchIcon}
//             w={324}
//             styles={{ input: { border: "1px solid #F5F5F5" } }}
//             // classNames={{ wrapper: styles.search, input: styles.input__search }}
//             value={search}
//             onChange={(e) => setSearch(e.currentTarget.value)}
//           />

//           <Group gap={12}>
//             <SecondaryBtn text="Filter" action={toggle} icon={IconListTree} />
//             <PrimaryBtn
//               text="Invite New User"
//               action={() => {
//                 open();
//                 setIsEdit(false);
//               }}
//               icon={IconPlus}
//             />
//           </Group>
//         </Group>

//         <Filter<BusinessFilterType>
//           opened={openedFilter}
//           toggle={toggle}
//           form={filterForm}
//         />

//         <TableComponent head={tableHeaders} rows={rows} loading={loading} />

//         <EmptyTable
//           loading={loading}
//           rows={rows}
//           title="There are no users"
//           text="When a user is added, they will appear here."
//         />

//         <PaginationComponent
//           active={active}
//           setActive={setActive}
//           setLimit={setLimit}
//           limit={limit}
//           total={Math.ceil((meta?.total ?? 1) / parseInt(limit ?? "10", 10))}
//         />
//       </div>

//       {/* <ModalComponent
//       action={isEdit ? editAdmin : addAdmin}
//       processing={processing}
//       opened={opened}
//       close={close}
//       form={form}
//       isEdit={isEdit}
//     /> */}
//     </main>
//   </TabsPanel>
//   <TabsPanel value="Notifications">
//     <Text>Hello world</Text>
//   </TabsPanel>
// </Tabs>;
