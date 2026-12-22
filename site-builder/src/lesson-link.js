// The lesson this address opens, if any: ?lesson=code/<course>/<lesson>, or ?tutorial=<address> for one that isn't published yet.
//   -> { url, id }, { error }, or null. Each lesson keeps its own site in this browser, so it never takes your own site's place.
import { lessonFromLink } from '../../shared/lesson.js';
export const lessonLink = lessonFromLink(new URLSearchParams(location.search), location.href, { example: 'code/site-builder/same-page-two-ways' });
