import '@fontsource-variable/hanken-grotesk/index.css';
import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';

import { app } from './lib/state/app.svelte';
import { editor } from './lib/state/editor.svelte';
import { updater } from './lib/state/update.svelte';

if (import.meta.env.DEV) Object.assign(window, { renova: app, renovaEditor: editor });

updater.startAuto();

export default mount(App, { target: document.getElementById('app')! });
