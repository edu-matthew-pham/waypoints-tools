// Functions, with App Builder's catalog: event-core/functions.js does the work. This file binds the catalog, so App
// Builder's code calls these as before.
import { CATALOG } from './catalog.js';
import * as core from '../../../event-core/functions.js';

export {
  functionsOf, findFunction, functionById, newFunction, givesValue, showsAsList, isSequence, allSheets, callsInExpr,
  functionUsers, usesReturn, paramNames, localNames, ownNames,
} from '../../../event-core/functions.js';
export const screensCalling = (project, name) => core.screensCalling(CATALOG, project, name);
export const missingObjectNotes = (project, fn) => core.missingObjectNotes(CATALOG, project, fn);
