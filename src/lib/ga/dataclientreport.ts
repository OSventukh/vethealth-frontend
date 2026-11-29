import { BetaAnalyticsDataClient } from "@google-analytics/data";
import type { google } from "@google-analytics/data/build/protos/protos";
import { JWT } from "google-auth-library";

const GA_READONLY_SCOPE = "https://www.googleapis.com/auth/analytics.readonly";

/**
 * Builds a GA Data API client from the service-account env vars, or returns
 * `null` when the key is missing. Auth goes through an explicit `JWT` client:
 * since google-gax 6 the `credentials` option logs a deprecation warning on
 * every client construction (i.e. on every dashboard render).
 */
function createDataClient(): BetaAnalyticsDataClient | null {
	const keyBase64 = process.env.GA_PRIVATE_KEY;
	if (!keyBase64) return null;

	// The key is stored base64-encoded, with literal "\n" sequences.
	const key = Buffer.from(keyBase64, "base64")
		.toString("utf-8")
		.replace(/\\n/g, "\n");

	return new BetaAnalyticsDataClient({
		authClient: new JWT({
			email: process.env.GA_CLIENT_EMAIL,
			key,
			scopes: [GA_READONLY_SCOPE],
		}),
	});
}

interface ReportParams {
	dimensions?: google.analytics.data.v1beta.IDimension[] | null;
	metrics?: google.analytics.data.v1beta.IMetric[] | null;
	startDate: string;
	endDate: string;
	orderBys?: google.analytics.data.v1beta.IOrderBy[] | null;
}

type ReportResponse = [
	error: Error | null,
	response: google.analytics.data.v1beta.IRunReportResponse | null,
];

export const dataClientReport = async ({
	dimensions,
	metrics,
	startDate,
	endDate,
	orderBys,
}: ReportParams): Promise<ReportResponse> => {
	const propertyId = process.env.GA_PROPERTY_ID;
	try {
		const analyticsDataClient = createDataClient();
		if (!analyticsDataClient) {
			return [new Error("No private key available"), null];
		}

		const [response] = await analyticsDataClient.runReport({
			property: `properties/${propertyId}`,
			dateRanges: [
				{
					startDate,
					endDate,
				},
			],
			dimensions,
			metrics,
			orderBys,
		});

		if (!response) {
			throw new Error("No data available");
		}
		return [null, response];
	} catch (error) {
		if (error instanceof Error) {
			return [error, null];
		} else {
			const message =
				(error as { message: string }).message || "An error occurred";
			const errorObject = new Error(message);
			return [errorObject, null];
		}
	}
};

interface RealtimeParams {
	dimensions?: google.analytics.data.v1beta.IDimension[] | null;
	metrics?: google.analytics.data.v1beta.IMetric[] | null; // default below
	limit?: number;
}

type RealtimeResponse = [
	error: Error | null,
	response: google.analytics.data.v1beta.IRunRealtimeReportResponse | null,
];

export const dataRealtimeReport = async ({
	dimensions,
	metrics = [{ name: "activeUsers" }],
	limit = 50,
}: RealtimeParams): Promise<RealtimeResponse> => {
	const propertyId = process.env.GA_PROPERTY_ID;
	try {
		const analyticsDataClient = createDataClient();
		if (!analyticsDataClient) {
			return [new Error("No private key available"), null];
		}

		const [response] = await analyticsDataClient.runRealtimeReport({
			property: `properties/${propertyId}`,
			dimensions,
			metrics,
			limit,
		});

		if (!response) throw new Error("No realtime data available");
		return [null, response];
	} catch (error) {
		const message =
			error instanceof Error
				? error.message
				: (error as any)?.message || "An error occurred";
		return [new Error(message), null];
	}
};
