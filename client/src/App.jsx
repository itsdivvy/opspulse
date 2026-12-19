import { useState } from 'react';
import Dashboard from './components/Dashboard.jsx';
import Services from './components/Services.jsx';
import Deployments from './components/Deployments.jsx';
import Incidents from './components/Incidents.jsx';

const TABS = { Dashboard, Services, Deployments, Incidents };

export default function App() {
  const param = new URLSearchParams(window.location.search).get('tab');
  const [tab, setTab] = useState(TABS[param] ? param : 'Dashboard');
  const Page = TABS[tab];
  return (
    <div className="app">
      <header>
        <h1>OpsPulse</h1>
        <p className="muted">Know what is running, what shipped, and what is on fire.</p>
        <nav>
          {Object.keys(TABS).map((t) => (
            <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>
          ))}
        </nav>
      </header>
      <main><Page /></main>
    </div>
  );
}
