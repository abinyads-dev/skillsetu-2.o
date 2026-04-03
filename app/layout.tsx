import type { Metadata } from 'next';
import './globals.css';
import { FloatingAssistant } from '../components/FloatingAssistant';
import { Providers } from '../components/Providers';

export const metadata: Metadata = {
  title: 'SkillSetu AI',
  description: 'Breaking language barriers in skill education with AI-powered localization.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <Providers>
          {children}
          <FloatingAssistant />
        </Providers>
      </body>
    </html>
  );
}
