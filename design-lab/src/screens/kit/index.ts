import { lazy } from 'react';
import type { ScreenComponents, Setups } from '../types';
import { kitSetups } from './kitData';
export const screens: ScreenComponents = {
  'gear-inventory': lazy(() => import('./GearInventory')),
  'gear-item-detail': lazy(() => import('./GearItemDetail')),
  'gear-add-scan': lazy(() => import('./GearAddScan')),
  'pack-configurator': lazy(() => import('./PackConfigurator')),
  'pack-weight-analysis': lazy(() => import('./PackWeightAnalysis')),
  'group-gear-split': lazy(() => import('./GroupGearSplit')),
  'gear-maintenance-consumables': lazy(() => import('./GearMaintenance')),
};
export const setups: Setups = { ...kitSetups };
