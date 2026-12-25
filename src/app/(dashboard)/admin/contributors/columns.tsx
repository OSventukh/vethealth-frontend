"use client";
import Link from "next/link";
import type { ContributorResponse } from "@/api/types/contributors.type";
import { RowActions } from "@/app/(dashboard)/admin/components/row-actions";
import type { DataTableColumnDef } from "@/components/ui/DataTable/features";
import { deleteContributorAction } from "./actions/contributor.action";

export const contributorColumns: DataTableColumnDef<ContributorResponse>[] = [
	{
		accessorKey: "name",
		header: "Ім'я",
		cell: ({ row }) => (
			<Link href={`/admin/contributors/edit/${row.original.id}`}>
				{row.original.name}
			</Link>
		),
	},
	{
		accessorKey: "position",
		header: "Посада",
	},
	{
		id: "actions",
		cell: ({ row }) => (
			<RowActions
				id={row.original.id}
				name={row.original.name}
				entityName="автора"
				editHref={`/admin/contributors/edit/${row.original.id}`}
				successMessage="Автора видалено"
				deleteAction={deleteContributorAction}
			/>
		),
	},
];
