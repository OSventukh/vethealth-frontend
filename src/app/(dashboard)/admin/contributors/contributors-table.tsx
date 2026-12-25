import { api } from "@/api";
import { DataTable } from "@/components/ui/DataTable";
import { auth } from "@/lib/session/auth";
import { contributorColumns } from "./columns";

const DEFAULT_PAGE_SIZE = 10;

export type ContributorsSearchParams = {
	page?: string;
	size?: string;
	name?: string;
};

type Props = {
	searchParams: Promise<ContributorsSearchParams>;
};

export async function ContributorsTable({ searchParams }: Props) {
	const [params, session] = await Promise.all([searchParams, auth()]);
	const contributors =
		(await api.contributors.getMany({ token: session?.token })) ?? [];

	const search = params.name?.toLowerCase() ?? "";
	const found = contributors.filter(({ name }) =>
		name.toLowerCase().includes(search),
	);
	const page = Math.max(Number(params.page) || 1, 1);
	const size = Number(params.size) || DEFAULT_PAGE_SIZE;

	return (
		<DataTable
			columns={contributorColumns}
			data={found.slice((page - 1) * size, page * size)}
			pageCount={Math.max(Math.ceil(found.length / size), 1)}
			searchField="name"
		/>
	);
}
