import type {ComponentProps} from 'react';
import Portal from './portal';
import {isNewYearActive,copyrightYear} from '../lib/new-year';

// Public routes are rendered dynamically. A server-side gate prevents an expired
// greeting from being enabled even if a visitor's device clock is wrong.
export default function PublicPortal(props:Omit<ComponentProps<typeof Portal>,'newYearEnabled'|'footerYear'>){
 const now=Date.now();
 return <Portal {...props} newYearEnabled={isNewYearActive(now)} footerYear={copyrightYear(now)}/>;
}
