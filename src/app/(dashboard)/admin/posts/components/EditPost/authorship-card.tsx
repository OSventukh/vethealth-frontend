import { useFormContext } from "react-hook-form";
import type { ContributorResponse } from "@/api/types/contributors.type";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { todayInKyiv } from "@/lib/post-dates";
import type { PostValues } from "@/utils/validators/form.validator";

const NOBODY = "none";

type Props = {
	contributors: ContributorResponse[];
	canSetReviewer: boolean;
};

export function AuthorshipCard({ contributors, canSetReviewer }: Props) {
	const form = useFormContext<PostValues>();
	const reviewer = form.watch("reviewedBy");

	return (
		<Card className="flex flex-col gap-4 p-5">
			<div className="text-sm font-bold">Автори та дати</div>
			<ContributorField
				name="writtenBy"
				label="Автор"
				contributors={contributors}
			/>
			<DateField
				name="contentUpdatedAt"
				label="Дата оновлення"
				description="Змінюйте лише після суттєвої правки змісту: її бачать читачі й Google."
			/>
			{canSetReviewer && (
				<ContributorField
					name="reviewedBy"
					label="Рецензент"
					contributors={contributors}
				/>
			)}
			{canSetReviewer && reviewer && (
				<DateField name="reviewedAt" label="Дата рецензії" />
			)}
		</Card>
	);
}

function ContributorField({
	name,
	label,
	contributors,
}: {
	name: "writtenBy" | "reviewedBy";
	label: string;
	contributors: ContributorResponse[];
}) {
	const form = useFormContext<PostValues>();
	const items = [
		{ value: NOBODY, label: "Не вказано" },
		...contributors.map((item) => ({ value: item.id, label: item.name })),
	];

	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => (
				<FormItem>
					<FormLabel>{label}</FormLabel>
					<Select
						items={items}
						value={field.value?.id ?? NOBODY}
						onValueChange={(id) =>
							field.onChange(id && id !== NOBODY ? { id } : null)
						}
					>
						<FormControl>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
						</FormControl>
						<SelectContent>
							{items.map((item) => (
								<SelectItem key={item.value} value={item.value}>
									{item.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<FormMessage />
				</FormItem>
			)}
		/>
	);
}

function DateField({
	name,
	label,
	description,
}: {
	name: "contentUpdatedAt" | "reviewedAt";
	label: string;
	description?: string;
}) {
	const form = useFormContext<PostValues>();

	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => (
				<FormItem>
					<FormLabel>{label}</FormLabel>
					<div className="flex gap-2">
						<FormControl>
							<Input type="date" max={todayInKyiv()} {...field} />
						</FormControl>
						<Button
							type="button"
							variant="outline"
							onClick={() => field.onChange(todayInKyiv())}
						>
							Сьогодні
						</Button>
					</div>
					{description && <FormDescription>{description}</FormDescription>}
					<FormMessage />
				</FormItem>
			)}
		/>
	);
}
