import * as React from "react";

// Lazy loading des composants UI lourds
export const AdminDashboard = React.lazy(() =>
  import("@/pages/admin").then(module => ({ default: module.AdminDashboard }))
);

export const ScanReport = React.lazy(() =>
  import("@/pages/scan-report").then(module => ({ default: module.ScanReport }))
);

export const Dashboard = React.lazy(() =>
  import("@/pages/dashboard").then(module => ({ default: module.DashboardPage }))
);

// Composant de chargement optimisé
export const PageLoadingSpinner = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="flex flex-col items-center space-y-4">
      <div className="relative">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-6 w-6 bg-primary rounded-full animate-pulse"></div>
        </div>
      </div>
      <p className="text-muted-foreground animate-pulse">Chargement...</p>
    </div>
  </div>
);

// Hook de chargement avec suspense
export function useLazyComponent<T extends React.ComponentType<any>>(
  componentFactory: () => Promise<{ default: T }>
): [T, boolean, React.ReactNode] {
  const [Component, setComponent] = React.useState<T | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    componentFactory()
      .then(module => {
        setComponent(module.default);
        setIsLoading(false);
      })
      .catch(error => {
        console.error("Failed to load lazy component:", error);
        setIsLoading(false);
      });
  }, []);

  const SuspenseWrapper = React.useMemo(() => {
    if (Component) {
      return (
        <React.Suspense fallback={<PageLoadingSpinner />}>
          <Component {...({} as any)} />
        </React.Suspense>
      );
    }
    return <PageLoadingSpinner />;
  }, [Component]);

  return [Component as any, isLoading, SuspenseWrapper];
}