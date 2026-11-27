'use client';
import { DataProvider } from '@/components/DataProvider';
import Shell from '@/components/Shell';

export default function AppLayout({ children }) {
  return (
    <DataProvider>
      <Shell>{children}</Shell>
    </DataProvider>
  );
}
