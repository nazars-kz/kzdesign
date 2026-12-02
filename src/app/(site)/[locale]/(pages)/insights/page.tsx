import { createCollectionListRoute } from '@/core/collections/list-route';
import { InsightsView } from '@/site/pages/insights';

const route = createCollectionListRoute('insights', 'insights', InsightsView);

export default route.Page;
export const generateMetadata = route.generateMetadata;
/** The query (`?page=`) decides the status code, so the list renders per request (data is cached). */
export const instant = false;
