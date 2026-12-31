import type { Metadata, Viewport } from 'next';
import 'flag-icons/css/flag-icons.min.css';
import './globals.css';
import './responsive.css';
import './new-year.css';
export const viewport: Viewport = {width:'device-width',initialScale:1,viewportFit:'cover'};
export const metadata: Metadata = { title: 'ARS Group Overseas | Your gateway to Europe careers', description: 'Explore country-wise European job opportunities, get recruitment guidance and request a career consultation with ARS Group Overseas in Zagreb, Croatia.', icons: {icon:'/ars-logo-transparent.webp'} };
export default function RootLayout({children}: {children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
