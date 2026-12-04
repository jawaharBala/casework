import { Navigate, type RouteObject } from 'react-router';
import { CaseDetailsTab } from '../features/cases/CaseDetailsTab';
import { CaseLayout } from '../features/cases/CaseLayout';
import { CasesListPage } from '../features/cases/CasesListPage';
import { PartiesTab } from '../features/parties/PartiesTab';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/cases" replace /> },
      { path: 'cases', element: <CasesListPage /> },
      {
        path: 'cases/:caseId',
        element: <CaseLayout />,
        children: [
          { index: true, element: <CaseDetailsTab /> },
          { path: 'parties', element: <PartiesTab /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
