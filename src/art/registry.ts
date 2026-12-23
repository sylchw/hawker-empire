import { chickenRice } from './sprites/chickenRice';
import { chickenRiceStall } from './sprites/chickenRiceStall';
import { cookFrames } from './sprites/cook';
import { customerSprites } from './sprites/customers';
import { hawkerCook } from './sprites/hawkerCook';
import { floorTile, steamFrames, tableStool, wallTile } from './sprites/props';
import { rushPlates } from './sprites/rushPlates';
import type { SpriteDef } from './types';

export const SPRITES: readonly SpriteDef[] = [
  hawkerCook,
  chickenRiceStall,
  chickenRice,
  ...cookFrames,
  ...customerSprites,
  tableStool,
  floorTile,
  wallTile,
  ...steamFrames,
  ...rushPlates,
];
