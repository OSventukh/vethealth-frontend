"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import type { ContributorResponse } from "@/api/types/contributors.type";
import { Button } from "@/components/ui/button";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import {
	type ContributorValues,
	contributorSchema,
} from "@/utils/validators/form.validator";
import { saveContributorAction } from "../actions/contributor.action";

export function ContributorForm({
	contributor,
}: {
	contributor?: ContributorResponse;
}) {
	const router = useRouter();
	const { toast } = useToast();
	const [isPending, startTransition] = useTransition();
	const form = useForm<ContributorValues>({
		resolver: zodResolver(contributorSchema),
		defaultValues: {
			name: contributor?.name ?? "",
			position: contributor?.position ?? "",
			bio: contributor?.bio ?? "",
			profileUrl: contributor?.profileUrl ?? "",
		},
		mode: "onChange",
	});

	const save = (values: ContributorValues) => {
		startTransition(async () => {
			const res = await saveContributorAction(values, contributor?.id);
			toast({
				variant: res.error ? "destructive" : "success",
				description: res.success ? "Збережено" : res.message,
			});
			if (res.success) {
				router.push("/admin/contributors");
			}
		});
	};

	return (
		<div className="bg-background mt-5 w-full rounded-2xl border p-6 md:p-10">
			<h2 className="mb-6">
				{contributor ? "Редагувати автора" : "Новий автор або рецензент"}
			</h2>
			<Form {...form}>
				<form
					onSubmit={form.handleSubmit(save)}
					className="flex flex-col gap-6 lg:w-1/2"
				>
					<FormField
						control={form.control}
						name="name"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Ім&apos;я та прізвище</FormLabel>
								<FormControl>
									<Input {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="position"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Посада або кваліфікація</FormLabel>
								<FormControl>
									<Input placeholder="ветеринарний лікар" {...field} />
								</FormControl>
								<FormDescription>
									Показується поруч з іменем у статті
								</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="bio"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Коротко про досвід</FormLabel>
								<FormControl>
									<Textarea rows={5} {...field} />
								</FormControl>
								<FormDescription>
									Освіта, спеціалізація, стаж. Показується в кінці статті.
								</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="profileUrl"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Посилання на профіль</FormLabel>
								<FormControl>
									<Input placeholder="https://…" {...field} />
								</FormControl>
								<FormDescription>
									LinkedIn, сторінка клініки, ORCID тощо
								</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>
					<Button
						type="submit"
						variant="success"
						disabled={isPending}
						className="self-start"
					>
						Зберегти
					</Button>
				</form>
			</Form>
		</div>
	);
}
