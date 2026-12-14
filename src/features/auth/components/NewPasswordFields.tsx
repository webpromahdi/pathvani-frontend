import type { FieldErrors, UseFormRegister } from "react-hook-form"
import PasswordInput from "./PasswordInput"
import PasswordRequirements from "./PasswordRequirements"
import TextField from "./TextField"

type NewPasswordValues = { password: string; confirmPassword: string }

type NewPasswordFieldsProps<T extends NewPasswordValues> = {
  idPrefix: string
  register: UseFormRegister<T>
  errors: FieldErrors<T>
  password: string
}

export default function NewPasswordFields<T extends NewPasswordValues>({
  idPrefix,
  register,
  errors,
  password,
}: NewPasswordFieldsProps<T>) {
  const reg = register as unknown as UseFormRegister<NewPasswordValues>
  const errs = errors as FieldErrors<NewPasswordValues>
  return (
    <>
      <TextField
        id={`${idPrefix}-password`}
        label="New password"
        error={errs.password?.message}
        hint={<PasswordRequirements id={`${idPrefix}-password-rules`} value={password} />}
        control={
          <PasswordInput
            id={`${idPrefix}-password`}
            autoComplete="new-password"
            placeholder="Create a new password"
            aria-invalid={errs.password ? true : undefined}
            aria-describedby={`${idPrefix}-password-rules`}
            {...reg("password")}
          />
        }
      />
      <TextField
        id={`${idPrefix}-confirm`}
        label="Confirm new password"
        error={errs.confirmPassword?.message}
        control={
          <PasswordInput
            id={`${idPrefix}-confirm`}
            autoComplete="new-password"
            placeholder="Repeat your new password"
            aria-invalid={errs.confirmPassword ? true : undefined}
            aria-describedby={errs.confirmPassword ? `${idPrefix}-confirm-error` : undefined}
            {...reg("confirmPassword")}
          />
        }
      />
    </>
  )
}
