import React from 'react';
import { AppLoadingScreen } from '@/components';
import { APP_NAME } from '@/constants/branding';

export default function LoadingScreenRoute() {
  return <AppLoadingScreen statusText={`Loading ${APP_NAME}...`} />;
}
