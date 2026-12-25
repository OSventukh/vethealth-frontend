import type { ContributorResponse } from "@/api/types/contributors.type";
import type { PostResponse } from "@/api/types/posts.type";
import { formatDate, getRevisionDate } from "@/lib/post-dates";

function ContributorName({
	contributor,
}: {
	contributor: ContributorResponse;
}) {
	const { name, position, profileUrl } = contributor;
	return (
		<>
			{profileUrl ? (
				<a
					href={profileUrl}
					target="_blank"
					rel="noopener"
					className="text-foreground font-semibold underline underline-offset-2"
				>
					{name}
				</a>
			) : (
				<span className="text-foreground font-semibold">{name}</span>
			)}
			{position && `, ${position}`}
		</>
	);
}

function PostDate({ label, date }: { label: string; date: string }) {
	return (
		<span>
			{label} <time dateTime={date}>{formatDate(date)}</time>
		</span>
	);
}

export function PostByline({ post }: { post: PostResponse }) {
	const { writtenBy, reviewedBy, reviewedAt } = post;
	const revisedAt = getRevisionDate(post);

	return (
		<div className="text-muted-foreground mb-6 flex flex-col items-center gap-1 text-center text-sm">
			{writtenBy && (
				<p>
					Автор: <ContributorName contributor={writtenBy} />
				</p>
			)}
			{reviewedBy && (
				<p>
					Рецензент: <ContributorName contributor={reviewedBy} />
				</p>
			)}
			<p className="flex flex-wrap justify-center gap-x-4 gap-y-1">
				<PostDate label="Опубліковано" date={post.createdAt} />
				{revisedAt && <PostDate label="Оновлено" date={revisedAt} />}
				{reviewedBy && reviewedAt && (
					<PostDate label="Перевірено" date={reviewedAt} />
				)}
			</p>
		</div>
	);
}

export function PostContributors({ post }: { post: PostResponse }) {
	const contributors = [
		{ role: "Автор", contributor: post.writtenBy },
		{ role: "Рецензент", contributor: post.reviewedBy },
	].filter((item): item is { role: string; contributor: ContributorResponse } =>
		Boolean(item.contributor?.bio),
	);

	if (contributors.length === 0) {
		return null;
	}

	return (
		<section
			aria-label="Про авторів"
			className="mt-8 grid gap-4 border-t pt-6 md:grid-cols-2"
		>
			{contributors.map(({ role, contributor }) => (
				<div key={role} className="bg-muted/40 rounded-lg p-4 text-sm">
					<p className="text-muted-foreground">{role}</p>
					<p>
						<ContributorName contributor={contributor} />
					</p>
					<p className="mt-2 whitespace-pre-line">{contributor.bio}</p>
				</div>
			))}
		</section>
	);
}
