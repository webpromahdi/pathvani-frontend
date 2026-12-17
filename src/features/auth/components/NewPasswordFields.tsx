import PasswordInput from "./PasswordInput";
import PasswordRequirements from "./PasswordRequirements";
import TextField from "./TextField";

export interface ControlledPasswordFieldProps {
	name: string;
	value: string;
	onChange: (value: string) => void;
	onBlur: () => void;
	error?: string;
}

type NewPasswordFieldsProps = {
	idPrefix: string;
	passwordField: ControlledPasswordFieldProps;
	confirmField: ControlledPasswordFieldProps;
	passwordLabel?: string;
	confirmLabel?: string;
};

export default function NewPasswordFields({
	idPrefix,
	passwordField,
	confirmField,
	passwordLabel = "New password",
	confirmLabel = "Confirm new password",
}: NewPasswordFieldsProps) {
	const passwordId = `${idPrefix}-password`;
	const passwordRulesId = `${idPrefix}-password-rules`;
	const passwordErrorId = `${passwordId}-error`;
	const confirmId = `${idPrefix}-confirm`;
	const confirmErrorId = `${confirmId}-error`;

	return (
		<>
			<TextField
				id={passwordId}
				label={passwordLabel}
				error={passwordField.error}
				hint={
					<PasswordRequirements
						id={passwordRulesId}
						value={passwordField.value}
					/>
				}
				control={
					<PasswordInput
						id={passwordId}
						name={passwordField.name}
						autoComplete="new-password"
						placeholder="Create a new password"
						value={passwordField.value}
						onChange={(e) => passwordField.onChange(e.target.value)}
						onBlur={passwordField.onBlur}
						aria-invalid={passwordField.error ? true : undefined}
						aria-describedby={
							passwordField.error
								? `${passwordRulesId} ${passwordErrorId}`
								: passwordRulesId
						}
					/>
				}
			/>
			<TextField
				id={confirmId}
				label={confirmLabel}
				error={confirmField.error}
				control={
					<PasswordInput
						id={confirmId}
						name={confirmField.name}
						autoComplete="new-password"
						placeholder="Repeat your new password"
						value={confirmField.value}
						onChange={(e) => confirmField.onChange(e.target.value)}
						onBlur={confirmField.onBlur}
						aria-invalid={confirmField.error ? true : undefined}
						aria-describedby={confirmField.error ? confirmErrorId : undefined}
					/>
				}
			/>
		</>
	);
}
