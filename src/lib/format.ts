export function formatCurrency(amount: number, currency: string) {
	if (currency === "BDT") {
		return `৳${new Intl.NumberFormat("en-US").format(amount)}`;
	}
	return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
		amount,
	);
}

export function maskEmail(email: string) {
	const [local, domain] = email.split("@");
	if (!local || !domain) return email;
	const visible = local.slice(0, Math.min(2, local.length));
	return `${visible}${"•".repeat(Math.max(local.length - visible.length, 3))}@${domain}`;
}
