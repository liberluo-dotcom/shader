import { CHAPTERS, DIFFICULTY_META, BILIBILI_COLLECTION_URL, GLSL_CHEATSHEET } from './chapters.js';
import { CHALLENGES_PART1 } from './challenges-part1.js';
import { CHALLENGES_PART2 } from './challenges-part2.js';
import { CHALLENGES_PART3 } from './challenges-part3.js';

export const CHALLENGES = [
  ...CHALLENGES_PART1,
  ...CHALLENGES_PART2,
  ...CHALLENGES_PART3
];

export { CHAPTERS, DIFFICULTY_META, BILIBILI_COLLECTION_URL, GLSL_CHEATSHEET };

export function getChallengeById(id) {
  return CHALLENGES.find((c) => c.id === Number(id)) || CHALLENGES[0];
}

export function getChapterById(id) {
  return CHAPTERS.find((ch) => ch.id === Number(id)) || CHAPTERS[0];
}
