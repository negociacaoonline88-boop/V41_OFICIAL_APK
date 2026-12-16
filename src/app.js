const APP_STATE = {
  name: 'Visão V41',
  status: 'Pronto',
  lastUpdated: new Date().toISOString()
};

function renderApp(container) {
  if (!container) return;

  container.innerHTML = `
    <main class="v41-shell">
      <header class="v41-header">
        <h1>${APP_STATE.name}</h1>
        <span class="v41-badge">${APP_STATE.status}</span>
      </header>
      <section class="v41-card">
        <p>Estrutura base inicializada com sucesso.</p>
        <small>Última sincronização: ${APP_STATE.lastUpdated}</small>
      </section>
    </main>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('app');
  renderApp(root);
});

export { APP_STATE, renderApp };
