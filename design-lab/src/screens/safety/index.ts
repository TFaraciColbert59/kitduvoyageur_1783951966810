import { lazy } from 'react';
import type { ScreenComponents, Setups } from '../types';
import { safetySetups } from './state';
export const screens: ScreenComponents = {
  'weather-forecast-map': lazy(() => import('./WeatherForecastMap')),
  'trip-safety-summary': lazy(() => import('./TripSafetySummary')),
  'weather-alert-detail': lazy(() => import('./WeatherAlertDetail')),
  'live-location-sharing': lazy(() => import('./LiveLocationSharing')),
  'trip-conditions-safety': lazy(() => import('./TripConditions')),
  'field-reports': lazy(() => import('./FieldReports')),
  emergency: lazy(() => import('./Emergency')),
};
export const setups: Setups = safetySetups;
