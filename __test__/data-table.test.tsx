/**
 * Admin DataTable on TanStack Table v9: tree rows expand via `childrenProp`,
 * and server-side sorting/pagination are mirrored into the URL query.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { DataTable } from "@/components/ui/DataTable";
import type { DataTableColumnDef } from "@/components/ui/DataTable/features";

const replace = jest.fn();
let search = "";
jest.mock("next/navigation", () => ({
	useRouter: () => ({ replace }),
	usePathname: () => "/admin/topics",
	useSearchParams: () => new URLSearchParams(search),
}));

interface Item {
	id: string;
	title: string;
	children?: Item[];
}

const columns: DataTableColumnDef<Item>[] = [
	{
		accessorKey: "title",
		header: ({ column }) => (
			<button
				type="button"
				onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
			>
				Заголовок
			</button>
		),
		cell: ({ row, getValue }) => (
			<span style={{ paddingLeft: `${row.depth}rem` }}>
				{row.getCanExpand() && (
					<button type="button" onClick={() => row.toggleExpanded()}>
						{row.getIsExpanded() ? "згорнути" : "розгорнути"}
					</button>
				)}
				{getValue() as string}
			</span>
		),
	},
];

const data: Item[] = [
	{ id: "1", title: "Собаки", children: [{ id: "1a", title: "Цуценята" }] },
	{ id: "2", title: "Коти" },
];

const lastUrl = () => replace.mock.calls.at(-1)?.[0] as string | undefined;

beforeEach(() => {
	replace.mockClear();
	search = "";
});

it("рендерить рядки й розгортає дочірні через childrenProp", () => {
	render(
		<DataTable
			columns={columns}
			data={data}
			pageCount={1}
			searchField="title"
			childrenProp="children"
		/>,
	);
	expect(screen.getByText("Собаки")).toBeInTheDocument();
	expect(screen.getByText("Коти")).toBeInTheDocument();
	expect(screen.queryByText("Цуценята")).not.toBeInTheDocument();

	fireEvent.click(screen.getByText("розгорнути"));
	expect(screen.getByText("Цуценята")).toBeInTheDocument();

	fireEvent.click(screen.getByText("згорнути"));
	expect(screen.queryByText("Цуценята")).not.toBeInTheDocument();
});

it("пише сортування в URL (orderBy/sort), чергуючи напрям", () => {
	render(
		<DataTable
			columns={columns}
			data={data}
			pageCount={1}
			searchField="title"
		/>,
	);
	// toggleSorting(getIsSorted() === "asc"): unsorted → asc → desc.
	fireEvent.click(screen.getByText("Заголовок"));
	expect(lastUrl()).toBe("/admin/topics?orderBy=title&sort=asc");

	fireEvent.click(screen.getByText("Заголовок"));
	expect(lastUrl()).toBe("/admin/topics?orderBy=title&sort=desc");
});

it("пагінація: наступна/остання сторінка оновлюють page у URL", () => {
	render(
		<DataTable
			columns={columns}
			data={data}
			pageCount={3}
			searchField="title"
		/>,
	);
	expect(screen.getByText("Сторінка 1 з 3")).toBeInTheDocument();

	fireEvent.click(screen.getByText("До наступної сторінки"));
	expect(lastUrl()).toBe("/admin/topics?page=2");
	expect(screen.getByText("Сторінка 2 з 3")).toBeInTheDocument();

	fireEvent.click(screen.getByText("До останньої сторінки"));
	expect(lastUrl()).toBe("/admin/topics?page=3");
	expect(
		screen.getByText("До наступної сторінки").closest("button"),
	).toBeDisabled();
});

it("читає початкову сторінку й розмір з URL", () => {
	search = "page=2&size=20";
	render(
		<DataTable
			columns={columns}
			data={data}
			pageCount={3}
			searchField="title"
		/>,
	);
	expect(screen.getByText("Сторінка 2 з 3")).toBeInTheDocument();
});
