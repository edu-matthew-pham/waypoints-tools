// The All screens sheet, with App Builder's catalog: event-core/shared.js does the work (objects matched by name, an
// event skipped quietly on a screen without its objects). This file binds the catalog, so App Builder's code calls
// these as before.
import { CATALOG } from './catalog.js';
import * as core from '../../../event-core/shared.js';

export { allScreensEvents, hasSharedEvents, objectNames, itemObjects, allObjectsScreen } from '../../../event-core/shared.js';
export const objectsMentioned = (ev, known) => core.objectsMentioned(CATALOG, ev, known);
export const sharedEventsFor = (project, screen) => core.sharedEventsFor(CATALOG, project, screen);
