import { chickenRice } from './sprites/chickenRice';
import { charKwayTeowStall } from './sprites/charKwayTeowStall';
import { chickenRiceStall } from './sprites/chickenRiceStall';
import { cookFrames } from './sprites/cook';
import { customerSprites } from './sprites/customers';
import { dishPlates, dishStalls } from './sprites/dishStalls';
import { hawkerCook } from './sprites/hawkerCook';
import { floorTile, steamFrames, tableStool, wallTile } from './sprites/props';
import { rushPlates } from './sprites/rushPlates';
import type { SpriteDef } from './types';

export const SPRITES: readonly SpriteDef[] = [
  hawkerCook,
  chickenRiceStall,
  charKwayTeowStall,
  chickenRice,
  ...cookFrames,
  ...customerSprites,
  tableStool,
  floorTile,
  wallTile,
  ...steamFrames,
  ...rushPlates,
  ...dishStalls,
  ...dishPlates,
];
