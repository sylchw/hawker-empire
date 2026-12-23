import { render } from 'preact';
import { App } from './ui/App';
import { EffectsTest } from './ui/effects/EffectsTest';

const root = document.getElementById('app');
const testPage = new URLSearchParams(window.location.search).get('effects') === 'test';
if (root) render(testPage ? <EffectsTest /> : <App />, root);
