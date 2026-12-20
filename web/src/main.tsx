import { createRoot } from 'react-dom/client';
import App from './App';
import ReportPage from './ReportPage';
import './styles.css';
const m = location.pathname.match(/^\/report\/([\w-]+)$/);
createRoot(document.getElementById('root')!).render(m ? <ReportPage id={m[1]} /> : <App />);
