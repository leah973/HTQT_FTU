import React from 'react';
import { FtuDataProvider, useFtuData } from './context/FtuDataContext';
import { Layout } from './components/Layout';
import { LoginScreen } from './components/LoginScreen';
import { OverviewView } from './views/OverviewView';
import { AboutUsView } from './views/AboutUsView';
import { ScholarshipsView } from './views/ScholarshipsView';
import { PartnersView } from './views/PartnersView';
import { ExchangeView } from './views/ExchangeView';
import { InternationalStudentsView } from './views/InternationalStudentsView';
import { DelegationsView } from './views/DelegationsView';
import { ActivitiesView } from './views/ActivitiesView';
import { getRolePolicy } from './config/roleAccess';
import { ErrorBoundary } from './components/ErrorBoundary';

const AppRouter: React.FC = () => {
  const { isAuthenticated, activeScreen, currentRole } = useFtuData();

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  const policy = getRolePolicy(currentRole);
  const effectiveScreen = policy.allowedScreens.includes(activeScreen)
    ? activeScreen
    : policy.defaultScreen;

  const renderScreen = () => {
    switch (effectiveScreen) {
      case 'about':
        return <AboutUsView />;
      case 'scholarships':
        return <ScholarshipsView />;
      case 'partners':
        return <PartnersView />;
      case 'exchange':
        return <ExchangeView />;
      case 'international':
        return <InternationalStudentsView />;
      case 'delegations':
        return <DelegationsView />;
      case 'activities':
        return <ActivitiesView />;
      case 'overview':
      default:
        return <OverviewView />;
    }
  };

  return <Layout>{renderScreen()}</Layout>;
};

export default function App() {
  return (
    <ErrorBoundary>
      <FtuDataProvider>
        <AppRouter />
      </FtuDataProvider>
    </ErrorBoundary>
  );
}
