import { notFound } from "next/navigation";
import { api } from "@/api";
import { auth } from "@/lib/session/auth";
import { ContributorForm } from "../../components/contributor-form";

type Props = {
	params: Promise<{ id: string }>;
};

export default async function EditContributorPage({ params }: Props) {
	const [{ id }, session] = await Promise.all([params, auth()]);
	const contributor = await api.contributors.getOne({
		id,
		token: session?.token,
	});

	if (!contributor) {
		notFound();
	}

	return <ContributorForm contributor={contributor} />;
}
