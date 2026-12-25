import { api } from "@/api";
import { auth } from "@/lib/session/auth";
import EditPost from "../components/EditPost";

export default async function CreatPage() {
	const session = await auth();
	const [topics, categories, contributors] = await Promise.all([
		api.topics.getMany({
			query: { showAll: true },
			tags: ["topics"],
		}),
		api.categories.getMany({
			query: { showAll: true },
			tags: ["categories"],
		}),
		api.contributors.getMany({ token: session?.token }),
	]);

	return (
		<EditPost
			topics={topics?.items || []}
			categories={categories?.items || []}
			contributors={contributors ?? []}
			user={session?.user}
		/>
	);
}
