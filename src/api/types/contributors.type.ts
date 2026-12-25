export interface ContributorResponse {
	id: string;
	name: string;
	position?: string | null;
	bio?: string | null;
	profileUrl?: string | null;
}

export interface ContributorGetOneParams {
	id: string;
	token?: string;
}

export interface ContributorGetManyParams {
	token?: string;
}
