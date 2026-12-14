import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import type { Metadata } from 'next';
import { Fraunces, IBM_Plex_Mono, Instrument_Sans } from 'next/font/google';
import { Header } from '@/components/Header';
import { Providers } from '@/components/Providers';
import { SkipLink } from '@/components/SkipLink';

const display = Fraunces({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-display' });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'Mercadinho',
  description: 'Pequeno mercado online: produtos, carrinho e histórico de compras.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <AppRouterCacheProvider>
          <Providers>
            <SkipLink />
            <Header />
            {/* tabIndex -1: o link "Pular para o conteúdo" consegue levar o foco até aqui */}
            <main id="conteudo" tabIndex={-1} style={{ outline: 'none' }}>
              {children}
            </main>
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
