import {
  Checkbox,
  CheckboxProps,
  Flex,
  Group,
  NumberInput,
  NumberInputProps,
  PasswordInput,
  PasswordInputProps,
  Radio,
  rem,
  Select,
  SelectProps,
  Text,
  Textarea,
  TextareaProps,
  TextInput,
  TextInputProps,
  ThemeIcon,
  Tooltip,
} from "@mantine/core";
import { useIsomorphicEffect } from "@mantine/hooks";
import { useRef } from "react";
import classes from "./input.module.scss";
import passwordClasses from "./password.module.scss";

/** The smallest a long value is shrunk to (px). */
const FIT_MIN_FONT = 12;

/**
 * Long values (a long name, an IBAN…) step the input's text down a pixel at a
 * time until they fit, to FIT_MIN_FONT; past that they scroll as before. Short
 * values keep the normal size.
 */
function useFitText(value: unknown, enabled: boolean) {
  const ref = useRef<HTMLInputElement>(null);
  useIsomorphicEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const fit = () => {
      el.style.fontSize = "";
      let size = parseFloat(getComputedStyle(el).fontSize) || 14;
      while (el.scrollWidth > el.clientWidth && size > FIT_MIN_FONT) {
        size -= 1;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    // and again when the field changes width (window resize, layout)
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    observer?.observe(el);
    return () => observer?.disconnect();
  }, [value, enabled]);
  return ref;
}
import { requiredPlaceholder, showAsterisk } from "./required-placeholder";
import styles from "./styles.module.scss";
import profile_styles from "./profile.module.scss";
import { DateInput, DateInputProps } from "@mantine/dates";
import dayjs from "dayjs";

import { SelectCountryDialCode } from "../SelectDropdownSearch";
import { UseFormReturnType } from "@mantine/form";
import { IconHelp } from "@tabler/icons-react";

const getStandardStyles = (hasError?: boolean) => ({
  input: {
    height: "48px",
    border: `1px solid ${hasError ? "var(--mantine-color-error)" : "var(--prune-text-gray-100)"}`,
    borderRadius: "8px",
    paddingLeft: "15px",
    paddingRight: "15px",
    fontSize: "14px",
    color: "var(--prune-text-gray-700)",
  },
});

interface TextInputWithInsideLabelProps extends TextInputProps {
  standard?: boolean;
  /** shrink the text of a long value so it fits (default on) */
  fitText?: boolean;
}
export const TextInputWithInsideLabel = ({
  standard,
  fitText = true,
  ...props
}: TextInputWithInsideLabelProps) => {
  const fitRef = useFitText(props.value, fitText && !standard);
  if (standard) {
    const { label, ...inputProps } = props;
    return (
      <TextInput
        label={label}
        placeholder={inputProps.placeholder ?? (typeof label === "string" ? label : undefined)}
        styles={getStandardStyles(!!inputProps.error)}
        {...inputProps}
        withAsterisk={showAsterisk(inputProps, label)}
      />
    );
  }
  return (
    <TextInput
      {...props}
      ref={fitRef}
      withAsterisk={showAsterisk(props, props.label)}
      placeholder={requiredPlaceholder(
        props.placeholder ?? (typeof props.label === "string" ? props.label : " "),
        props
      )}
      classNames={classes}
      styles={props.error ? { input: { borderColor: "var(--mantine-color-error)" } } : undefined}
    />
  );
};

/** A password field with the same floating label as TextInputWithInsideLabel. */
export const PasswordInputWithInsideLabel = (props: PasswordInputProps) => (
  <PasswordInput
    {...props}
    withAsterisk={showAsterisk(props, props.label)}
    // a blank placeholder: the label stands in for it until something is typed
    placeholder=" "
    classNames={passwordClasses}
  />
);

interface NumberInputWithInsideLabelProps extends NumberInputProps {}

export const NumberInputWithInsideLabel = ({
  ...props
}: NumberInputWithInsideLabelProps) => {
  return (
    <NumberInput
      {...props}
      withAsterisk={showAsterisk(props, props.label)}
      placeholder={requiredPlaceholder(
        props.placeholder ?? (typeof props.label === "string" ? props.label : "Enter number"),
        props
      )}
      classNames={classes}
      thousandSeparator=","
      min={0}
    />
  );
};
interface SelectInputWithInsideLabelProps extends SelectProps {
  standard?: boolean;
}
export const SelectInputWithInsideLabel = ({
  standard,
  fitText = true,
  ...props
}: SelectInputWithInsideLabelProps & { fitText?: boolean }) => {
  // a long choice (e.g. a bank's full name) shrinks to fit, as in the text inputs
  const fitRef = useFitText(props.value, fitText && !standard);
  if (standard) {
    const { label, ...inputProps } = props;
    return (
      <Select
        label={label}
        placeholder={inputProps.placeholder ?? (typeof label === "string" ? `Select ${label}` : "Select")}
        styles={getStandardStyles(!!inputProps.error)}
        {...inputProps}
        withAsterisk={showAsterisk(inputProps, label)}
      />
    );
  }
  return (
    <Select
      classNames={classes}
      styles={props.error ? { input: { borderColor: "var(--mantine-color-error)" } } : undefined}
      {...props}
      ref={fitRef}
      withAsterisk={showAsterisk(props, props.label)}
      placeholder={requiredPlaceholder(
        props.placeholder ?? (typeof props.label === "string" ? props.label : "Select"),
        props
      )}
    />
  );
};

interface DateInputWithInsideLabelProps extends DateInputProps {
  standard?: boolean;
  minimumAge?: number;
}
export const DateInputWithInsideLabel = ({ standard, minimumAge, ...rawProps }: DateInputWithInsideLabelProps) => {
  // Some forms (e.g. the admin People step) store an empty date as "" — treat that, and
  // any unparsable string, as "no date" so the calendar opens at the age cutoff
  // instead of an invalid month. Date strings from the API are converted to Date.
  const toDate = (v: unknown) => {
    if (v === "" || v === undefined || v === null) return v === undefined ? undefined : null;
    const d = v instanceof Date ? v : dayjs(v as string).toDate();
    return isNaN(d.getTime()) ? null : d;
  };
  const props = {
    ...rawProps,
    ...("value" in rawProps ? { value: toDate(rawProps.value) } : {}),
    ...("defaultValue" in rawProps ? { defaultValue: toDate(rawProps.defaultValue) } : {}),
  } as typeof rawProps;
  const ageCutoff = minimumAge === undefined
    ? undefined
    : dayjs().subtract(minimumAge, "year").startOf("day").toDate();
  const maxDate = ageCutoff && (!props.maxDate || ageCutoff < props.maxDate)
    ? ageCutoff
    : props.maxDate;
  const calendarProps: Partial<DateInputProps> = {
    maxDate,
    defaultDate: props.defaultDate ?? props.value ?? props.defaultValue ?? ageCutoff,
    ...(ageCutoff && maxDate ? {
      getYearControlProps: (date: Date) => {
        const control = props.getYearControlProps?.(date);
        return dayjs(date).isAfter(maxDate, "year")
          ? { ...control, style: [control?.style, { visibility: "hidden" as const }] }
          : control ?? {};
      },
      getMonthControlProps: (date: Date) => {
        const control = props.getMonthControlProps?.(date);
        return dayjs(date).isAfter(maxDate, "month")
          ? { ...control, style: [control?.style, { visibility: "hidden" as const }] }
          : control ?? {};
      },
      getDayProps: (date: Date) => {
        const control = props.getDayProps?.(date);
        return dayjs(date).isAfter(maxDate, "day")
          ? { ...control, style: [control?.style, { visibility: "hidden" as const }] }
          : control ?? {};
      },
    } : {}),
  };
  if (standard) {
    const { label, ...inputProps } = props;
    return (
      <DateInput
        label={label}
        styles={getStandardStyles(!!inputProps.error)}
        placeholder="Select Date"
        {...inputProps}
        withAsterisk={showAsterisk(inputProps, label)}
        {...calendarProps}
      />
    );
  }
  return (
    <DateInput
      {...props}
      {...calendarProps}
      withAsterisk={showAsterisk(props, props.label)}
      placeholder={requiredPlaceholder(
        props.placeholder ?? (typeof props.label === "string" ? props.label : "Select Date"),
        props
      )}
      classNames={classes}
      styles={props.error ? { input: { borderColor: "var(--mantine-color-error)" } } : undefined}
    />
  );
};

interface TextareaWithInsideLabelProps extends TextareaProps {
  standard?: boolean;
}
export const TextareaWithInsideLabel = ({
  standard,
  ...props
}: TextareaWithInsideLabelProps) => {
  if (standard) {
    const { label, ...inputProps } = props;
    return (
      <Textarea
        label={label}
        placeholder={inputProps.placeholder ?? (typeof label === "string" ? label : undefined)}
        styles={{
          input: {
            border: `1px solid ${inputProps.error ? "var(--mantine-color-error)" : "var(--prune-text-gray-100)"}`,
            borderRadius: "8px",
            paddingLeft: "15px",
            paddingRight: "15px",
            fontSize: "14px",
            color: "var(--prune-text-gray-700)",
          },
        }}
        {...inputProps}
        withAsterisk={showAsterisk(inputProps, label)}
      />
    );
  }
  return (
    <Textarea
      {...props}
      withAsterisk={showAsterisk(props, props.label)}
      placeholder={requiredPlaceholder(
        props.placeholder ?? (typeof props.label === "string" ? props.label : " "),
        props
      )}
      classNames={classes}
    />
  );
};

interface PhoneNumberInputProps<T> {
  form: UseFormReturnType<T>;

  phoneNumberKey: keyof T & string;
  countryCodeKey: keyof T & string;
}

export const PhoneNumberInput = <T,>({
  form,
  phoneNumberKey,
  countryCodeKey,
}: PhoneNumberInputProps<T>) => {
  const select = (
    <SelectCountryDialCode
      height={54}
      value={form.getValues()[countryCodeKey] as string}
      setValue={(value: string) => {
        const [code] = value.split("-");

        form.setValues({
          [phoneNumberKey]: `+${code}`,
          [countryCodeKey]: value,
        } as Partial<T>);
      }}
    />
  );

  return (
    <NumberInput
      classNames={{ ...classes, input: styles.input, label: styles.label }}
      flex={1}
      withAsterisk
      type="tel"
      placeholder="00000000"
      value={form.values[phoneNumberKey] as string}
      onChange={(value) => {
        form.setValues({
          [phoneNumberKey]: `${value}`,
        } as Partial<T>);
      }}
      h="100%"
      error={form.errors[phoneNumberKey]}
      key={form.key(phoneNumberKey)}
      prefix={"+"}
      leftSection={select}
      hideControls
      leftSectionWidth={50}
      styles={{
        input: {
          paddingLeft: rem(60),
          height: rem(54),
          backgroundColor: "#fcfcfd",
          borderColor: "#f2f4f7",
          //         background-color: #fcfcfd;
          // border: 1px solid #f2f4f7;
        },
      }}
    />
  );
};

interface MakeInitiatorProps extends CheckboxProps {}
export const MakeInitiator = ({ ...props }: MakeInitiatorProps) => {
  return (
    <Flex align="center">
      <Checkbox
        label="Make this contact an initiator"
        labelPosition="right"
        color="var(--prune-primary-600)"
        styles={{
          label: { fontSize: "14px", fontWeight: 500 },
        }}
        {...props}
      />

      <Tooltip label="Initiator">
        <ThemeIcon
          variant="transparent"
          color="var(--prune-text-gray-500)"
          size={16}
        >
          <IconHelp />
        </ThemeIcon>
      </Tooltip>
    </Flex>
  );
};

interface ProfileTextInputProps extends TextInputProps {
  editing?: boolean;
}
export const ProfileTextInput = ({
  editing = false,
  ...props
}: ProfileTextInputProps) => {
  return (
    <TextInput
      styles={{
        input: {
          border: editing ? "1px solid var(--prune-text-gray-200)" : "none",
        },
      }}
      classNames={{
        input: profile_styles.profile_input,
        label: profile_styles.profile_label,
      }}
      w="100%"
      readOnly={!editing}
      {...props}
    />
  );
};

interface ProfileDateInputProps extends DateInputProps {
  editing?: boolean;
}
export const ProfileDateInput = ({
  editing = false,
  ...props
}: ProfileDateInputProps) => {
  return (
    <DateInput
      styles={{
        input: {
          border: editing ? "1px solid var(--prune-text-gray-200)" : "none",
        },
      }}
      classNames={{
        input: profile_styles.profile_input,
        label: profile_styles.profile_label,
      }}
      w="100%"
      maxDate={new Date()}
      readOnly={!editing}
      {...props}
    />
  );
};

interface ProfileTextareaProps extends TextareaProps {
  editing?: boolean;
}
export const ProfileTextarea = ({
  editing = false,
  ...props
}: ProfileTextareaProps) => {
  return (
    <Textarea
      styles={{
        input: {
          border: editing ? "1px solid var(--prune-text-gray-200)" : "none",
        },
      }}
      classNames={{
        input: profile_styles.profile_input,
        label: profile_styles.profile_label,
      }}
      w="100%"
      readOnly={!editing}
      minRows={4}
      maxRows={5}
      autosize
      {...props}
    />
  );
};

interface CustomRadioCardProps {
  label: string;
  value: string | number;
}

export const CustomRadioCard = ({ label, value }: CustomRadioCardProps) => {
  return (
    <Radio.Card
      value={String(value)}
      color="var(--prune-primary-700)"
      classNames={{ card: profile_styles.card }}
    >
      <Group wrap="nowrap" align="center" justify="space-between">
        <Text fz={14} fw={500} c="var(--prune-text-gray-800)">
          {label}
        </Text>
        <Radio.Indicator color="var(--prune-primary-700)" />
      </Group>
    </Radio.Card>
  );
};
