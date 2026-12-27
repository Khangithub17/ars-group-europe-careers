import type { Metadata, Viewport } from 'next';
import './globals.css';
import './responsive.css';
export const viewport: Viewport = {width:'device-width',initialScale:1,viewportFit:'cover'};
export const metadata: Metadata = { title: 'A.R.S Group Overseas | Your gateway to Europe careers', description: 'Explore country-wise European job opportunities, get recruitment guidance and request a career consultation with A.R.S Group in Zagreb, Croatia.', icons: {icon:'/ars-logo-transparent.webp'} };
export default function RootLayout({children}: {children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
