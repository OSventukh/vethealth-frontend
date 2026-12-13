import Link from "next/link";
import type { PostResponse } from "@/api/types/posts.type";
import { raleway } from "@/lib/fonts";

interface Props {
	post: PostResponse;
	href: string;
}

export function LatestArticleCard({ post, href }: Props) {
	return (
		<article className="border-border w-full overflow-hidden rounded-xl border bg-white transition-shadow hover:shadow-md">
			<Link
				href={href}
				className="group focus-visible:ring-primary block h-full rounded-xl p-5 outline-none focus-visible:ring-2 focus-visible:ring-inset"
			>
				<header>
					<p className="text-muted-foreground mb-2 text-sm">
						{post.topics?.[0]?.title}
					</p>
					<h3
						className={`${raleway.className} group-hover:text-primary text-lg leading-snug font-semibold wrap-anywhere transition-colors`}
					>
						{post.title}
					</h3>
				</header>
			</Link>
		</article>
	);
}
