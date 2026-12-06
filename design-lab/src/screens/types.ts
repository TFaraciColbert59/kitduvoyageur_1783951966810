import type { ComponentType, LazyExoticComponent } from 'react';
import type { Route } from '../core/router';
export interface ScreenProps { route: Route }
export type ScreenComponents = Record<string, LazyExoticComponent<ComponentType<ScreenProps>>>;
export type Setups = Record<string, () => void>;
