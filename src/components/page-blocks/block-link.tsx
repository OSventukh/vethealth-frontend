import Link from "next/link";
import type { ReactNode } from "react";
import { toInternalHref } from "@/lib/internal-href";
import { isSafeExternalUrl } from "@/lib/safe-url";

interface Props {
	href: string;
	className?: string;
	children: ReactNode;
}

export function BlockLink({ href, className, children }: Props) {
	const internalHref = toInternalHref(href);
	if (internalHref) {
		return (
			<Link href={internalHref} className={className}>
				{children}
			</Link>
		);
	}
	const externalHref = href?.trim();
	if (!externalHref || !isSafeExternalUrl(externalHref)) {
		return <span className={className}>{children}</span>;
	}
	return (
		<a href={externalHref} rel="noopener noreferrer" className={className}>
			{children}
		</a>
	);
}
