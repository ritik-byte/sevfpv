import React, {useEffect} from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, useLocation } from 'react-router';
import App from './App';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/barlow-condensed/800.css';
import './styles.css';
function HashScroll(){const {pathname,hash}=useLocation();useEffect(()=>{if(!hash)return;const timer=setTimeout(()=>document.getElementById(hash.slice(1))?.scrollIntoView(),0);return ()=>clearTimeout(timer);},[pathname,hash]);return null;}
createRoot(document.getElementById('root')).render(<React.StrictMode><BrowserRouter><App/><HashScroll/></BrowserRouter></React.StrictMode>);
