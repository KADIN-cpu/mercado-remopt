import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import type { Metadata } from 'next';
import { Fraunces, Instrument_Sans } from 'next/font/google';
import { CartDrawer } from '@/components/CartDrawer';
import { Header } from '@/components/Header';
import { Providers } from '@/components/Providers';
import { SkipLink } from '@/components/SkipLink';

const display = Fraunces({ subsets: ['latin'], style: ['italic'], variable: '--font-display' });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body' });

export const metadata: Metadata = {
  title: 'Mercadinho',
  description: 'Pequeno mercado online: produtos, carrinho, conta e histórico de compras.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body>
        <AppRouterCacheProvider>
          <Providers>
            <SkipLink />
            <Header />
            {/* tabIndex -1: o link "Pular para o conteúdo" consegue levar o foco até aqui */}
            <main id="conteudo" tabIndex={-1} style={{ outline: 'none' }}>
              {children}
            </main>
            <CartDrawer />
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
