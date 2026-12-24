export function parsePage(value?: string): number {
	const parsed = Number.parseInt(value ?? "1", 10);
	return Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
}
