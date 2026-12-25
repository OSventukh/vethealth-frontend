import { PenSquare } from "lucide-react";
import { Suspense } from "react";
import CreateButton from "@/components/ui/create-button";
import { DataTableSkeleton } from "@/components/ui/DataTable/TableSkeleton";
import {
	type ContributorsSearchParams,
	ContributorsTable,
} from "./contributors-table";

type Props = {
	searchParams: Promise<ContributorsSearchParams>;
};

export default function ContributorsPage({ searchParams }: Props) {
	return (
		<>
			<CreateButton
				link="/admin/contributors/create"
				icon={<PenSquare size={20} />}
				text="Новий автор"
			/>
			<Suspense fallback={<DataTableSkeleton columnCount={3} />}>
				<ContributorsTable searchParams={searchParams} />
			</Suspense>
		</>
	);
}
