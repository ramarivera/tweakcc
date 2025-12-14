// Please see the note about writing patches in ./index.js.

import { LocationResult, showDiff } from './index.js';

/**
 * Finds the location of the early return condition in the auto-compact message component.
 *
 * Strategy: Find the unique string "Context left until auto-compact", then search backward
 * for the conditional return `if(!X||Y)return null` and make it unconditional.
 *
 * This is more version-resilient than matching specific variable names.
 */
const getAutoCompactMessageLocation = (
  oldFile: string
): LocationResult | null => {
  // Step 1: Find the unique message string
  const messageString = 'Context left until auto-compact';
  const messageIndex = oldFile.indexOf(messageString);

  if (messageIndex === -1) {
    console.error(
      'patch: hideAutoCompactMessage: failed to find auto-compact message string'
    );
    return null;
  }

  // Step 2: Search backward from the message to find the conditional return
  // Pattern: if(!X||Y)return null where X and Y are single-letter variables
  // We search in a reasonable window before the message (500 chars should be plenty)
  const searchStart = Math.max(0, messageIndex - 500);
  const searchRegion = oldFile.slice(searchStart, messageIndex);

  // Match: if(!letter||letter)return null
  // The \b at start ensures we don't match partial identifiers
  const conditionalPattern = /if\(![$\w]+\|\|[$\w]+\)return null/g;

  // Find the LAST match in the search region (closest to the message)
  let lastMatch: RegExpExecArray | null = null;
  let match: RegExpExecArray | null;
  while ((match = conditionalPattern.exec(searchRegion)) !== null) {
    lastMatch = match;
  }

  if (!lastMatch) {
    console.error(
      'patch: hideAutoCompactMessage: failed to find conditional return pattern'
    );
    return null;
  }

  const startIndex = searchStart + lastMatch.index;
  const endIndex = startIndex + lastMatch[0].length;

  return {
    startIndex,
    endIndex,
  };
};

/**
 * Removes the auto-compact message by making the component always return null.
 */
export const writeHideAutoCompactMessage = (
  oldFile: string
): string | null => {
  const location = getAutoCompactMessageLocation(oldFile);

  if (!location) {
    return null;
  }

  // Replace the conditional `if(!X||Y)return null` with just `return null`
  const replacement = 'return null';

  const newFile =
    oldFile.slice(0, location.startIndex) +
    replacement +
    oldFile.slice(location.endIndex);

  showDiff(oldFile, newFile, replacement, location.startIndex, location.endIndex);

  return newFile;
};
