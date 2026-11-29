import {
	type ColumnDef,
	type RowData,
	columnSizingFeature,
	createExpandedRowModel,
	rowExpandingFeature,
	rowPaginationFeature,
	rowSortingFeature,
	tableFeatures,
} from "@tanstack/react-table";

/**
 * TanStack Table v9 features used by the admin `DataTable`. Sorting and
 * pagination are server-side (`manualSorting`/`manualPagination`), so only the
 * expanded row model (tree rows via `getSubRows`) is processed on the client.
 * Column sizing backs `column.getSize()` for the cell widths.
 */
export const dataTableFeatures = tableFeatures({
	rowSortingFeature,
	rowPaginationFeature,
	rowExpandingFeature,
	columnSizingFeature,
	expandedRowModel: createExpandedRowModel(),
});

export type DataTableFeatures = typeof dataTableFeatures;

/** Column definition for the admin `DataTable`. */
export type DataTableColumnDef<
	TData extends RowData,
	TValue = unknown,
> = ColumnDef<DataTableFeatures, TData, TValue>;
